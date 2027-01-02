import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  ALL_MUSCLES,
  MUSCLE_LABELS,
  SPLIT_META,
  SPLIT_SYSTEMS,
  formatCustomDayLabel,
} from '../data/defaultExercises';
import { Exercise } from '../types';
import { Radius, Spacing } from '../theme';
import { SpinWheel } from '../components/SpinWheel';
import { WheelResultModal } from '../components/WheelResultModal';
import { LogSetModal } from '../components/LogSetModal';
import { GripPlateLogo } from '../components/GripPlateLogo';
import { formatDateDE, summarizeSets } from '../utils/format';

export function WorkoutScreen() {
  const {
    state,
    colors,
    activeGym,
    wheelPool,
    doneTodaySet,
    skippedTodaySet,
    setSplitSystem,
    setSelectedSplit,
    setSelectedCustomSplitDayId,
    toggleCustomMuscle,
    skipExerciseToday,
    toggleExerciseBlocked,
    resetTodaySession,
    logWorkout,
    getStats,
  } = useApp();

  const { width } = useWindowDimensions();
  const wheelSize = Math.min(308, Math.max(248, width - 64));

  const [resultExercise, setResultExercise] = useState<Exercise | null>(null);
  const [loggingExercise, setLoggingExercise] = useState<Exercise | null>(null);
  const [showSplitPicker, setShowSplitPicker] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  };

  const activeSystem = useMemo(
    () => SPLIT_SYSTEMS.find((s) => s.id === state.splitSystem) ?? SPLIT_SYSTEMS[0],
    [state.splitSystem]
  );

  const isCustomEditableSplit =
    state.splitSystem === 'four_split' || state.splitSystem === 'five_split';

  const visibleSplitDays = useMemo(() => {
    if (state.splitSystem === 'four_split' || state.splitSystem === 'five_split') {
      return state.customSplits[state.splitSystem].map((day, idx) => ({
        id: day.id,
        label: formatCustomDayLabel(day.muscles, `Tag ${idx + 1}`),
        mciIcon: ['dumbbell', 'weight-lifter', 'lightning-bolt', 'run-fast', 'arm-flex'][idx % 5],
      }));
    }
    return activeSystem.days
      .map((dayId) => SPLIT_META.find((m) => m.id === dayId))
      .filter((item): item is (typeof SPLIT_META)[number] => !!item);
  }, [activeSystem, state.splitSystem, state.customSplits]);

  const doneTodayExercises = useMemo(
    () => state.exercises.filter((ex) => doneTodaySet.has(ex.id)),
    [state.exercises, doneTodaySet]
  );

  const handleSaveLog = (input: {
    exerciseId: string;
    date: string;
    sets: { weight: number; reps: number }[];
    note?: string;
  }) => {
    logWorkout(input);
    setLoggingExercise(null);
    showToast('Sätze gespeichert!');
  };

  const useEqualGrid = visibleSplitDays.length <= 3;

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      {/* Elevated Depth Header */}
      <View
        style={[
          styles.headerSurface,
          {
            backgroundColor: colors.headerBg,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <GripPlateLogo size={36} />
          <Text style={[styles.brand, { color: colors.text }]} numberOfLines={1}>
            GYM <Text style={{ color: colors.accent }}>RANDOMIZER</Text>
          </Text>
        </View>

        <View
          style={[
            styles.gymPill,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.borderLight },
          ]}
        >
          <MaterialCommunityIcons name="map-marker-radius" size={14} color={colors.accent} />
          <Text style={[styles.gymPillText, { color: colors.text }]} numberOfLines={1}>
            {activeGym?.name ?? 'Gym 1'}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Split Day Row (ONLY the days from the user's selected split system!) */}
        {useEqualGrid ? (
          <View style={styles.splitGrid}>
            {visibleSplitDays.map((split) => {
              const active = state.selectedSplit === split.id;
              return (
                <Pressable
                  key={split.id}
                  onPress={() => setSelectedSplit(split.id as any)}
                  style={[
                    styles.splitTile,
                    {
                      backgroundColor: active ? colors.surfaceElevated : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.splitIconCircle,
                      {
                        backgroundColor: active ? colors.accentDim : colors.surfaceElevated,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={split.mciIcon as any}
                      size={20}
                      color={active ? colors.accent : colors.textSecondary}
                    />
                  </View>
                  <Text
                    style={[
                      styles.splitTileLabel,
                      { color: active ? colors.accent : colors.text },
                    ]}
                    numberOfLines={1}
                  >
                    {split.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.splitScrollRow}
          >
            {visibleSplitDays.map((split) => {
              const active = isCustomEditableSplit
                ? state.selectedCustomSplitDayId === split.id
                : state.selectedSplit === split.id;
              return (
                <Pressable
                  key={split.id}
                  onPress={() =>
                    isCustomEditableSplit
                      ? setSelectedCustomSplitDayId(split.id)
                      : setSelectedSplit(split.id as any)
                  }
                  style={[
                    styles.splitScrollTile,
                    {
                      backgroundColor: active ? colors.surfaceElevated : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.splitIconCircle,
                      {
                        backgroundColor: active ? colors.accentDim : colors.surfaceElevated,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={split.mciIcon as any}
                      size={19}
                      color={active ? colors.accent : colors.textSecondary}
                    />
                  </View>
                  <Text
                    style={[
                      styles.splitTileLabel,
                      { color: active ? colors.accent : colors.text },
                    ]}
                    numberOfLines={1}
                  >
                    {split.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Custom muscle combo chips (only when Eigene Kombi is selected) */}
        {state.selectedSplit === 'custom' && (
          <View
            style={[
              styles.customBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.muscleWrap}>
              {ALL_MUSCLES.map((m) => {
                const active = state.customMuscles.includes(m);
                return (
                  <Pressable
                    key={m}
                    onPress={() => toggleCustomMuscle(m)}
                    style={[
                      styles.muscleChip,
                      {
                        backgroundColor: active ? colors.accentDim : colors.surfaceElevated,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.muscleChipText,
                        { color: active ? colors.accent : colors.textSecondary },
                      ]}
                    >
                      {MUSCLE_LABELS[m]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Spin Wheel Hero Card */}
        <View
          style={[
            styles.wheelCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <SpinWheel
            exercises={wheelPool}
            size={wheelSize}
            onResult={setResultExercise}
          />
        </View>

        {/* Bottom Info & Action Row (fills space cleanly with real utility) */}
        <View style={styles.bottomGrid}>
          <Pressable
            onPress={() => setShowSplitPicker(true)}
            style={[
              styles.infoTile,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.infoTileTop}>
              <MaterialCommunityIcons name="swap-horizontal" size={16} color={colors.accent} />
              <Text style={[styles.infoTileLabel, { color: colors.textMuted }]}>SPLIT-SYSTEM</Text>
            </View>
            <Text style={[styles.infoTileValue, { color: colors.text }]} numberOfLines={1}>
              {activeSystem.label}
            </Text>
          </Pressable>

          <View
            style={[
              styles.infoTile,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.infoTileTop}>
              <Ionicons name="checkmark-circle" size={15} color={colors.green} />
              <Text style={[styles.infoTileLabel, { color: colors.textMuted }]}>HEUTE</Text>
              {(doneTodaySet.size > 0 || skippedTodaySet.size > 0) && (
                <Pressable onPress={resetTodaySession} hitSlop={8} style={{ marginLeft: 'auto' }}>
                  <Text style={[styles.resetMini, { color: colors.cyan }]}>Reset</Text>
                </Pressable>
              )}
            </View>
            <Text style={[styles.infoTileValue, { color: colors.text }]}>
              {doneTodaySet.size} erledigt
              {skippedTodaySet.size > 0 ? ` · ${skippedTodaySet.size} skip` : ''}
            </Text>
          </View>
        </View>

        {/* Done Today List */}
        {doneTodayExercises.length > 0 && (
          <View style={styles.todaySection}>
            {doneTodayExercises.map((ex) => {
              const stats = getStats(ex.id);
              return (
                <Pressable
                  key={ex.id}
                  onPress={() => setLoggingExercise(ex)}
                  style={[
                    styles.todayCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={18} color={colors.green} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.todayExName, { color: colors.text }]}>{ex.name}</Text>
                    <Text style={[styles.todayExMeta, { color: colors.textSecondary }]}>
                      {stats.lastLog
                        ? `${summarizeSets(stats.lastLog.sets)} · ${formatDateDE(stats.lastLog.date)}`
                        : 'Erledigt'}
                    </Text>
                  </View>
                  <Ionicons name="add-circle-outline" size={20} color={colors.accent} />
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Toast */}
      {toast && (
        <View
          style={[
            styles.toast,
            { backgroundColor: colors.surfaceHigh, borderColor: colors.accent },
          ]}
          pointerEvents="none"
        >
          <Text style={[styles.toastText, { color: colors.text }]}>{toast}</Text>
        </View>
      )}

      {/* Quick Split System Switcher Modal */}
      <Modal
        visible={showSplitPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSplitPicker(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowSplitPicker(false)} />
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.borderLight },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Wie trainierst du?</Text>
              <Pressable onPress={() => setShowSplitPicker(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>
            {SPLIT_SYSTEMS.map((sys, idx) => {
              const active = sys.id === state.splitSystem;
              const isLast = idx === SPLIT_SYSTEMS.length - 1;
              return (
                <Pressable
                  key={sys.id}
                  onPress={() => {
                    setSplitSystem(sys.id);
                    setShowSplitPicker(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    paddingVertical: 14,
                    paddingHorizontal: 10,
                    borderRadius: Radius.sm,
                    backgroundColor: active ? colors.accentDim : 'transparent',
                    borderBottomColor: colors.border,
                    borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                  }}
                >
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 14.5,
                      fontWeight: '700',
                      color: active ? colors.accent : colors.text,
                    }}
                  >
                    {sys.label}
                  </Text>
                  {active ? (
                    <Ionicons name="checkmark" size={20} color={colors.accent} />
                  ) : (
                    <View style={{ width: 20 }} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>

      <WheelResultModal
        visible={!!resultExercise}
        exercise={resultExercise}
        stats={resultExercise ? getStats(resultExercise.id) : null}
        onClose={() => setResultExercise(null)}
        onLogNow={(ex) => {
          setResultExercise(null);
          setLoggingExercise(ex);
        }}
        onSpinAgain={() => setResultExercise(null)}
        onSkipToday={(ex) => {
          skipExerciseToday(ex.id);
          setResultExercise(null);
          showToast(`${ex.name} übersprungen`);
        }}
        onBlockExercise={(ex) => {
          toggleExerciseBlocked(ex.id);
          setResultExercise(null);
          showToast(`${ex.name} dauerhaft geblockt`);
        }}
      />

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
  },
  headerSurface: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
    marginRight: 8,
  },
  brand: {
    fontSize: 17.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  gymPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    maxWidth: 130,
  },
  gymPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 24,
    gap: Spacing.md,
  },
  splitGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  splitTile: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: Radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 7,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  splitScrollRow: {
    gap: 10,
    paddingRight: 4,
  },
  splitScrollTile: {
    minWidth: 104,
    borderWidth: 1.5,
    borderRadius: Radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 7,
  },
  splitIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitTileLabel: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  customBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
  },
  muscleWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  muscleChip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  muscleChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  wheelCard: {
    borderWidth: 1,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 3,
  },
  bottomGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  infoTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 4,
  },
  infoTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  infoTileLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  infoTileValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  resetMini: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  todaySection: {
    gap: 8,
  },
  todayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
  },
  todayExName: {
    fontSize: 14,
    fontWeight: '700',
  },
  todayExMeta: {
    fontSize: 11.5,
    marginTop: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 11, 0.72)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  systemOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
  },
  systemOptionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  systemOptionDesc: {
    fontSize: 11.5,
    marginTop: 2,
  },
  toast: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
  toastText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
