import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Exercise, ExerciseStats } from '../types';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../data/defaultExercises';
import { Colors, Radius, Spacing } from '../theme';
import {
  formatDateDE,
  formatRelativeDateDE,
  formatWeight,
  summarizeSets,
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
  if (!exercise) return null;

  const lastLog = stats?.lastLog ?? null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.card}>
          <View style={styles.kickerRow}>
            <View style={styles.kickerBadge}>
              <Ionicons name="sparkles" size={13} color={Colors.accentText} />
              <Text style={styles.kickerText}>DEINE ÜBUNG</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.title}>{exercise.name}</Text>

          <View style={styles.tagRow}>
            <View style={styles.tag}>
              <Ionicons name="construct-outline" size={12} color={Colors.cyan} />
              <Text style={[styles.tagText, { color: Colors.cyan }]}>
                {EQUIPMENT_LABELS[exercise.equipment]}
              </Text>
            </View>
            {exercise.muscleGroups.map((m) => (
              <View key={m} style={styles.tag}>
                <Text style={styles.tagText}>{MUSCLE_LABELS[m]}</Text>
              </View>
            ))}
          </View>

          {/* Memory Box */}
          <View style={styles.memoryBox}>
            <View style={styles.memoryHeader}>
              <Ionicons name="time-outline" size={16} color={Colors.accent} />
              <Text style={styles.memoryTitle}>Dein Gedächtnis</Text>
            </View>

            {lastLog ? (
              <>
                <Text style={styles.memoryDate}>
                  Zuletzt am <Text style={styles.memoryHighlight}>{formatDateDE(lastLog.date)}</Text>{' '}
                  ({formatRelativeDateDE(lastLog.date)})
                </Text>
                <Text style={styles.memorySummary}>{summarizeSets(lastLog.sets)}</Text>

                <View style={styles.setChips}>
                  {lastLog.sets.map((s, i) => (
                    <View key={s.id} style={styles.setChip}>
                      <Text style={styles.setChipText}>
                        S{i + 1}: {s.weight > 0 ? formatWeight(s.weight) : 'KG'} × {s.reps}
                      </Text>
                    </View>
                  ))}
                </View>

                {lastLog.note ? (
                  <Text style={styles.memoryNote}>„{lastLog.note}“</Text>
                ) : null}

                {stats && stats.bestWeight > 0 ? (
                  <View style={styles.prRow}>
                    <Ionicons name="trophy-outline" size={14} color={Colors.gold} />
                    <Text style={styles.prText}>
                      Bestleistung: {formatWeight(stats.bestWeight)} · {stats.totalSessions}{' '}
                      {stats.totalSessions === 1 ? 'Einheit' : 'Einheiten'}
                    </Text>
                  </View>
                ) : null}
              </>
            ) : (
              <View style={styles.firstTimeWrap}>
                <Text style={styles.firstTimeTitle}>Premiere! 🎉</Text>
                <Text style={styles.firstTimeText}>
                  Du hast diese Übung noch nicht geloggt. Trag heute deine Sätze ein – ab dann
                  merkt sich FitWheel deine Werte automatisch.
                </Text>
              </View>
            )}
          </View>

          {/* Primary Action */}
          <Pressable
            onPress={() => onLogNow(exercise)}
            style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }]}
          >
            <Ionicons name="add-circle-outline" size={20} color={Colors.accentText} />
            <Text style={styles.primaryBtnText}>Übung machen & eintragen</Text>
          </Pressable>

          {/* Secondary Actions */}
          <View style={styles.secondaryRow}>
            <Pressable
              onPress={onSpinAgain}
              style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name="refresh" size={16} color={Colors.text} />
              <Text style={styles.secondaryBtnText}>Nochmal</Text>
            </Pressable>

            <Pressable
              onPress={() => onSkipToday(exercise)}
              style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name="eye-off-outline" size={16} color={Colors.orange} />
              <Text style={[styles.secondaryBtnText, { color: Colors.orange }]}>Belegt / Skip</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => onBlockExercise(exercise)}
            style={styles.blockLink}
            hitSlop={8}
          >
            <Ionicons name="ban-outline" size={14} color={Colors.textMuted} />
            <Text style={styles.blockLinkText}>Diese Übung dauerhaft blocken</Text>
          </Pressable>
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
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: Spacing.xl,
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
    backgroundColor: Colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  kickerText: {
    color: Colors.accentText,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  title: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: Spacing.sm,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.lg,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  tagText: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  memoryBox: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  memoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  memoryTitle: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  memoryDate: {
    color: Colors.textSecondary,
    fontSize: 13.5,
    marginBottom: 4,
  },
  memoryHighlight: {
    color: Colors.text,
    fontWeight: '700',
  },
  memorySummary: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 10,
  },
  setChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  setChip: {
    backgroundColor: Colors.surfaceHigh,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  setChipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  memoryNote: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontStyle: 'italic',
    marginTop: 2,
    marginBottom: 6,
  },
  prRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  prText: {
    color: Colors.gold,
    fontSize: 12,
    fontWeight: '700',
  },
  firstTimeWrap: {
    paddingVertical: 4,
  },
  firstTimeTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  firstTimeText: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
  },
  primaryBtnText: {
    color: Colors.accentText,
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
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 11,
    borderRadius: Radius.md,
  },
  secondaryBtnText: {
    color: Colors.text,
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
    color: Colors.textMuted,
    fontSize: 12.5,
    fontWeight: '600',
  },
});
