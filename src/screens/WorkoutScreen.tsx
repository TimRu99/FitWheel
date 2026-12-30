import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { ALL_MUSCLES, EQUIPMENT_LABELS, MUSCLE_LABELS, SPLIT_META } from '../data/defaultExercises';
import { Exercise } from '../types';
import { Colors, Radius, Spacing } from '../theme';
import { SpinWheel } from '../components/SpinWheel';
import { WheelResultModal } from '../components/WheelResultModal';
import { LogSetModal } from '../components/LogSetModal';
import { formatDateDE, summarizeSets } from '../utils/format';

export function WorkoutScreen() {
  const {
    state,
    activeGym,
    wheelPool,
    doneTodaySet,
    skippedTodaySet,
    setSelectedSplit,
    toggleCustomMuscle,
    toggleBlockedEquipment,
    skipExerciseToday,
    toggleExerciseBlocked,
    resetTodaySession,
    logWorkout,
    getStats,
  } = useApp();

  const { width } = useWindowDimensions();
  const wheelSize = Math.min(324, Math.max(256, width - 48));

  const [resultExercise, setResultExercise] = useState<Exercise | null>(null);
  const [loggingExercise, setLoggingExercise] = useState<Exercise | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  };

  const currentSplitMeta = SPLIT_META.find((s) => s.id === state.selectedSplit) ?? SPLIT_META[0];
  const bodyweightBlocked = state.filters.blockedEquipment.includes('bodyweight');

  const doneTodayExercises = useMemo(
    () => state.exercises.filter((ex) => doneTodaySet.has(ex.id)),
    [state.exercises, doneTodaySet]
  );

  const handleWheelResult = (exercise: Exercise) => {
    setResultExercise(exercise);
  };

  const handleSaveLog = (input: {
    exerciseId: string;
    date: string;
    sets: { weight: number; reps: number }[];
    note?: string;
  }) => {
    logWorkout(input);
    setLoggingExercise(null);
    showToast('Sätze gespeichert! 💪');
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>
              FIT<Text style={{ color: Colors.accent }}>WHEEL</Text>
            </Text>
            <Text style={styles.subtitle}>
              {activeGym?.name ?? 'Mein Gym'} · {wheelPool.length} Übungen im Rad
            </Text>
          </View>

          <Pressable
            onPress={() => toggleBlockedEquipment('bodyweight')}
            style={[styles.quickChip, bodyweightBlocked && styles.quickChipActive]}
          >
            <Ionicons
              name={bodyweightBlocked ? 'ban' : 'body-outline'}
              size={14}
              color={bodyweightBlocked ? Colors.accentText : Colors.textSecondary}
            />
            <Text
              style={[
                styles.quickChipText,
                bodyweightBlocked && { color: Colors.accentText, fontWeight: '800' },
              ]}
            >
              {bodyweightBlocked ? 'Ohne Eigengew.' : 'Eigengew. an'}
            </Text>
          </Pressable>
        </View>

        {/* Split Selector */}
        <Text style={styles.sectionLabel}>Heute steht an</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.splitRow}
        >
          {SPLIT_META.map((split) => {
            const active = state.selectedSplit === split.id;
            return (
              <Pressable
                key={split.id}
                onPress={() => setSelectedSplit(split.id)}
                style={[styles.splitCard, active && styles.splitCardActive]}
              >
                <Ionicons
                  name={split.icon as any}
                  size={18}
                  color={active ? Colors.accent : Colors.textSecondary}
                />
                <Text style={[styles.splitLabel, active && styles.splitLabelActive]}>
                  {split.label}
                </Text>
                <Text style={styles.splitSub} numberOfLines={1}>
                  {split.subtitle}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Custom muscle combo chips */}
        {state.selectedSplit === 'custom' && (
          <View style={styles.customBox}>
            <Text style={styles.customTitle}>Eigene Muskel-Kombi wählen</Text>
            <View style={styles.muscleWrap}>
              {ALL_MUSCLES.map((m) => {
                const active = state.customMuscles.includes(m);
                return (
                  <Pressable
                    key={m}
                    onPress={() => toggleCustomMuscle(m)}
                    style={[styles.muscleChip, active && styles.muscleChipActive]}
                  >
                    <Text style={[styles.muscleChipText, active && styles.muscleChipTextActive]}>
                      {MUSCLE_LABELS[m]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Active filter badges */}
        {state.filters.blockedEquipment.length > 0 && (
          <View style={styles.activeFiltersRow}>
            <Ionicons name="funnel-outline" size={13} color={Colors.textMuted} />
            <Text style={styles.activeFiltersText}>
              Geblockt:{' '}
              {state.filters.blockedEquipment.map((eq) => EQUIPMENT_LABELS[eq]).join(', ')}
            </Text>
          </View>
        )}

        {/* Spin Wheel Hero */}
        <View style={styles.wheelCard}>
          <View style={styles.wheelMetaRow}>
            <View style={styles.poolBadge}>
              <Text style={styles.poolBadgeText}>
                {currentSplitMeta.label} · {wheelPool.length} frei
              </Text>
            </View>
            {(doneTodaySet.size > 0 || skippedTodaySet.size > 0) && (
              <Pressable onPress={resetTodaySession} hitSlop={8}>
                <Text style={styles.resetLink}>Tag resetten</Text>
              </Pressable>
            )}
          </View>

          <SpinWheel
            exercises={wheelPool}
            size={wheelSize}
            onResult={handleWheelResult}
          />

          <Text style={styles.wheelHint}>
            Tippe auf <Text style={{ color: Colors.accent, fontWeight: '800' }}>DREH</Text>, um
            deine nächste Übung zu würfeln.
          </Text>
        </View>

        {/* Done Today List */}
        {doneTodayExercises.length > 0 && (
          <View style={styles.todaySection}>
            <View style={styles.todayHeader}>
              <Ionicons name="checkmark-circle" size={18} color={Colors.green} />
              <Text style={styles.todayTitle}>
                Heute erledigt ({doneTodayExercises.length})
              </Text>
            </View>
            {doneTodayExercises.map((ex) => {
              const stats = getStats(ex.id);
              return (
                <Pressable
                  key={ex.id}
                  onPress={() => setLoggingExercise(ex)}
                  style={styles.todayCard}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.todayExName}>{ex.name}</Text>
                    <Text style={styles.todayExMeta}>
                      {stats.lastLog
                        ? `${summarizeSets(stats.lastLog.sets)} · ${formatDateDE(stats.lastLog.date)}`
                        : 'Als erledigt markiert'}
                    </Text>
                  </View>
                  <Ionicons name="add-circle-outline" size={20} color={Colors.accent} />
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Skipped info */}
        {skippedTodaySet.size > 0 && (
          <View style={styles.skippedNote}>
            <Ionicons name="eye-off-outline" size={14} color={Colors.orange} />
            <Text style={styles.skippedNoteText}>
              {skippedTodaySet.size}{' '}
              {skippedTodaySet.size === 1 ? 'Übung' : 'Übungen'} für heute übersprungen
              (belegt/Skip).
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Toast */}
      {toast && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      {/* Wheel Result Memory Modal */}
      <WheelResultModal
        visible={!!resultExercise}
        exercise={resultExercise}
        stats={resultExercise ? getStats(resultExercise.id) : null}
        onClose={() => setResultExercise(null)}
        onLogNow={(ex) => {
          setResultExercise(null);
          setLoggingExercise(ex);
        }}
        onSpinAgain={() => {
          setResultExercise(null);
        }}
        onSkipToday={(ex) => {
          skipExerciseToday(ex.id);
          setResultExercise(null);
          showToast(`${ex.name} für heute übersprungen`);
        }}
        onBlockExercise={(ex) => {
          toggleExerciseBlocked(ex.id);
          setResultExercise(null);
          showToast(`${ex.name} dauerhaft geblockt`);
        }}
      />

      {/* Quick Set Logger */}
      <LogSetModal
        visible={!!loggingExercise}
        exercise={loggingExercise}
        lastLog={loggingExercise ? getStats(loggingExercise.id).lastLog : null}
        onClose={() => setLoggingExercise(null)}
        onSave={handleSaveLog}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  brand: {
    color: Colors.text,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 1,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    marginTop: 1,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  quickChipActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  quickChipText: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  splitRow: {
    gap: 10,
    paddingBottom: 6,
  },
  splitCard: {
    width: 132,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 12,
    gap: 4,
  },
  splitCardActive: {
    backgroundColor: Colors.surfaceElevated,
    borderColor: Colors.accent,
  },
  splitLabel: {
    color: Colors.text,
    fontSize: 14.5,
    fontWeight: '800',
  },
  splitLabelActive: {
    color: Colors.accent,
  },
  splitSub: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  customBox: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 12,
    marginTop: 8,
  },
  customTitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  muscleWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  muscleChip: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  muscleChipActive: {
    backgroundColor: Colors.accentDim,
    borderColor: Colors.accent,
  },
  muscleChipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  muscleChipTextActive: {
    color: Colors.accent,
    fontWeight: '800',
  },
  activeFiltersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  activeFiltersText: {
    color: Colors.textMuted,
    fontSize: 11.5,
  },
  wheelCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  wheelMetaRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  poolBadge: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  poolBadgeText: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  resetLink: {
    color: Colors.cyan,
    fontSize: 12,
    fontWeight: '700',
  },
  wheelHint: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
  },
  todaySection: {
    marginTop: Spacing.lg,
  },
  todayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  todayTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  todayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 13,
    marginBottom: 8,
  },
  todayExName: {
    color: Colors.text,
    fontSize: 14.5,
    fontWeight: '700',
  },
  todayExMeta: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  skippedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  skippedNoteText: {
    color: Colors.orange,
    fontSize: 12,
    fontWeight: '600',
  },
  toast: {
    position: 'absolute',
    bottom: 18,
    alignSelf: 'center',
    backgroundColor: Colors.surfaceHigh,
    borderWidth: 1,
    borderColor: Colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
  toastText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
});
