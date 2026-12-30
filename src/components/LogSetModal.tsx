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
import { Colors, Radius, Spacing } from '../theme';
import { formatDateDE, getTodayISO, summarizeSets } from '../utils/format';

interface DraftSet {
  weight: string;
  reps: string;
}

interface LogSetModalProps {
  visible: boolean;
  exercise: Exercise | null;
  lastLog: WorkoutLog | null;
  onClose: () => void;
  onSave: (input: {
    exerciseId: string;
    date: string;
    sets: { weight: number; reps: number }[];
    note?: string;
  }) => void;
}

export function LogSetModal({
  visible,
  exercise,
  lastLog,
  onClose,
  onSave,
}: LogSetModalProps) {
  const [date, setDate] = useState(getTodayISO());
  const [sets, setSets] = useState<DraftSet[]>([
    { weight: '', reps: '10' },
    { weight: '', reps: '10' },
    { weight: '', reps: '10' },
  ]);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!visible || !exercise) return;
    setDate(getTodayISO());
    setNote('');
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
  }, [visible, exercise, lastLog]);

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
    const parsedSets = sets.map((s) => ({
      weight: Math.max(0, parseFloat(s.weight) || 0),
      reps: Math.max(1, Math.round(parseFloat(s.reps) || 1)),
    }));
    onSave({
      exerciseId: exercise.id,
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayISO(),
      sets: parsedSets,
      note: note.trim() || undefined,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>EINTRAGUNG</Text>
              <Text style={styles.title} numberOfLines={2}>
                {exercise.name}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </Pressable>
          </View>

          {lastLog ? (
            <View style={styles.hintBanner}>
              <Ionicons name="time-outline" size={14} color={Colors.accent} />
              <Text style={styles.hintText}>
                Zuletzt ({formatDateDE(lastLog.date)}): {summarizeSets(lastLog.sets)}
              </Text>
            </View>
          ) : null}

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            {/* Date row */}
            <View style={styles.fieldRow}>
              <Text style={styles.label}>Datum (JJJJ-MM-TT)</Text>
              <TextInput
                value={date}
                onChangeText={setDate}
                style={styles.dateInput}
                placeholder="2026-12-30"
                placeholderTextColor={Colors.textMuted}
              />
            </View>

            {/* Sets Header */}
            <View style={styles.setsHeader}>
              <Text style={[styles.colLabel, { width: 42 }]}>Satz</Text>
              <Text style={[styles.colLabel, { flex: 1, textAlign: 'center' }]}>Gewicht (kg)</Text>
              <Text style={[styles.colLabel, { flex: 1, textAlign: 'center' }]}>Wdh.</Text>
              <View style={{ width: 28 }} />
            </View>

            {sets.map((s, idx) => (
              <View key={idx} style={styles.setRow}>
                <View style={styles.setNumBadge}>
                  <Text style={styles.setNumText}>{idx + 1}</Text>
                </View>

                {/* Weight stepper */}
                <View style={styles.stepper}>
                  <Pressable
                    onPress={() => adjustSet(idx, 'weight', -2.5)}
                    style={styles.stepBtn}
                  >
                    <Ionicons name="remove" size={15} color={Colors.text} />
                  </Pressable>
                  <TextInput
                    value={s.weight}
                    onChangeText={(v) => updateSet(idx, 'weight', v)}
                    keyboardType="decimal-pad"
                    style={styles.stepInput}
                    selectTextOnFocus
                  />
                  <Pressable
                    onPress={() => adjustSet(idx, 'weight', 2.5)}
                    style={styles.stepBtn}
                  >
                    <Ionicons name="add" size={15} color={Colors.text} />
                  </Pressable>
                </View>

                {/* Reps stepper */}
                <View style={styles.stepper}>
                  <Pressable
                    onPress={() => adjustSet(idx, 'reps', -1)}
                    style={styles.stepBtn}
                  >
                    <Ionicons name="remove" size={15} color={Colors.text} />
                  </Pressable>
                  <TextInput
                    value={s.reps}
                    onChangeText={(v) => updateSet(idx, 'reps', v)}
                    keyboardType="number-pad"
                    style={styles.stepInput}
                    selectTextOnFocus
                  />
                  <Pressable
                    onPress={() => adjustSet(idx, 'reps', 1)}
                    style={styles.stepBtn}
                  >
                    <Ionicons name="add" size={15} color={Colors.text} />
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => removeSet(idx)}
                  hitSlop={6}
                  style={{ width: 28, alignItems: 'center', opacity: sets.length > 1 ? 1 : 0.25 }}
                  disabled={sets.length <= 1}
                >
                  <Ionicons name="trash-outline" size={17} color={Colors.danger} />
                </Pressable>
              </View>
            ))}

            <Pressable onPress={addSet} style={styles.addSetBtn}>
              <Ionicons name="add" size={18} color={Colors.accent} />
              <Text style={styles.addSetText}>Weiteren Satz hinzufügen</Text>
            </Pressable>

            <Text style={[styles.label, { marginTop: Spacing.md }]}>Notiz (optional)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="z. B. Gefühl, Griffweite, nächstes Ziel..."
              placeholderTextColor={Colors.textMuted}
              style={styles.noteInput}
              multiline
            />
          </ScrollView>

          <Pressable
            onPress={handleSave}
            style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.9 }]}
          >
            <Ionicons name="checkmark-circle" size={20} color={Colors.accentText} />
            <Text style={styles.saveBtnText}>Speichern</Text>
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
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 32 : Spacing.lg,
    maxHeight: '88%',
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
    marginBottom: Spacing.sm,
  },
  eyebrow: {
    color: Colors.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  title: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  hintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accentDim,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: Spacing.md,
  },
  hintText: {
    color: Colors.text,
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
    marginBottom: Spacing.md,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  dateInput: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 7,
    color: Colors.text,
    fontSize: 13.5,
    fontWeight: '600',
    minWidth: 124,
    textAlign: 'center',
  },
  setsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 6,
  },
  colLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  setNumBadge: {
    width: 34,
    height: 38,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setNumText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '800',
  },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    height: 40,
    overflow: 'hidden',
  },
  stepBtn: {
    width: 28,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceHigh,
  },
  stepInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 0,
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.accentBorder,
    borderRadius: Radius.sm,
    paddingVertical: 10,
    marginTop: 4,
  },
  addSetText: {
    color: Colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  noteInput: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    color: Colors.text,
    fontSize: 13.5,
    padding: 10,
    marginTop: 6,
    minHeight: 58,
    textAlignVertical: 'top',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: Radius.md,
  },
  saveBtnText: {
    color: Colors.accentText,
    fontSize: 15.5,
    fontWeight: '800',
  },
});
