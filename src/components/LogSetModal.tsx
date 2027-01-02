import React, { useEffect, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { Exercise, WorkoutLog } from '../types';
import { useTheme } from '../context/AppContext';
import { Radius, Spacing } from '../theme';
import {
  formatDateDE,
  getTodayISO,
  parseDateDEOrISO,
  summarizeSets,
} from '../utils/format';

interface DraftSet {
  weight: string;
  reps: string;
}

interface LogSetModalProps {
  visible: boolean;
  exercise: Exercise | null;
  lastLog: WorkoutLog | null;
  editingLog?: WorkoutLog | null;
  onClose: () => void;
  onSave: (input: {
    exerciseId: string;
    date: string;
    sets: { weight: number; reps: number }[];
  }) => void;
}

export function LogSetModal({
  visible,
  exercise,
  lastLog,
  editingLog = null,
  onClose,
  onSave,
}: LogSetModalProps) {
  const colors = useTheme();
  const [dateText, setDateText] = useState(formatDateDE(getTodayISO()));
  const [dateError, setDateError] = useState<string | null>(null);
  const [sets, setSets] = useState<DraftSet[]>([
    { weight: '', reps: '10' },
    { weight: '', reps: '10' },
    { weight: '', reps: '10' },
  ]);

  useEffect(() => {
    if (!visible || !exercise) return;
    setDateError(null);

    if (editingLog) {
      setDateText(formatDateDE(editingLog.date));
      setSets(
        editingLog.sets.map((s) => ({
          weight: s.weight > 0 ? String(s.weight) : '0',
          reps: String(s.reps),
        }))
      );
      return;
    }

    setDateText(formatDateDE(getTodayISO()));
    if (lastLog && lastLog.sets.length > 0) {
      setSets(
        lastLog.sets.map((s) => ({
          weight: s.weight > 0 ? String(s.weight) : '0',
          reps: String(s.reps),
        }))
      );
    } else if (exercise.equipment === 'bodyweight') {
      setSets([
        { weight: '0', reps: '12' },
        { weight: '0', reps: '12' },
        { weight: '0', reps: '12' },
      ]);
    } else {
      setSets([
        { weight: '40', reps: '10' },
        { weight: '40', reps: '10' },
        { weight: '40', reps: '10' },
      ]);
    }
  }, [visible, exercise, lastLog, editingLog]);

  if (!exercise) return null;

  const updateSet = (idx: number, field: keyof DraftSet, value: string) => {
    const cleaned = value.replace(',', '.').replace(/[^0-9.]/g, '');
    setSets((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: cleaned } : s)));
  };

  const adjustSet = (idx: number, field: keyof DraftSet, delta: number) => {
    setSets((prev) =>
      prev.map((s, i) => {
        if (i !== idx) return s;
        const curr = parseFloat(s[field]) || 0;
        const next = Math.max(field === 'reps' ? 1 : 0, Math.round((curr + delta) * 10) / 10);
        return { ...s, [field]: String(next) };
      })
    );
  };

  const addSet = () => {
    const last = sets[sets.length - 1] ?? { weight: '0', reps: '10' };
    setSets((prev) => [...prev, { ...last }]);
  };

  const removeSet = (idx: number) => {
    if (sets.length <= 1) return;
    setSets((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = () => {
    const parsedISO = parseDateDEOrISO(dateText);
    if (!parsedISO) {
      setDateError('Bitte gültiges Datum im Format TT.MM.JJJJ eingeben.');
      return;
    }

    const parsedSets = sets.map((s) => ({
      weight: Math.max(0, parseFloat(s.weight) || 0),
      reps: Math.max(1, Math.round(parseFloat(s.reps) || 1)),
    }));
    onSave({
      exerciseId: exercise.id,
      date: parsedISO,
      sets: parsedSets,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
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
              <Text style={[styles.eyebrow, { color: colors.accent }]}>
                {editingLog ? 'EINTRAG BEARBEITEN' : 'EINTRAGUNG'}
              </Text>
              <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
                {exercise.name}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          {!editingLog && lastLog ? (
            <View
              style={[
                styles.hintBanner,
                { backgroundColor: colors.accentDim, borderColor: colors.accentBorder },
              ]}
            >
              <Ionicons name="time-outline" size={14} color={colors.accent} />
              <Text style={[styles.hintText, { color: colors.text }]}>
                Zuletzt ({formatDateDE(lastLog.date)}): {summarizeSets(lastLog.sets)}
              </Text>
            </View>
          ) : null}

          <ScrollView
            style={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.fieldRow}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Datum (TT.MM.JJJJ)
              </Text>
              <TextInput
                value={dateText}
                onChangeText={(v) => {
                  setDateText(v);
                  if (dateError) setDateError(null);
                }}
                style={[
                  styles.dateInput,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: dateError ? colors.danger : colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="01.01.2027"
                placeholderTextColor={colors.textMuted}
              />
            </View>
            {dateError ? (
              <Text style={[styles.errorText, { color: colors.danger }]}>{dateError}</Text>
            ) : null}

            <View style={styles.setsHeader}>
              <Text style={[styles.colLabel, { width: 32, color: colors.textMuted }]}>#</Text>
              <Text
                style={[
                  styles.colLabel,
                  { flex: 1, textAlign: 'center', color: colors.textMuted },
                ]}
              >
                Gewicht (kg)
              </Text>
              <Text
                style={[
                  styles.colLabel,
                  { flex: 1, textAlign: 'center', color: colors.textMuted },
                ]}
              >
                Wdh.
              </Text>
              <View style={{ width: 36 }} />
            </View>

            {sets.map((s, idx) => (
              <View key={idx} style={styles.setRow}>
                <View style={[styles.setNumBadge, { backgroundColor: colors.surfaceElevated }]}>
                  <Text style={[styles.setNumText, { color: colors.textSecondary }]}>
                    {idx + 1}
                  </Text>
                </View>

                <View
                  style={[
                    styles.stepper,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                >
                  <Pressable
                    onPress={() => adjustSet(idx, 'weight', -2.5)}
                    style={[styles.stepBtn, { backgroundColor: colors.surfaceHigh }]}
                    hitSlop={4}
                  >
                    <Ionicons name="remove" size={16} color={colors.text} />
                  </Pressable>
                  <TextInput
                    value={s.weight}
                    onChangeText={(v) => updateSet(idx, 'weight', v)}
                    keyboardType="decimal-pad"
                    style={[styles.stepInput, { color: colors.text }]}
                    selectTextOnFocus
                  />
                  <Pressable
                    onPress={() => adjustSet(idx, 'weight', 2.5)}
                    style={[styles.stepBtn, { backgroundColor: colors.surfaceHigh }]}
                    hitSlop={4}
                  >
                    <Ionicons name="add" size={16} color={colors.text} />
                  </Pressable>
                </View>

                <View
                  style={[
                    styles.stepper,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                >
                  <Pressable
                    onPress={() => adjustSet(idx, 'reps', -1)}
                    style={[styles.stepBtn, { backgroundColor: colors.surfaceHigh }]}
                    hitSlop={4}
                  >
                    <Ionicons name="remove" size={16} color={colors.text} />
                  </Pressable>
                  <TextInput
                    value={s.reps}
                    onChangeText={(v) => updateSet(idx, 'reps', v)}
                    keyboardType="number-pad"
                    style={[styles.stepInput, { color: colors.text }]}
                    selectTextOnFocus
                  />
                  <Pressable
                    onPress={() => adjustSet(idx, 'reps', 1)}
                    style={[styles.stepBtn, { backgroundColor: colors.surfaceHigh }]}
                    hitSlop={4}
                  >
                    <Ionicons name="add" size={16} color={colors.text} />
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => removeSet(idx)}
                  hitSlop={6}
                  style={[
                    styles.removeSetBtn,
                    { opacity: sets.length > 1 ? 1 : 0.25 },
                  ]}
                  disabled={sets.length <= 1}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </Pressable>
              </View>
            ))}

            <Pressable
              onPress={addSet}
              style={[styles.addSetBtn, { borderColor: colors.accentBorder }]}
            >
              <Ionicons name="add" size={18} color={colors.accent} />
              <Text style={[styles.addSetText, { color: colors.accent }]}>
                Weiteren Satz hinzufügen
              </Text>
            </Pressable>
          </ScrollView>

          <Pressable
            onPress={handleSave}
            style={({ pressed }) => [
              styles.saveBtn,
              { backgroundColor: colors.accent },
              pressed && { opacity: 0.9 },
            ]}
          >
            <Ionicons name="checkmark-circle" size={20} color={colors.accentText} />
            <Text style={[styles.saveBtnText, { color: colors.accentText }]}>
              {editingLog ? 'Änderungen speichern' : 'Speichern'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
    paddingHorizontal: Spacing.md,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 32 : Spacing.lg,
    maxHeight: '88%',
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
    marginBottom: Spacing.sm,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  hintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: Spacing.md,
  },
  hintText: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  scroll: {
    marginBottom: Spacing.md,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  dateInput: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '700',
    minWidth: 128,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: Spacing.sm,
    textAlign: 'right',
  },
  setsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 6,
    gap: 6,
  },
  colLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 9,
  },
  setNumBadge: {
    width: 32,
    height: 44,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setNumText: {
    fontSize: 13,
    fontWeight: '800',
  },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.sm,
    height: 44,
    overflow: 'hidden',
  },
  stepBtn: {
    width: 36,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepInput: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 0,
    minWidth: 34,
  },
  removeSetBtn: {
    width: 36,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.sm,
    paddingVertical: 12,
    marginTop: 4,
  },
  addSetText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radius.md,
  },
  saveBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
  },
});
