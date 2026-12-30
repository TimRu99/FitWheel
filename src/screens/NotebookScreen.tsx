import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { ALL_MUSCLES, EQUIPMENT_LABELS, MUSCLE_LABELS } from '../data/defaultExercises';
import { Exercise, MuscleGroup } from '../types';
import { Colors, Radius, Spacing } from '../theme';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { LogSetModal } from '../components/LogSetModal';
import {
  formatDateDE,
  formatRelativeDateDE,
  formatWeight,
  summarizeSets,
} from '../utils/format';

export function NotebookScreen() {
  const { state, getStats, getLogsForExercise, logWorkout, deleteLog, seedDemoLogs } = useApp();
  const [query, setQuery] = useState('');
  const [onlyWithLogs, setOnlyWithLogs] = useState(false);
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'all'>('all');

  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [loggingExercise, setLoggingExercise] = useState<Exercise | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.exercises
      .filter((ex) => {
        if (q && !ex.name.toLowerCase().includes(q)) return false;
        if (muscleFilter !== 'all' && !ex.muscleGroups.includes(muscleFilter)) return false;
        if (onlyWithLogs && getStats(ex.id).totalSessions === 0) return false;
        return true;
      })
      .sort((a, b) => {
        const sa = getStats(a.id);
        const sb = getStats(b.id);
        if (sa.lastLog && sb.lastLog) return sb.lastLog.date.localeCompare(sa.lastLog.date);
        if (sa.lastLog) return -1;
        if (sb.lastLog) return 1;
        return a.name.localeCompare(b.name, 'de');
      });
  }, [state.exercises, query, muscleFilter, onlyWithLogs, getStats]);

  const totalSessions = state.logs.length;
  const loggedExercisesCount = useMemo(
    () => new Set(state.logs.map((l) => l.exerciseId)).size,
    [state.logs]
  );

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Notizbuch</Text>
          <Text style={styles.subtitle}>
            Dein Übungs-Gedächtnis: {totalSessions}{' '}
            {totalSessions === 1 ? 'Eintrag' : 'Einträge'} bei {loggedExercisesCount} Übungen
          </Text>
        </View>

        {/* Empty helper with demo data button */}
        {state.logs.length === 0 && (
          <View style={styles.demoBanner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.demoTitle}>Noch keine Logs gespeichert</Text>
              <Text style={styles.demoText}>
                Starte direkt mit einer Übung – oder lade ein paar Beispiel-Logs, um das
                Gedächtnis beim Drehen zu testen.
              </Text>
            </View>
            <Pressable onPress={seedDemoLogs} style={styles.demoBtn}>
              <Text style={styles.demoBtnText}>Demo</Text>
            </Pressable>
          </View>
        )}

        {/* Search */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Übung suchen..."
            placeholderTextColor={Colors.textMuted}
            style={styles.searchInput}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {/* Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <Pressable
            onPress={() => setOnlyWithLogs((v) => !v)}
            style={[styles.chip, onlyWithLogs && styles.chipActive]}
          >
            <Ionicons
              name="time-outline"
              size={13}
              color={onlyWithLogs ? Colors.accentText : Colors.textSecondary}
            />
            <Text style={[styles.chipText, onlyWithLogs && styles.chipTextActive]}>
              Mit Verlauf
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setMuscleFilter('all')}
            style={[styles.chip, muscleFilter === 'all' && styles.chipActive]}
          >
            <Text style={[styles.chipText, muscleFilter === 'all' && styles.chipTextActive]}>
              Alle
            </Text>
          </Pressable>

          {ALL_MUSCLES.map((m) => {
            const active = muscleFilter === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMuscleFilter(m)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {MUSCLE_LABELS[m]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Exercise Notebook Cards */}
        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="book-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyText}>Keine passenden Übungen gefunden.</Text>
          </View>
        ) : (
          filtered.map((ex) => {
            const stats = getStats(ex.id);
            const hasHistory = !!stats.lastLog;
            return (
              <Pressable
                key={ex.id}
                onPress={() => setDetailExercise(ex)}
                style={[styles.card, hasHistory && styles.cardWithHistory]}
              >
                <View style={styles.cardMain}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.exName}>{ex.name}</Text>
                    <Text style={styles.exMeta}>
                      {EQUIPMENT_LABELS[ex.equipment]} ·{' '}
                      {ex.muscleGroups.map((m) => MUSCLE_LABELS[m]).join(', ')}
                    </Text>

                    {stats.lastLog ? (
                      <View style={styles.lastLogRow}>
                        <Ionicons name="time-outline" size={13} color={Colors.accent} />
                        <Text style={styles.lastLogText}>
                          {formatDateDE(stats.lastLog.date)} ({formatRelativeDateDE(stats.lastLog.date)}):{' '}
                          <Text style={{ color: Colors.text, fontWeight: '700' }}>
                            {summarizeSets(stats.lastLog.sets)}
                          </Text>
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.noLogText}>Noch kein Eintrag</Text>
                    )}

                    {stats.bestWeight > 0 && (
                      <View style={styles.prRow}>
                        <Ionicons name="trophy-outline" size={12} color={Colors.gold} />
                        <Text style={styles.prText}>
                          Bestleistung: {formatWeight(stats.bestWeight)}
                        </Text>
                      </View>
                    )}
                  </View>

                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      setLoggingExercise(ex);
                    }}
                    style={styles.quickLogBtn}
                    hitSlop={6}
                  >
                    <Ionicons name="add" size={22} color={Colors.accentText} />
                  </Pressable>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <ExerciseDetailModal
        visible={!!detailExercise}
        exercise={detailExercise}
        stats={detailExercise ? getStats(detailExercise.id) : null}
        logs={detailExercise ? getLogsForExercise(detailExercise.id) : []}
        onClose={() => setDetailExercise(null)}
        onAddLog={(ex) => {
          setDetailExercise(null);
          setLoggingExercise(ex);
        }}
        onDeleteLog={deleteLog}
      />

      <LogSetModal
        visible={!!loggingExercise}
        exercise={loggingExercise}
        lastLog={loggingExercise ? getStats(loggingExercise.id).lastLog : null}
        onClose={() => setLoggingExercise(null)}
        onSave={(input) => {
          logWorkout(input);
          setLoggingExercise(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 36,
  },
  header: {
    marginBottom: Spacing.md,
  },
  title: {
    color: Colors.text,
    fontSize: 25,
    fontWeight: '900',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
  },
  demoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    borderRadius: Radius.md,
    padding: 13,
    marginBottom: Spacing.md,
  },
  demoTitle: {
    color: Colors.text,
    fontSize: 13.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  demoText: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  demoBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.sm,
  },
  demoBtnText: {
    color: Colors.accentText,
    fontSize: 12.5,
    fontWeight: '800',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 14,
    paddingVertical: 0,
  },
  chipRow: {
    gap: 7,
    paddingBottom: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  chipActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: Colors.accentText,
    fontWeight: '800',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13.5,
  },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 13,
    marginBottom: 9,
  },
  cardWithHistory: {
    borderColor: Colors.borderLight,
  },
  cardMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  exName: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  exMeta: {
    color: Colors.textMuted,
    fontSize: 11.5,
    marginTop: 2,
  },
  lastLogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 7,
  },
  lastLogText: {
    color: Colors.textSecondary,
    fontSize: 12,
    flex: 1,
  },
  noLogText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 6,
  },
  prRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  prText: {
    color: Colors.gold,
    fontSize: 11.5,
    fontWeight: '700',
  },
  quickLogBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
