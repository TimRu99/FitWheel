import React, { useState } from 'react';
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
import { EquipmentType, MuscleGroup, SplitDay } from '../types';
import {
  ALL_EQUIPMENT,
  ALL_MUSCLES,
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  SPLIT_META,
} from '../data/defaultExercises';
import { useTheme } from '../context/AppContext';
import { Radius, Spacing } from '../theme';

type SelectableSplit = Exclude<SplitDay, 'custom'>;

interface AddExerciseModalProps {
  visible: boolean;
  onClose: () => void;
  onAdd: (input: {
    name: string;
    equipment: EquipmentType;
    muscleGroups: MuscleGroup[];
    splitTags: SelectableSplit[];
  }) => void;
}

export function AddExerciseModal({ visible, onClose, onAdd }: AddExerciseModalProps) {
  const colors = useTheme();
  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState<EquipmentType>('machine');
  const [muscles, setMuscles] = useState<MuscleGroup[]>(['chest']);
  const [splits, setSplits] = useState<SelectableSplit[]>(['push']);

  const toggleMuscle = (m: MuscleGroup) => {
    setMuscles((prev) =>
      prev.includes(m) ? (prev.length > 1 ? prev.filter((x) => x !== m) : prev) : [...prev, m]
    );
  };

  const toggleSplit = (s: SelectableSplit) => {
    setSplits((prev) =>
      prev.includes(s) ? (prev.length > 1 ? prev.filter((x) => x !== s) : prev) : [...prev, s]
    );
  };

  const handleSave = () => {
    if (!name.trim()) return;
    onAdd({ name: name.trim(), equipment, muscleGroups: muscles, splitTags: splits });
    setName('');
    setEquipment('machine');
    setMuscles(['chest']);
    setSplits(['push']);
    onClose();
  };

  const splitOptions = SPLIT_META.filter((s) => s.id !== 'custom') as {
    id: SelectableSplit;
    label: string;
  }[];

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
            <Text style={[styles.title, { color: colors.text }]}>Eigene Übung hinzufügen</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={[styles.label, { color: colors.textSecondary }]}>Name der Übung</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="z. B. Chest Press (Hammer Strength)"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Equipment</Text>
            <View style={styles.chipWrap}>
              {ALL_EQUIPMENT.map((eq) => {
                const active = equipment === eq;
                return (
                  <Pressable
                    key={eq}
                    onPress={() => setEquipment(eq)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.accentDim : colors.surfaceElevated,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.accent : colors.textSecondary },
                      ]}
                    >
                      {EQUIPMENT_LABELS[eq]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Muskelgruppen</Text>
            <View style={styles.chipWrap}>
              {ALL_MUSCLES.map((m) => {
                const active = muscles.includes(m);
                return (
                  <Pressable
                    key={m}
                    onPress={() => toggleMuscle(m)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.accentDim : colors.surfaceElevated,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.accent : colors.textSecondary },
                      ]}
                    >
                      {MUSCLE_LABELS[m]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Trainingstage</Text>
            <View style={styles.chipWrap}>
              {splitOptions.map((s) => {
                const active = splits.includes(s.id);
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => toggleSplit(s.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.accentDim : colors.surfaceElevated,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.accent : colors.textSecondary },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Pressable
            onPress={handleSave}
            disabled={!name.trim()}
            style={[
              styles.saveBtn,
              { backgroundColor: colors.accent },
              !name.trim() && { opacity: 0.4 },
            ]}
          >
            <Ionicons name="add-circle" size={20} color={colors.accentText} />
            <Text style={[styles.saveBtnText, { color: colors.accentText }]}>Übung speichern</Text>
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
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 32 : Spacing.lg,
    maxHeight: '85%',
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
  },
  scroll: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 8,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  chipText: {
    fontSize: 12.5,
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
    fontSize: 15,
    fontWeight: '800',
  },
});
