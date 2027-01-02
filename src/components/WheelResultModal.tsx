import React from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Exercise, ExerciseStats } from '../types';
import {
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  getExerciseImageSource,
} from '../data/defaultExercises';
import { useTheme } from '../context/AppContext';
import { Radius, Spacing } from '../theme';
import {
  formatDateDE,
  formatRelativeDateDE,
  formatWeight,
  getTodayISO,
} from '../utils/format';

interface WheelResultModalProps {
  visible: boolean;
  exercise: Exercise | null;
  stats: ExerciseStats | null;
  onClose: () => void;
  onLogNow: (exercise: Exercise) => void;
  onSpinAgain: () => void;
  onSkipToday: (exercise: Exercise) => void;
  onBlockExercise: (exercise: Exercise) => void;
}

export function WheelResultModal({
  visible,
  exercise,
  stats,
  onClose,
  onLogNow,
  onSpinAgain,
  onSkipToday,
  onBlockExercise,
}: WheelResultModalProps) {
  const colors = useTheme();
  if (!exercise) return null;

  const lastLog = stats?.lastLog ?? null;
  const setCount = lastLog ? lastLog.sets.length : 0;
  const lastMaxWeight =
    lastLog && lastLog.sets.length > 0 ? Math.max(...lastLog.sets.map((s) => s.weight)) : 0;
  const lastMaxReps =
    lastLog && lastLog.sets.length > 0 ? Math.max(...lastLog.sets.map((s) => s.reps)) : 0;
  const isWeightedLast = lastMaxWeight > 0;
  const relativeDate =
    lastLog && lastLog.date !== getTodayISO() ? formatRelativeDateDE(lastLog.date) : null;
  const showPR = Boolean(stats?.lastLogIsPR);

  const startSource = getExerciseImageSource(exercise.imageStart);
  const peakSource = getExerciseImageSource(exercise.imagePeak);
  const hasDistinctPeak = Boolean(
    peakSource && exercise.imagePeak && exercise.imagePeak !== exercise.imageStart
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.kickerRow}>
              <View style={[styles.kickerBadge, { backgroundColor: colors.accent }]}>
                <Ionicons name="sparkles" size={13} color={colors.accentText} />
                <Text style={[styles.kickerText, { color: colors.accentText }]}>DEINE ÜBUNG</Text>
              </View>
              <Pressable onPress={onClose} hitSlop={10}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <Text style={[styles.title, { color: colors.text }]}>{exercise.name}</Text>

            <View style={styles.tagRow}>
              <View
                style={[
                  styles.tag,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              >
                <Ionicons name="construct-outline" size={12} color={colors.accent} />
                <Text style={[styles.tagText, { color: colors.accent }]}>
                  {EQUIPMENT_LABELS[exercise.equipment]}
                </Text>
              </View>
              {exercise.muscleGroups.map((m) => (
                <View
                  key={m}
                  style={[
                    styles.tag,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.tagText, { color: colors.textSecondary }]}>
                    {MUSCLE_LABELS[m]}
                  </Text>
                </View>
              ))}
            </View>

            {startSource && (
              <View style={styles.previewRow}>
                <View style={[styles.previewBox, { borderColor: colors.border }]}>
                  <Image
                    source={startSource}
                    style={styles.previewImg}
                    resizeMode="contain"
                  />
                  {hasDistinctPeak && (
                    <View style={styles.previewPill}>
                      <Text style={styles.previewPillText}>Start</Text>
                    </View>
                  )}
                </View>
                {hasDistinctPeak && peakSource && (
                  <View style={[styles.previewBox, { borderColor: colors.border }]}>
                    <Image
                      source={peakSource}
                      style={styles.previewImg}
                      resizeMode="contain"
                    />
                    <View style={styles.previewPill}>
                      <Text style={styles.previewPillText}>Ende</Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Memory HUD Card */}
            <View
              style={[
                styles.memoryBox,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.accentBorder },
              ]}
            >
              <View style={[styles.memoryAccentBar, { backgroundColor: colors.accent }]} />

              <View style={styles.memoryContent}>
                <View style={styles.memoryHeader}>
                  <View style={styles.memoryHeaderLeft}>
                    <Ionicons name="time-outline" size={14} color={colors.accent} />
                    <Text style={[styles.memoryTitle, { color: colors.accent }]}>
                      Dein Gedächtnis
                    </Text>
                  </View>
                  {relativeDate && (
                    <View
                      style={[
                        styles.relativePill,
                        { backgroundColor: colors.surfaceHigh, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.relativePillText, { color: colors.textSecondary }]}>
                        {relativeDate}
                      </Text>
                    </View>
                  )}
                </View>

                {lastLog ? (
                  <View style={styles.memoryMetricsRow}>
                    <View style={styles.memoryHeroCol}>
                      <Text style={[styles.memoryMetricLabel, { color: colors.textMuted }]}>
                        {isWeightedLast ? 'MAX. GEWICHT' : 'MAX. WDH.'}
                      </Text>
                      <View style={styles.memoryHeroValueRow}>
                        <Text style={[styles.memoryHeroValue, { color: colors.text }]}>
                          {isWeightedLast ? formatWeight(lastMaxWeight) : `${lastMaxReps} Wdh.`}
                        </Text>
                        {showPR && (
                          <View
                            style={[
                              styles.prBadge,
                              {
                                backgroundColor: colors.orangeDim,
                                borderColor: colors.orange,
                              },
                            ]}
                          >
                            <Text style={[styles.prBadgeText, { color: colors.orange }]}>PR</Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <View
                      style={[styles.memoryDivider, { backgroundColor: colors.border }]}
                    />

                    <View style={styles.memoryMetaCol}>
                      <Text style={[styles.memoryMetricLabel, { color: colors.textMuted }]}>
                        LETZTE EINHEIT
                      </Text>
                      <Text style={[styles.memoryMetaPrimary, { color: colors.text }]}>
                        {setCount} {setCount === 1 ? 'Satz' : 'Sätze'}
                      </Text>
                      <Text style={[styles.memoryMetaDate, { color: colors.textSecondary }]}>
                        {formatDateDE(lastLog.date)}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.firstTimeWrap}>
                    <Text style={[styles.firstTimeTitle, { color: colors.text }]}>Premiere!</Text>
                    <Text style={[styles.firstTimeText, { color: colors.textSecondary }]}>
                      Du hast diese Übung noch nicht geloggt. Trag heute deine Sätze ein – ab dann
                      merkt sich Gym Randomizer deine Werte automatisch.
                    </Text>
                  </View>
                )}
              </View>
            </View>

          {/* Primary Action */}
          <Pressable
            onPress={() => onLogNow(exercise)}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: colors.accent },
              pressed && { opacity: 0.9 },
            ]}
          >
            <Ionicons name="add-circle-outline" size={20} color={colors.accentText} />
            <Text style={[styles.primaryBtnText, { color: colors.accentText }]}>
              Übung machen & eintragen
            </Text>
          </Pressable>

          {/* Secondary Actions */}
          <View style={styles.secondaryRow}>
            <Pressable
              onPress={onSpinAgain}
              style={({ pressed }) => [
                styles.secondaryBtn,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Ionicons name="refresh" size={16} color={colors.text} />
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Nochmal</Text>
            </Pressable>

            <Pressable
              onPress={() => onSkipToday(exercise)}
              style={({ pressed }) => [
                styles.secondaryBtn,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Ionicons name="eye-off-outline" size={16} color={colors.orange} />
              <Text style={[styles.secondaryBtnText, { color: colors.orange }]}>Belegt / Skip</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => onBlockExercise(exercise)}
            style={styles.blockLink}
            hitSlop={8}
          >
            <Ionicons name="ban-outline" size={14} color={colors.textMuted} />
            <Text style={[styles.blockLinkText, { color: colors.textMuted }]}>
              Diese Übung dauerhaft blocken
            </Text>
          </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 11, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  kickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  kickerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  kickerText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: Spacing.sm,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.md,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  tagText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  previewRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.md,
  },
  previewBox: {
    flex: 1,
    height: 118,
    backgroundColor: '#DFF4FF',
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  previewImg: {
    width: '100%',
    height: '100%',
  },
  previewPill: {
    position: 'absolute',
    bottom: 5,
    left: 5,
    backgroundColor: 'rgba(11, 15, 25, 0.72)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  previewPillText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  memoryBox: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  memoryAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3.5,
  },
  memoryContent: {
    paddingLeft: Spacing.md + 4,
    paddingRight: Spacing.md,
    paddingVertical: 13,
  },
  memoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 11,
  },
  memoryHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memoryTitle: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  relativePill: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: Radius.pill,
  },
  relativePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  memoryMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  memoryHeroCol: {
    flex: 1.25,
  },
  memoryMetricLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 3,
  },
  memoryHeroValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  memoryHeroValue: {
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  prBadge: {
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  prBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  memoryDivider: {
    width: 1,
    height: 36,
    marginHorizontal: 14,
  },
  memoryMetaCol: {
    flex: 0.85,
  },
  memoryMetaPrimary: {
    fontSize: 15,
    fontWeight: '800',
  },
  memoryMetaDate: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  firstTimeWrap: {
    paddingVertical: 2,
  },
  firstTimeTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 3,
  },
  firstTimeText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    paddingVertical: 11,
    borderRadius: Radius.md,
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  blockLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 6,
  },
  blockLinkText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
