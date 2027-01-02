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
import { useTheme } from '../context/AppContext';
import { Radius, Spacing } from '../theme';
import { formatDateDE, formatWeight, summarizeSets } from '../utils/format';

interface ExerciseDetailModalProps {
  visible: boolean;
  exercise: Exercise | null;
  stats: ExerciseStats | null;
  logs: WorkoutLog[];
  onClose: () => void;
  onAddLog: (exercise: Exercise) => void;
  onEditLog?: (exercise: Exercise, log: WorkoutLog) => void;
  onRequestDeleteLog: (log: WorkoutLog) => void;
}

export function ExerciseDetailModal({
  visible,
  exercise,
  stats,
  logs,
  onClose,
  onAddLog,
  onEditLog,
  onRequestDeleteLog,
}: ExerciseDetailModalProps) {
  const colors = useTheme();
  if (!exercise) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.borderLight }]} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text }]}>{exercise.name}</Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {EQUIPMENT_LABELS[exercise.equipment]} ·{' '}
                {exercise.muscleGroups.map((m) => MUSCLE_LABELS[m]).join(', ')}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.statGrid}>
            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Einheiten</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {stats?.totalSessions ?? 0}
              </Text>
            </View>
            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Max. Gewicht</Text>
              <Text style={[styles.statValue, { color: colors.gold }]}>
                {stats && stats.bestWeight > 0 ? formatWeight(stats.bestWeight) : '—'}
              </Text>
            </View>
            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Zuletzt</Text>
              <Text
                style={[
                  styles.statValue,
                  { fontSize: 13, color: colors.text, fontVariant: ['tabular-nums'] },
                ]}
              >
                {stats?.lastLog ? formatDateDE(stats.lastLog.date) : 'Noch nie'}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => onAddLog(exercise)}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: colors.accent },
              pressed && { opacity: 0.9 },
            ]}
          >
            <Ionicons name="add-circle-outline" size={20} color={colors.accentText} />
            <Text style={[styles.primaryBtnText, { color: colors.accentText }]}>
              Neuen Eintrag loggen
            </Text>
          </Pressable>

          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Verlauf</Text>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            {logs.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="document-text-outline" size={28} color={colors.textMuted} />
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  Noch keine Einträge für diese Übung gespeichert.
                </Text>
              </View>
            ) : (
              logs.map((log) => (
                <View
                  key={log.id}
                  style={[
                    styles.logCard,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.logTop}>
                    <Text style={[styles.logDate, { color: colors.text }]}>
                      {formatDateDE(log.date)}
                    </Text>
                    <View style={styles.logActions}>
                      {onEditLog && (
                        <Pressable
                          onPress={() => onEditLog(exercise, log)}
                          hitSlop={8}
                          style={styles.iconBtn}
                        >
                          <Ionicons name="pencil-outline" size={17} color={colors.accent} />
                        </Pressable>
                      )}
                      <Pressable
                        onPress={() => onRequestDeleteLog(log)}
                        hitSlop={8}
                        style={styles.iconBtn}
                      >
                        <Ionicons name="trash-outline" size={17} color={colors.textMuted} />
                      </Pressable>
                    </View>
                  </View>
                  <Text style={[styles.logSummary, { color: colors.accent }]}>
                    {summarizeSets(log.sets)}
                  </Text>
                  <View style={styles.setWrap}>
                    {log.sets.map((s, idx) => (
                      <View
                        key={s.id}
                        style={[styles.setBadge, { backgroundColor: colors.surfaceHigh }]}
                      >
                        <Text style={[styles.setBadgeText, { color: colors.textSecondary }]}>
                          S{idx + 1}: {s.weight > 0 ? formatWeight(s.weight) : 'BW'} × {s.reps}
                        </Text>
                      </View>
                    ))}
                  </View>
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
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 32 : Spacing.lg,
    maxHeight: '86%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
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
    fontSize: 21,
    fontWeight: '800',
  },
  subtitle: {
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
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 3,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: Radius.md,
    marginBottom: Spacing.lg,
  },
  primaryBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
  },
  scroll: {
    flexShrink: 1,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 30,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
  logCard: {
    borderWidth: 1,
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
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  logActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn: {
    padding: 4,
  },
  logSummary: {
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
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  setBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
