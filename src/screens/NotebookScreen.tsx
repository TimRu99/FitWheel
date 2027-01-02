import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { ALL_MUSCLES, EQUIPMENT_LABELS, MUSCLE_LABELS } from '../data/defaultExercises';
import { Exercise, MuscleGroup, WorkoutLog } from '../types';
import { Radius, Spacing } from '../theme';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { LogSetModal } from '../components/LogSetModal';
import {
  computePRLogIds,
  formatCompactDateDE,
  formatDateDE,
  formatWeight,
  getTodayISO,
  parseDateDEOrISO,
  summarizeSets,
} from '../utils/format';

type NotebookMode = 'days' | 'exercises';
type DateRangeFilter = 'all' | '7d' | '30d' | 'exact';
type SortOrder = 'newest' | 'oldest';

interface SessionGroup {
  key: string;
  date: string;
  gymId: string;
  gymName: string;
  splitLabel: string;
  logs: WorkoutLog[];
  uniqueExerciseCount: number;
  totalSets: number;
}

function getDaysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function NotebookScreen() {
  const {
    state,
    colors,
    getStats,
    getLogsForExercise,
    logWorkout,
    updateLog,
    deleteLog,
  } = useApp();

  const [mode, setMode] = useState<NotebookMode>('days');
  const [selectedGymId, setSelectedGymId] = useState<string>('all');
  const [showGymDropdown, setShowGymDropdown] = useState(false);

  // Date filter & sort state (for Tage view)
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [exactDateISO, setExactDateISO] = useState<string | null>(null);
  const [showDateModal, setShowDateModal] = useState(false);
  const [dateInputDraft, setDateInputDraft] = useState('');
  const [dateInputError, setDateInputError] = useState<string | null>(null);

  // 2-level accordion state (collapsed by default)
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const [expandedLogs, setExpandedLogs] = useState<Record<string, boolean>>({});

  // Übungen tab filters
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'all'>('all');

  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');

  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [loggingExercise, setLoggingExercise] = useState<Exercise | null>(null);
  const [editingLog, setEditingLog] = useState<WorkoutLog | null>(null);

  // Safe delete confirmation state
  const [pendingDeleteLog, setPendingDeleteLog] = useState<WorkoutLog | null>(null);

  const activeGymFilter = selectedGymId === 'all' ? undefined : selectedGymId;

  const toggleDay = (key: string) => {
    setExpandedDays((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleLog = (logId: string) => {
    setExpandedLogs((prev) => ({ ...prev, [logId]: !prev[logId] }));
  };

  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    for (const ex of state.exercises) map.set(ex.id, ex);
    return map;
  }, [state.exercises]);

  const gymNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of state.gymProfiles) map.set(g.id, g.name);
    return map;
  }, [state.gymProfiles]);

  const selectedGymLabel =
    selectedGymId === 'all'
      ? 'Alle Gyms'
      : gymNameMap.get(selectedGymId) ?? state.gymProfiles[0]?.name ?? 'Gym 1';

  const gymFilteredLogs = useMemo(() => {
    const defaultGymId = state.gymProfiles[0]?.id ?? 'gym_1';
    return state.logs.filter((log) => {
      if (!activeGymFilter) return true;
      return (log.gymId ?? defaultGymId) === activeGymFilter;
    });
  }, [state.logs, activeGymFilter, state.gymProfiles]);

  // Saved dates with their split label for easy picking in the Date Modal
  const availableDateItems = useMemo(() => {
    const map = new Map<string, string>();
    const newestFirst = [...gymFilteredLogs].sort((a, b) => {
      const cmp = b.date.localeCompare(a.date);
      return cmp !== 0 ? cmp : b.createdAt - a.createdAt;
    });
    for (const log of newestFirst) {
      if (!map.has(log.date)) {
        map.set(log.date, log.splitLabel ?? 'Training');
      }
    }
    return Array.from(map.entries()).map(([iso, splitLabel]) => ({ iso, splitLabel }));
  }, [gymFilteredLogs]);

  // Genuine chronological PRs scoped to the selected gym filter (requires >= 2 sessions!)
  const prLogIds = useMemo(() => computePRLogIds(gymFilteredLogs), [gymFilteredLogs]);

  const dateFilteredLogs = useMemo(() => {
    const cutoff7 = getDaysAgoISO(7);
    const cutoff30 = getDaysAgoISO(30);

    return gymFilteredLogs
      .filter((log) => {
        if (dateRange === '7d') return log.date >= cutoff7;
        if (dateRange === '30d') return log.date >= cutoff30;
        if (dateRange === 'exact' && exactDateISO) return log.date === exactDateISO;
        return true;
      })
      .sort((a, b) => {
        const cmp = a.date.localeCompare(b.date);
        if (cmp !== 0) return sortOrder === 'newest' ? -cmp : cmp;
        return b.createdAt - a.createdAt;
      });
  }, [gymFilteredLogs, dateRange, exactDateISO, sortOrder]);

  const sessionGroups = useMemo<SessionGroup[]>(() => {
    const groups = new Map<
      string,
      SessionGroup & { exerciseIds: Set<string>; latestCreatedAt: number }
    >();
    const defaultGymId = state.gymProfiles[0]?.id ?? 'gym_1';

    for (const log of dateFilteredLogs) {
      const gId = log.gymId ?? defaultGymId;
      const key = `${log.date}__${gId}`;
      const existing = groups.get(key);
      if (existing) {
        existing.logs.push(log);
        existing.exerciseIds.add(log.exerciseId);
        existing.uniqueExerciseCount = existing.exerciseIds.size;
        existing.totalSets += log.sets.length;
        // Stable splitLabel: always use the most recently created log of that day regardless of sort order
        if (log.createdAt >= existing.latestCreatedAt && log.splitLabel) {
          existing.splitLabel = log.splitLabel;
          existing.latestCreatedAt = log.createdAt;
        }
      } else {
        groups.set(key, {
          key,
          date: log.date,
          gymId: gId,
          gymName: gymNameMap.get(gId) ?? 'Gym 1',
          splitLabel: log.splitLabel ?? 'Training',
          logs: [log],
          exerciseIds: new Set([log.exerciseId]),
          uniqueExerciseCount: 1,
          totalSets: log.sets.length,
          latestCreatedAt: log.createdAt,
        });
      }
    }
    return Array.from(groups.values());
  }, [dateFilteredLogs, gymNameMap, state.gymProfiles]);

  const loggedExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    const seenIds = new Set<string>();
    const list: Exercise[] = [];

    const sorted = [...gymFilteredLogs].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt - a.createdAt;
    });

    for (const log of sorted) {
      if (seenIds.has(log.exerciseId)) continue;
      const ex = exerciseMap.get(log.exerciseId);
      if (!ex) continue;
      seenIds.add(ex.id);
      if (q && !ex.name.toLowerCase().includes(q)) continue;
      if (muscleFilter !== 'all' && !ex.muscleGroups.includes(muscleFilter)) continue;
      list.push(ex);
    }
    return list;
  }, [gymFilteredLogs, exerciseMap, query, muscleFilter]);

  const pickerExercises = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return state.exercises.filter((ex) => !q || ex.name.toLowerCase().includes(q));
  }, [state.exercises, pickerQuery]);

  const applyExactDateInput = () => {
    const iso = parseDateDEOrISO(dateInputDraft);
    if (!iso) {
      setDateInputError('Bitte gültiges Datum im Format TT.MM.JJJJ eingeben.');
      return;
    }
    setDateInputError(null);
    setExactDateISO(iso);
    setDateRange('exact');
    setShowDateModal(false);
  };

  const hasActiveExerciseFilter = query.trim().length > 0 || muscleFilter !== 'all' || selectedGymId !== 'all';
  const hasActiveDayFilter = dateRange !== 'all' || selectedGymId !== 'all';

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      {/* Header with Gym Dropdown */}
      <View
        style={[
          styles.headerSurface,
          { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>Notizbuch</Text>

        <Pressable
          onPress={() => setShowGymDropdown(true)}
          style={[
            styles.gymDropdownBtn,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.borderLight },
          ]}
        >
          <MaterialCommunityIcons
            name="map-marker"
            size={14}
            color={selectedGymId === 'all' ? colors.textSecondary : colors.accent}
          />
          <Text style={[styles.gymDropdownText, { color: colors.text }]} numberOfLines={1}>
            {selectedGymLabel}
          </Text>
          <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
        </Pressable>
      </View>

      {/* Sticky Controls: Tage | Übungen + consistent filter bar */}
      <View style={styles.topControls}>
        <View
          style={[
            styles.segmentedTrack,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => setMode('days')}
            style={[
              styles.segmentedItem,
              mode === 'days' && [
                styles.segmentedItemActive,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderLight,
                },
              ],
            ]}
          >
            <Text
              style={[
                styles.segmentedLabel,
                { color: mode === 'days' ? colors.accent : colors.textSecondary },
              ]}
            >
              Tage
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setMode('exercises')}
            style={[
              styles.segmentedItem,
              mode === 'exercises' && [
                styles.segmentedItemActive,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderLight,
                },
              ],
            ]}
          >
            <Text
              style={[
                styles.segmentedLabel,
                { color: mode === 'exercises' ? colors.accent : colors.textSecondary },
              ]}
            >
              Übungen
            </Text>
          </Pressable>
        </View>

        {mode === 'days' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            <Pressable
              onPress={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
              style={[
                styles.filterPill,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons
                name={sortOrder === 'newest' ? 'arrow-down' : 'arrow-up'}
                size={14}
                color={colors.accent}
              />
              <Text style={[styles.filterPillText, { color: colors.text }]}>
                {sortOrder === 'newest' ? 'Neueste' : 'Älteste'}
              </Text>
            </Pressable>

            {(
              [
                { id: 'all', label: 'Alle' },
                { id: '7d', label: '7 Tage' },
                { id: '30d', label: '30 Tage' },
              ] as const
            ).map((item) => {
              const active = dateRange === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setDateRange(item.id);
                    setExactDateISO(null);
                  }}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active ? colors.accentDim : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      { color: active ? colors.accent : colors.textSecondary },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}

            <Pressable
              onPress={() => {
                setDateInputError(null);
                setDateInputDraft(
                  exactDateISO ? formatDateDE(exactDateISO) : formatDateDE(getTodayISO())
                );
                setShowDateModal(true);
              }}
              style={[
                styles.filterPill,
                {
                  backgroundColor: dateRange === 'exact' ? colors.accentDim : colors.surface,
                  borderColor: dateRange === 'exact' ? colors.accent : colors.border,
                },
              ]}
            >
              <Ionicons
                name="calendar-outline"
                size={14}
                color={dateRange === 'exact' ? colors.accent : colors.textSecondary}
              />
              <Text
                style={[
                  styles.filterPillText,
                  {
                    color: dateRange === 'exact' ? colors.accent : colors.textSecondary,
                    fontVariant: ['tabular-nums'],
                  },
                ]}
              >
                {dateRange === 'exact' && exactDateISO ? formatCompactDateDE(exactDateISO) : 'Datum'}
              </Text>
              {dateRange === 'exact' && exactDateISO && (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    setDateRange('all');
                    setExactDateISO(null);
                  }}
                  hitSlop={8}
                >
                  <Ionicons name="close-circle" size={15} color={colors.accent} />
                </Pressable>
              )}
            </Pressable>
          </ScrollView>
        ) : (
          <>
            <View
              style={[
                styles.searchWrap,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="search" size={17} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Geloggte Übung suchen..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {query ? (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={17} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              <Pressable
                onPress={() => setMuscleFilter('all')}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: muscleFilter === 'all' ? colors.accentDim : colors.surface,
                    borderColor: muscleFilter === 'all' ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { color: muscleFilter === 'all' ? colors.accent : colors.textSecondary },
                  ]}
                >
                  Alle
                </Text>
              </Pressable>
              {ALL_MUSCLES.map((m) => {
                const active = muscleFilter === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => setMuscleFilter(m)}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active ? colors.accentDim : colors.surface,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        { color: active ? colors.accent : colors.textSecondary },
                      ]}
                    >
                      {MUSCLE_LABELS[m]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {mode === 'days' ? (
          sessionGroups.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.emptyIconWrap, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name="book-outline" size={28} color={colors.accent} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {state.logs.length === 0
                  ? 'Noch keine Trainings geloggt'
                  : 'Keine Einträge für diesen Filter'}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                {state.logs.length === 0
                  ? 'Drehe das Rad oder trage direkt deine erste Übung ein – deine Trainingstage erscheinen hier kompakt untereinander.'
                  : 'Passe Gym- oder Datumsfilter an, um andere Trainingstage zu sehen.'}
              </Text>
              {state.logs.length === 0 ? (
                <Pressable
                  onPress={() => setShowExercisePicker(true)}
                  style={[styles.emptyBtn, { backgroundColor: colors.accent }]}
                >
                  <Ionicons name="add" size={18} color={colors.accentText} />
                  <Text style={[styles.emptyBtnText, { color: colors.accentText }]}>
                    Erste Übung eintragen
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => {
                    setSelectedGymId('all');
                    setDateRange('all');
                    setExactDateISO(null);
                  }}
                  style={[styles.emptyBtn, { backgroundColor: colors.accent }]}
                >
                  <Text style={[styles.emptyBtnText, { color: colors.accentText }]}>
                    Filter zurücksetzen
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <>
              {hasActiveDayFilter && (
                <Text style={[styles.resultCountText, { color: colors.textMuted }]}>
                  {sessionGroups.length}{' '}
                  {sessionGroups.length === 1 ? 'Trainingstag' : 'Trainingstage'} gefunden
                </Text>
              )}
              {sessionGroups.map((group) => {
                const isDayOpen = !!expandedDays[group.key];
                const hasGenuinePR = group.logs.some((l) => prLogIds.has(l.id));

                return (
                  <View
                    key={group.key}
                    style={[
                      styles.sessionCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: isDayOpen ? colors.borderLight : colors.border,
                      },
                    ]}
                  >
                    {/* Level 1: Collapsed Day Header */}
                    <Pressable
                      onPress={() => toggleDay(group.key)}
                      style={[
                        styles.sessionHeader,
                        isDayOpen && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: colors.border,
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <View style={styles.sessionTitleRow}>
                          <Text
                            style={[styles.sessionDate, { color: colors.text }]}
                            numberOfLines={1}
                          >
                            {formatDateDE(group.date)}
                          </Text>
                          <Text style={[styles.sessionDot, { color: colors.textMuted }]}>·</Text>
                          <Text
                            style={[styles.sessionSplit, { color: colors.accent }]}
                            numberOfLines={1}
                          >
                            {group.splitLabel}
                          </Text>
                        </View>
                        <View style={styles.sessionMetaRow}>
                          <Text style={[styles.sessionMeta, { color: colors.textSecondary }]}>
                            {group.uniqueExerciseCount}{' '}
                            {group.uniqueExerciseCount === 1 ? 'Übung' : 'Übungen'} ·{' '}
                            {group.totalSets} {group.totalSets === 1 ? 'Satz' : 'Sätze'}
                          </Text>
                          {hasGenuinePR && (
                            <View
                              style={[
                                styles.prPill,
                                { backgroundColor: colors.goldDim, borderColor: colors.gold },
                              ]}
                            >
                              <Text style={[styles.prPillText, { color: colors.gold }]}>PR</Text>
                            </View>
                          )}
                        </View>
                      </View>

                      <View style={styles.sessionHeaderRight}>
                        <View
                          style={[
                            styles.gymBadge,
                            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                          ]}
                        >
                          <Text
                            style={[styles.gymBadgeText, { color: colors.textSecondary }]}
                            numberOfLines={1}
                          >
                            {group.gymName}
                          </Text>
                        </View>
                        <Ionicons
                          name={isDayOpen ? 'chevron-down' : 'chevron-forward'}
                          size={18}
                          color={isDayOpen ? colors.accent : colors.textMuted}
                        />
                      </View>
                    </Pressable>

                    {/* Level 2: Exercises of this Day */}
                    {isDayOpen &&
                      group.logs.map((log, idx) => {
                        const ex = exerciseMap.get(log.exerciseId);
                        if (!ex) return null;
                        const isLast = idx === group.logs.length - 1;
                        const isExerciseOpen = !!expandedLogs[log.id];
                        const showPR = prLogIds.has(log.id);

                        return (
                          <View
                            key={log.id}
                            style={
                              !isLast
                                ? {
                                    borderBottomColor: colors.border,
                                    borderBottomWidth: StyleSheet.hairlineWidth,
                                  }
                                : undefined
                            }
                          >
                            <Pressable
                              onPress={() => toggleLog(log.id)}
                              style={[
                                styles.exerciseRow,
                                isExerciseOpen && { backgroundColor: colors.accentDim },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.rowExName,
                                  { color: isExerciseOpen ? colors.accent : colors.text },
                                ]}
                                numberOfLines={1}
                              >
                                {ex.name}
                              </Text>

                              <View style={styles.rowRight}>
                                <Text
                                  style={[styles.rowSummary, { color: colors.textSecondary }]}
                                  numberOfLines={1}
                                >
                                  {summarizeSets(log.sets)}
                                </Text>
                                {showPR && (
                                  <View
                                    style={[
                                      styles.prPill,
                                      { backgroundColor: colors.goldDim, borderColor: colors.gold },
                                    ]}
                                  >
                                    <Text style={[styles.prPillText, { color: colors.gold }]}>
                                      PR
                                    </Text>
                                  </View>
                                )}
                                <Ionicons
                                  name={isExerciseOpen ? 'chevron-down' : 'chevron-forward'}
                                  size={16}
                                  color={isExerciseOpen ? colors.accent : colors.textMuted}
                                />
                              </View>
                            </Pressable>

                            {/* Level 3: Individual Sets + Edit / History / Delete */}
                            {isExerciseOpen && (
                              <View
                                style={[
                                  styles.setsPanel,
                                  { backgroundColor: colors.surfaceElevated },
                                ]}
                              >
                                {log.sets.map((s, sIdx) => (
                                  <View
                                    key={s.id}
                                    style={[
                                      styles.setLine,
                                      sIdx < log.sets.length - 1 && {
                                        borderBottomColor: colors.border,
                                        borderBottomWidth: StyleSheet.hairlineWidth,
                                      },
                                    ]}
                                  >
                                    <Text style={[styles.setIndex, { color: colors.textMuted }]}>
                                      Satz {sIdx + 1}
                                    </Text>
                                    <Text style={[styles.setValue, { color: colors.text }]}>
                                      {s.weight > 0 ? formatWeight(s.weight) : 'BW'} × {s.reps} Wdh.
                                    </Text>
                                  </View>
                                ))}

                                <View style={styles.setFooterActions}>
                                  <Pressable
                                    onPress={() => {
                                      setEditingLog(log);
                                      setLoggingExercise(ex);
                                    }}
                                    style={styles.inlineActionBtn}
                                    hitSlop={8}
                                  >
                                    <Ionicons
                                      name="pencil-outline"
                                      size={14}
                                      color={colors.accent}
                                    />
                                    <Text style={[styles.inlineLinkText, { color: colors.accent }]}>
                                      Bearbeiten
                                    </Text>
                                  </Pressable>

                                  <Pressable
                                    onPress={() => setDetailExercise(ex)}
                                    style={styles.inlineActionBtn}
                                    hitSlop={8}
                                  >
                                    <Ionicons
                                      name="stats-chart-outline"
                                      size={14}
                                      color={colors.textSecondary}
                                    />
                                    <Text
                                      style={[
                                        styles.inlineLinkText,
                                        { color: colors.textSecondary },
                                      ]}
                                    >
                                      Verlauf
                                    </Text>
                                  </Pressable>

                                  <Pressable
                                    onPress={() => setPendingDeleteLog(log)}
                                    style={styles.inlineActionBtn}
                                    hitSlop={8}
                                  >
                                    <Ionicons
                                      name="trash-outline"
                                      size={14}
                                      color={colors.danger}
                                    />
                                    <Text style={[styles.inlineLinkText, { color: colors.danger }]}>
                                      Löschen
                                    </Text>
                                  </Pressable>
                                </View>
                              </View>
                            )}
                          </View>
                        );
                      })}
                  </View>
                );
              })}
            </>
          )
        ) : loggedExercises.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="barbell-outline" size={28} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              Keine Einträge gefunden
            </Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              {hasActiveExerciseFilter
                ? 'Keine geloggte Übung passt zu deinem aktuellen Filter.'
                : 'Hier erscheinen alle Übungen, für die du bereits Sätze eingetragen hast.'}
            </Text>
            {hasActiveExerciseFilter && (
              <Pressable
                onPress={() => {
                  setQuery('');
                  setMuscleFilter('all');
                  setSelectedGymId('all');
                }}
                style={[styles.emptyBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.emptyBtnText, { color: colors.accentText }]}>
                  Filter zurücksetzen
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          <>
            {hasActiveExerciseFilter && (
              <Text style={[styles.resultCountText, { color: colors.textMuted }]}>
                {loggedExercises.length}{' '}
                {loggedExercises.length === 1 ? 'Übung' : 'Übungen'} gefunden
              </Text>
            )}
            {loggedExercises.map((ex) => {
              const stats = getStats(ex.id, activeGymFilter);
              return (
                <Pressable
                  key={ex.id}
                  onPress={() => setDetailExercise(ex)}
                  style={[
                    styles.exCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.exName, { color: colors.text }]}>{ex.name}</Text>
                    <Text style={[styles.exMeta, { color: colors.textMuted }]}>
                      {EQUIPMENT_LABELS[ex.equipment]} · {stats.totalSessions}{' '}
                      {stats.totalSessions === 1 ? 'Einheit' : 'Einheiten'}
                    </Text>
                    {stats.lastLog && (
                      <Text style={[styles.exLastLine, { color: colors.textSecondary }]}>
                        <Text style={{ fontVariant: ['tabular-nums'] }}>
                          {formatDateDE(stats.lastLog.date)}
                        </Text>{' '}
                        ·{' '}
                        <Text style={{ color: colors.text, fontWeight: '700' }}>
                          {summarizeSets(stats.lastLog.sets)}
                        </Text>
                      </Text>
                    )}
                  </View>

                  {stats.totalSessions >= 2 && stats.bestWeight > 0 && (
                    <View
                      style={[
                        styles.prPillLarge,
                        { backgroundColor: colors.goldDim, borderColor: colors.gold },
                      ]}
                    >
                      <Text style={[styles.prPillLargeText, { color: colors.gold }]}>
                        PR {formatWeight(stats.bestWeight)}
                      </Text>
                    </View>
                  )}

                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      setEditingLog(null);
                      setLoggingExercise(ex);
                    }}
                    style={[styles.miniAddBtn, { backgroundColor: colors.accentDim }]}
                    hitSlop={6}
                  >
                    <Ionicons name="add" size={20} color={colors.accent} />
                  </Pressable>
                </Pressable>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* Floating + Eintragen Pill Button */}
      <Pressable
        onPress={() => {
          setPickerQuery('');
          setEditingLog(null);
          setShowExercisePicker(true);
        }}
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: colors.accent },
          pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
        ]}
      >
        <Ionicons name="add" size={20} color={colors.accentText} />
        <Text style={[styles.fabText, { color: colors.accentText }]}>Eintragen</Text>
      </Pressable>

      {/* Gym Filter Bottom Sheet (thumb-friendly!) */}
      <Modal
        visible={showGymDropdown}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGymDropdown(false)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowGymDropdown(false)} />
          <View
            style={[
              styles.pickerSheet,
              { backgroundColor: colors.surface, borderColor: colors.borderLight },
            ]}
          >
            <View style={[styles.handle, { backgroundColor: colors.borderLight }]} />
            <Text style={[styles.pickerTitle, { color: colors.text, marginBottom: 4 }]}>
              Gym filtern
            </Text>

            <Pressable
              onPress={() => {
                setSelectedGymId('all');
                setShowGymDropdown(false);
              }}
              style={[
                styles.dropdownRow,
                {
                  backgroundColor: selectedGymId === 'all' ? colors.accentDim : 'transparent',
                  borderBottomColor: colors.border,
                  borderRadius: Radius.sm,
                },
              ]}
            >
              <Text
                style={[
                  styles.dropdownRowText,
                  { color: selectedGymId === 'all' ? colors.accent : colors.text },
                ]}
              >
                Alle Gyms
              </Text>
              {selectedGymId === 'all' && (
                <Ionicons name="checkmark" size={19} color={colors.accent} />
              )}
            </Pressable>

            {state.gymProfiles.map((g, idx) => {
              const active = selectedGymId === g.id;
              const isLast = idx === state.gymProfiles.length - 1;
              return (
                <Pressable
                  key={g.id}
                  onPress={() => {
                    setSelectedGymId(g.id);
                    setShowGymDropdown(false);
                  }}
                  style={[
                    styles.dropdownRow,
                    {
                      backgroundColor: active ? colors.accentDim : 'transparent',
                      borderBottomColor: colors.border,
                      borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                      borderRadius: Radius.sm,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dropdownRowText,
                      { color: active ? colors.accent : colors.text },
                    ]}
                  >
                    {g.name}
                  </Text>
                  {active && <Ionicons name="checkmark" size={19} color={colors.accent} />}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* Specific Date Picker Modal */}
      <Modal
        visible={showDateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDateModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowDateModal(false)} />
          <View
            style={[
              styles.dateModalCard,
              { backgroundColor: colors.surface, borderColor: colors.borderLight },
            ]}
          >
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: colors.text }]}>Tag auswählen</Text>
              <Pressable onPress={() => setShowDateModal(false)} hitSlop={8}>
                <Ionicons name="close" size={21} color={colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.dateInputRow}>
              <TextInput
                value={dateInputDraft}
                onChangeText={(v) => {
                  setDateInputDraft(v);
                  if (dateInputError) setDateInputError(null);
                }}
                placeholder="TT.MM.JJJJ"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.dateField,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: dateInputError ? colors.danger : colors.border,
                    color: colors.text,
                  },
                ]}
              />
              <Pressable
                onPress={applyExactDateInput}
                style={[styles.dateApplyBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.dateApplyText, { color: colors.accentText }]}>OK</Text>
              </Pressable>
            </View>

            {dateInputError ? (
              <Text style={[styles.dateErrorText, { color: colors.danger }]}>{dateInputError}</Text>
            ) : null}

            {availableDateItems.length > 0 && (
              <>
                <Text style={[styles.dateListKicker, { color: colors.textMuted }]}>
                  GESPEICHERTE TRAININGSTAGE
                </Text>
                <ScrollView
                  style={{ maxHeight: 220 }}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {availableDateItems.map(({ iso, splitLabel }, idx) => {
                    const active = dateRange === 'exact' && exactDateISO === iso;
                    return (
                      <Pressable
                        key={iso}
                        onPress={() => {
                          setExactDateISO(iso);
                          setDateRange('exact');
                          setShowDateModal(false);
                        }}
                        style={[
                          styles.dropdownRow,
                          {
                            backgroundColor: active ? colors.accentDim : 'transparent',
                            borderBottomColor: colors.border,
                            borderBottomWidth:
                              idx === availableDateItems.length - 1 ? 0 : StyleSheet.hairlineWidth,
                            paddingHorizontal: 10,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dropdownRowText,
                            {
                              color: active ? colors.accent : colors.text,
                              fontVariant: ['tabular-nums'],
                            },
                          ]}
                        >
                          {formatDateDE(iso)}{' '}
                          <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>
                            · {splitLabel}
                          </Text>
                        </Text>
                        {active && <Ionicons name="checkmark" size={18} color={colors.accent} />}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Safe Delete Confirmation Modal */}
      <Modal
        visible={!!pendingDeleteLog}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingDeleteLog(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPendingDeleteLog(null)} />
          <View
            style={[
              styles.confirmCard,
              { backgroundColor: colors.surface, borderColor: colors.borderLight },
            ]}
          >
            <Text style={[styles.confirmTitle, { color: colors.text }]}>Eintrag löschen?</Text>
            <Text style={[styles.confirmSub, { color: colors.textSecondary }]}>
              {pendingDeleteLog
                ? `${exerciseMap.get(pendingDeleteLog.exerciseId)?.name ?? 'Übung'} (${formatDateDE(
                    pendingDeleteLog.date
                  )}) wird dauerhaft entfernt.`
                : ''}
            </Text>
            <View style={styles.confirmBtnRow}>
              <Pressable
                onPress={() => setPendingDeleteLog(null)}
                style={[
                  styles.confirmBtn,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.confirmBtnText, { color: colors.text }]}>Abbrechen</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (pendingDeleteLog) deleteLog(pendingDeleteLog.id);
                  setPendingDeleteLog(null);
                }}
                style={[
                  styles.confirmBtn,
                  { backgroundColor: colors.danger, borderColor: colors.danger },
                ]}
              >
                <Text style={[styles.confirmBtnText, { color: '#FFFFFF' }]}>Löschen</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Exercise Picker Modal for "+ Eintragen" */}
      <Modal
        visible={showExercisePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExercisePicker(false)}
      >
        <KeyboardAvoidingView
          style={styles.sheetBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowExercisePicker(false)}
          />
          <View
            style={[
              styles.pickerSheet,
              { backgroundColor: colors.surface, borderColor: colors.borderLight },
            ]}
          >
            <View style={[styles.handle, { backgroundColor: colors.borderLight }]} />
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: colors.text }]}>Übung wählen</Text>
              <Pressable onPress={() => setShowExercisePicker(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <View
              style={[
                styles.searchWrap,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <Ionicons name="search" size={16} color={colors.textMuted} />
              <TextInput
                value={pickerQuery}
                onChangeText={setPickerQuery}
                placeholder="Übung suchen..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: 380 }}
              keyboardShouldPersistTaps="handled"
            >
              {pickerExercises.map((ex, idx) => (
                <Pressable
                  key={ex.id}
                  onPress={() => {
                    setShowExercisePicker(false);
                    setEditingLog(null);
                    setLoggingExercise(ex);
                  }}
                  style={[
                    styles.pickerRow,
                    idx < pickerExercises.length - 1 && {
                      borderBottomColor: colors.border,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pickerRowName, { color: colors.text }]}>{ex.name}</Text>
                    <Text style={[styles.pickerRowMeta, { color: colors.textMuted }]}>
                      {EQUIPMENT_LABELS[ex.equipment]} ·{' '}
                      {ex.muscleGroups.map((m) => MUSCLE_LABELS[m]).join(', ')}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ExerciseDetailModal
        visible={!!detailExercise}
        exercise={detailExercise}
        stats={detailExercise ? getStats(detailExercise.id, activeGymFilter) : null}
        logs={detailExercise ? getLogsForExercise(detailExercise.id, activeGymFilter) : []}
        onClose={() => setDetailExercise(null)}
        onAddLog={(ex) => {
          setDetailExercise(null);
          setEditingLog(null);
          setLoggingExercise(ex);
        }}
        onEditLog={(ex, log) => {
          setDetailExercise(null);
          setEditingLog(log);
          setLoggingExercise(ex);
        }}
        onRequestDeleteLog={(log) => setPendingDeleteLog(log)}
      />

      <LogSetModal
        visible={!!loggingExercise}
        exercise={loggingExercise}
        lastLog={loggingExercise ? getStats(loggingExercise.id, activeGymFilter).lastLog : null}
        editingLog={editingLog}
        onClose={() => {
          setLoggingExercise(null);
          setEditingLog(null);
        }}
        onSave={(input) => {
          if (editingLog) {
            updateLog(editingLog.id, { date: input.date, sets: input.sets });
          } else {
            logWorkout({
              ...input,
              gymId: activeGymFilter,
            });
          }
          setLoggingExercise(null);
          setEditingLog(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerSurface: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
  },
  gymDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: 155,
  },
  gymDropdownText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  topControls: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 6,
    gap: 10,
  },
  segmentedTrack: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 3,
  },
  segmentedItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedItemActive: {
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentedLabel: {
    fontSize: 14,
    fontWeight: '800',
  },
  filterRow: {
    gap: 7,
    paddingBottom: 2,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: 6,
    paddingBottom: 114,
    gap: 10,
  },
  resultCountText: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 2,
  },
  sessionCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
  },
  sessionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'nowrap',
  },
  sessionDate: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  sessionDot: {
    fontSize: 14,
    fontWeight: '800',
  },
  sessionSplit: {
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  sessionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 3,
  },
  sessionMeta: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  sessionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gymBadge: {
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 3,
    maxWidth: 112,
  },
  gymBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
  },
  rowExName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  rowSummary: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  prPill: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  prPillText: {
    fontSize: 10,
    fontWeight: '900',
  },
  setsPanel: {
    paddingHorizontal: Spacing.md,
    paddingTop: 4,
    paddingBottom: 10,
  },
  setLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
  },
  setIndex: {
    fontSize: 13,
    fontWeight: '700',
  },
  setValue: {
    fontSize: 13.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  setFooterActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 10,
  },
  inlineActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  inlineLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  exCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 13,
  },
  exName: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  exMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  exLastLine: {
    fontSize: 12.5,
    marginTop: 5,
  },
  prPillLarge: {
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  prPillLargeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  miniAddBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.xl,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  emptyIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radius.pill,
    marginTop: 6,
  },
  emptyBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: Radius.pill,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  fabText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 11, 0.72)',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dropdownRowText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  dateModalCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 10,
  },
  dateInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dateField: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  dateApplyBtn: {
    borderRadius: Radius.sm,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  dateApplyText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  dateErrorText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dateListKicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginTop: 4,
  },
  confirmCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: 10,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  confirmSub: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  confirmBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  confirmBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 11, 0.72)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 32 : 24,
    gap: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 4,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  pickerRowName: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  pickerRowMeta: {
    fontSize: 12,
    marginTop: 2,
  },
});
