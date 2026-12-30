import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Exercise, ExerciseStats, WorkoutLog } from '../types';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../data/defaultExercises';
import { Colors, Radius, Spacing } from '../theme';
import { formatDateDE, formatRelativeDateDE, formatWeight, summarizeSets } from '../utils/format';

interface ExerciseDetailModalProps {
  visible: boolean;
  exercise: Exercise | null;
  stats: ExerciseStats | null;
  logs: WorkoutLog[];
  onClose: () => void;
  onAddLog: (exercise: Exercise) => void;
  onDeleteLog: (logId: string) => void;
}

export function ExerciseDetailModal({
  visible,
  exercise,
  stats,
  logs,
  onClose,
  onAddLog,
  onDeleteLog,
}: ExerciseDetailModalProps) {
  if (!exercise) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{exercise.name}</Text>
              <Text style={styles.subtitle}>
                {EQUIPMENT_LABELS[exercise.equipment]} ·{' '}
                {exercise.muscleGroups.map((m) => MUSCLE_LABELS[m]).join(', ')}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </Pressable>
          </View>

          {/* Stat Pills */}
          <View style={styles.statGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Einheiten</Text>
              <Text style={styles.statValue}>{stats?.totalSessions ?? 0}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Max. Gewicht</Text>
              <Text style={[styles.statValue, { color: Colors.gold }]}>
                {stats && stats.bestWeight > 0 ? formatWeight(stats.bestWeight) : '—'}
              </Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Zuletzt</Text>
              <Text style={[styles.statValue, { fontSize: 13.5 }]}>
                {stats?.lastLog ? formatRelativeDateDE(stats.lastLog.date) : 'Noch nie'}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => onAddLog(exercise)}
            style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }]}
          >
            <Ionicons name="add-circle-outline" size={20} color={Colors.accentText} />
            <Text style={styles.primaryBtnText}>Neuen Eintrag loggen</Text>
          </Pressable>

          <Text style={styles.sectionTitle}>Verlauf</Text>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            {logs.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="document-text-outline" size={28} color={Colors.textMuted} />
                <Text style={styles.emptyText}>
                  Noch keine Einträge für diese Übung gespeichert.
                </Text>
              </View>
            ) : (
              logs.map((log) => (
                <View key={log.id} style={styles.logCard}>
                  <View style={styles.logTop}>
                    <View>
                      <Text style={styles.logDate}>{formatDateDE(log.date)}</Text>
                      <Text style={styles.logRelative}>{formatRelativeDateDE(log.date)}</Text>
                    </View>
                    <Pressable onPress={() => onDeleteLog(log.id)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={18} color={Colors.textMuted} />
                    </Pressable>
                  </View>
                  <Text style={styles.logSummary}>{summarizeSets(log.sets)}</Text>
                  <View style={styles.setWrap}>
                    {log.sets.map((s, idx) => (
                      <View key={s.id} style={styles.setBadge}>
                        <Text style={styles.setBadgeText}>
                          S{idx + 1}: {s.weight > 0 ? formatWeight(s.weight) : 'KG'} × {s.reps}
                        </Text>
                      </View>
                    ))}
                  </View>
                  {log.note ? <Text style={styles.logNote}>„{log.note}“</Text> : null}
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 11, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 32 : Spacing.lg,
    maxHeight: '86%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderLight,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  title: {
    color: Colors.text,
    fontSize: 21,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  statGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 3,
  },
  statValue: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    paddingVertical: 13,
    borderRadius: Radius.md,
    marginBottom: Spacing.lg,
  },
  primaryBtnText: {
    color: Colors.accentText,
    fontSize: 14.5,
    fontWeight: '800',
  },
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
  },
  scroll: {
    maxHeight: 340,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 30,
    gap: 8,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  logCard: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  logTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  logDate: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  logRelative: {
    color: Colors.textMuted,
    fontSize: 11.5,
  },
  logSummary: {
    color: Colors.accent,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 8,
  },
  setWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  setBadge: {
    backgroundColor: Colors.surfaceHigh,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  setBadgeText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  logNote: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontStyle: 'italic',
    marginTop: 8,
  },
});
