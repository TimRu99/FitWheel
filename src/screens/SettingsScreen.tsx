import React, { useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useApp } from '../context/AppContext';
import { Radius, Spacing } from '../theme';
import {
  ALL_MUSCLES,
  MUSCLE_LABELS,
  SPLIT_SYSTEMS,
  formatCustomDayLabel,
} from '../data/defaultExercises';
import { MuscleGroup } from '../types';

const MUSCLE_LIMIT_OPTIONS = [
  { value: 0, label: 'Aus' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
];

export function SettingsScreen() {
  const {
    state,
    colors,
    activeGym,
    setThemeMode,
    setSplitSystem,
    toggleCustomSplitDayMuscle,
    setMaxExercisesPerMuscle,
    renameGymProfile,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  } = useApp();

  const [gymDraft, setGymDraft] = useState(activeGym?.name ?? 'Gym 1');
  const [expandedSplit, setExpandedSplit] = useState<'four_split' | 'five_split' | null>(null);
  const [activeEditorDayIndex, setActiveEditorDayIndex] = useState(0);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [backupText, setBackupText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback((curr) => (curr === msg ? null : curr)), 2500);
  };

  const handleRenameGym = () => {
    if (!activeGym || !gymDraft.trim()) return;
    renameGymProfile(activeGym.id, gymDraft.trim());
    notify(`Gym umbenannt in „${gymDraft.trim()}“`);
  };

  const handleExportCopy = async () => {
    const json = exportBackupJson();
    setBackupText(json);
    try {
      await Clipboard.setStringAsync(json);
      notify('Backup kopiert!');
    } catch {
      notify('Backup erzeugt');
    }
  };

  const handleImport = () => {
    const ok = importBackupJson(backupText);
    if (ok) {
      setShowBackupModal(false);
      notify('Backup importiert!');
    } else {
      notify('Ungültiges JSON');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.headerSurface,
          { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Appearance: Dark Mode Toggle */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.toggleRow}>
            <View style={styles.toggleLeft}>
              <View style={[styles.iconCircle, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons
                  name={state.theme.mode === 'dark' ? 'moon' : 'sunny'}
                  size={18}
                  color={state.theme.mode === 'dark' ? colors.accent : colors.orange}
                />
              </View>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Dark Mode</Text>
            </View>
            <Switch
              value={state.theme.mode === 'dark'}
              onValueChange={(dark) => setThemeMode(dark ? 'dark' : 'light')}
              trackColor={{ false: colors.borderLight, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Connected Segmented Bar: Max Exercises per Muscle Group */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 10 }]}>
            Max. Übungen pro Muskelgruppe
          </Text>
          <View
            style={[
              styles.connectedBar,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            {MUSCLE_LIMIT_OPTIONS.map((opt, idx) => {
              const active = state.filters.maxExercisesPerMuscle === opt.value;
              const isLast = idx === MUSCLE_LIMIT_OPTIONS.length - 1;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => {
                    setMaxExercisesPerMuscle(opt.value);
                    notify(
                      opt.value === 0
                        ? 'Muskel-Limit deaktiviert'
                        : `Max. ${opt.value} pro Muskelgruppe`
                    );
                  }}
                  style={[
                    styles.connectedSeg,
                    {
                      backgroundColor: active ? colors.accent : 'transparent',
                      borderRightColor: colors.border,
                      borderRightWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.connectedSegText,
                      { color: active ? colors.accentText : colors.textSecondary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Split System Picker (Version 1: flat divider list + compact Day-Tabs editor) */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingHorizontal: 0,
              paddingBottom: 0,
              overflow: 'hidden',
            },
          ]}
        >
          <View style={[styles.sectionHeader, { paddingHorizontal: Spacing.md, marginBottom: 6 }]}>
            <Text style={[styles.cardKicker, { color: colors.textSecondary }]}>
              Trainingssystem
            </Text>
          </View>

          {SPLIT_SYSTEMS.map((sys, idx) => {
            const active = state.splitSystem === sys.id;
            const editableId: 'four_split' | 'five_split' | null =
              sys.id === 'four_split' || sys.id === 'five_split' ? sys.id : null;
            const isExpanded = editableId !== null && expandedSplit === editableId;
            const isLast = idx === SPLIT_SYSTEMS.length - 1;

            const days = editableId ? state.customSplits[editableId] : [];
            const safeIdx = Math.min(activeEditorDayIndex, Math.max(0, days.length - 1));
            const currentDay = days[safeIdx];

            return (
              <View key={sys.id}>
                <Pressable
                  onPress={() => {
                    setSplitSystem(sys.id);
                    if (editableId) {
                      if (expandedSplit === editableId) {
                        setExpandedSplit(null);
                      } else {
                        setActiveEditorDayIndex(0);
                        setExpandedSplit(editableId);
                      }
                    } else {
                      setExpandedSplit(null);
                      notify(`Trainingssystem: ${sys.label}`);
                    }
                  }}
                  style={[
                    styles.systemListRow,
                    {
                      backgroundColor: active ? colors.accentDim : 'transparent',
                      borderBottomColor: colors.border,
                      borderBottomWidth: isLast && !isExpanded ? 0 : StyleSheet.hairlineWidth,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.systemListText,
                      { color: active ? colors.accent : colors.text },
                    ]}
                  >
                    {sys.label}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {editableId && (
                      <Ionicons
                        name={isExpanded ? 'chevron-down' : 'chevron-forward'}
                        size={17}
                        color={active ? colors.accent : colors.textMuted}
                      />
                    )}
                    {active ? (
                      <Ionicons name="checkmark" size={20} color={colors.accent} />
                    ) : !editableId ? (
                      <View style={{ width: 20 }} />
                    ) : null}
                  </View>
                </Pressable>

                {/* Compact Version 1 Day-Tabs Editor */}
                {isExpanded && editableId && currentDay && (
                  <View
                    style={[
                      styles.dayEditorContainer,
                      {
                        backgroundColor: colors.bg,
                        borderBottomColor: colors.border,
                        borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.dayEditorCard,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.dayTabsRow}>
                        <View style={styles.dayTabsLeft}>
                          {days.map((d, dIdx) => {
                            const tabActive = dIdx === safeIdx;
                            return (
                              <Pressable
                                key={d.id}
                                onPress={() => setActiveEditorDayIndex(dIdx)}
                                style={[
                                  styles.dayTabPill,
                                  {
                                    backgroundColor: tabActive ? colors.accent : 'transparent',
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.dayTabText,
                                    {
                                      color: tabActive
                                        ? colors.accentText
                                        : colors.textSecondary,
                                    },
                                  ]}
                                >
                                  Tag {dIdx + 1}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>

                        <Text
                          style={[styles.daySummaryLabel, { color: colors.accent }]}
                          numberOfLines={1}
                        >
                          {formatCustomDayLabel(currentDay.muscles, `Tag ${safeIdx + 1}`)}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.dayEditorDivider,
                          { backgroundColor: colors.border },
                        ]}
                      />

                      <View style={styles.muscleChipWrap}>
                        {ALL_MUSCLES.map((m: MuscleGroup) => {
                          const selected = currentDay.muscles.includes(m);
                          return (
                            <Pressable
                              key={m}
                              onPress={() =>
                                toggleCustomSplitDayMuscle(editableId, currentDay.id, m)
                              }
                              style={[
                                styles.editorChip,
                                {
                                  backgroundColor: selected ? colors.accent : colors.surface,
                                  borderColor: selected ? colors.accent : colors.borderLight,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.editorChipText,
                                  {
                                    color: selected ? colors.accentText : colors.textSecondary,
                                  },
                                ]}
                              >
                                {MUSCLE_LABELS[m]}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Rename Active Gym */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="map-marker-radius" size={18} color={colors.accent} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Aktives Gym umbenennen
            </Text>
          </View>
          <View style={styles.renameRow}>
            <TextInput
              value={gymDraft}
              onChangeText={setGymDraft}
              placeholder="z. B. FitX, McFit, Homegym"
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
            <Pressable
              onPress={handleRenameGym}
              style={[styles.saveBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={[styles.saveBtnText, { color: colors.accentText }]}>Speichern</Text>
            </Pressable>
          </View>
        </View>

        {/* Data & Backup */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.sectionHeader}>
            <Ionicons name="save-outline" size={18} color={colors.accent} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Daten & Backup</Text>
          </View>
          <Text style={[styles.sectionDesc, { color: colors.textMuted }]}>
            {state.exercises.length} Übungen · {state.logs.length} Einträge
          </Text>
          <View style={styles.backupRow}>
            <Pressable
              onPress={() => {
                setBackupText(exportBackupJson());
                setShowBackupModal(true);
              }}
              style={[
                styles.actionBtn,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <Ionicons name="download-outline" size={16} color={colors.text} />
              <Text style={[styles.actionBtnText, { color: colors.text }]}>Backup JSON</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                resetAllData();
                setGymDraft('Gym 1');
                notify('App zurückgesetzt');
              }}
              style={[
                styles.actionBtn,
                { backgroundColor: colors.dangerDim, borderColor: colors.danger },
              ]}
            >
              <Ionicons name="refresh-outline" size={16} color={colors.danger} />
              <Text style={[styles.actionBtnText, { color: colors.danger }]}>Reset</Text>
            </Pressable>
          </View>
        </View>

        {/* Required RepDB Free-Tier Attribution */}
        <Pressable
          onPress={() => Linking.openURL('https://repdb.co').catch(() => {})}
          style={styles.creditRow}
          hitSlop={8}
        >
          <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
          <Text style={[styles.creditText, { color: colors.textMuted }]}>
            Exercise data by{' '}
            <Text style={{ color: colors.accent, fontWeight: '700' }}>RepDB (repdb.co)</Text>
          </Text>
        </Pressable>
      </ScrollView>

      {feedback && (
        <View
          style={[
            styles.toast,
            { backgroundColor: colors.surfaceHigh, borderColor: colors.accent },
          ]}
          pointerEvents="none"
        >
          <Text style={[styles.toastText, { color: colors.text }]}>{feedback}</Text>
        </View>
      )}

      <Modal
        visible={showBackupModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBackupModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.borderLight },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Backup JSON</Text>
              <Pressable onPress={() => setShowBackupModal(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              value={backupText}
              onChangeText={setBackupText}
              multiline
              style={[
                styles.jsonInput,
                {
                  backgroundColor: colors.bg,
                  borderColor: colors.border,
                  color: colors.textSecondary,
                },
              ]}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.backupRow}>
              <Pressable
                onPress={handleExportCopy}
                style={[
                  styles.actionBtn,
                  { backgroundColor: colors.accent, borderColor: colors.accent },
                ]}
              >
                <Ionicons name="copy-outline" size={16} color={colors.accentText} />
                <Text style={[styles.actionBtnText, { color: colors.accentText }]}>Kopieren</Text>
              </Pressable>
              <Pressable
                onPress={handleImport}
                style={[
                  styles.actionBtn,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              >
                <Ionicons name="push-outline" size={16} color={colors.text} />
                <Text style={[styles.actionBtnText, { color: colors.text }]}>Importieren</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerSurface: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: 28,
  },
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  cardKicker: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  sectionDesc: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: -4,
    marginBottom: 10,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  connectedBar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  connectedSeg: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectedSegText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  systemListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
  },
  systemListText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  dayEditorContainer: {
    padding: 10,
  },
  dayEditorCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 11,
  },
  dayTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dayTabsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    flex: 1,
  },
  dayTabPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  dayTabText: {
    fontSize: 12,
    fontWeight: '800',
  },
  daySummaryLabel: {
    fontSize: 12,
    fontWeight: '800',
    maxWidth: 96,
    textAlign: 'right',
  },
  dayEditorDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 10,
  },
  muscleChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  editorChip: {
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  editorChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  renameRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    fontWeight: '600',
  },
  saveBtn: {
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  backupRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingVertical: 11,
  },
  actionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 11, 0.78)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  jsonInput: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    fontSize: 11.5,
    minHeight: 170,
    maxHeight: 240,
    padding: 10,
    textAlignVertical: 'top',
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
  creditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  creditText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
