import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useApp } from '../context/AppContext';
import {
  ALL_EQUIPMENT,
  EQUIPMENT_ICONS,
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
} from '../data/defaultExercises';
import { Colors, Radius, Spacing } from '../theme';
import { AddExerciseModal } from '../components/AddExerciseModal';

export function LibraryScreen() {
  const {
    state,
    activeGym,
    toggleBlockedEquipment,
    toggleExcludeDoneToday,
    toggleExerciseBlocked,
    toggleExerciseAvailableInGym,
    setActiveGym,
    addGymProfile,
    deleteGymProfile,
    addCustomExercise,
    deleteCustomExercise,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  } = useApp();

  const [query, setQuery] = useState('');
  const [newGymName, setNewGymName] = useState('');
  const [showAddGym, setShowAddGym] = useState(false);
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [backupText, setBackupText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback((curr) => (curr === msg ? null : curr)), 2600);
  };

  const unavailableSet = useMemo(
    () => new Set(activeGym?.unavailableExerciseIds ?? []),
    [activeGym]
  );

  const filteredExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.exercises.filter((ex) => !q || ex.name.toLowerCase().includes(q));
  }, [state.exercises, query]);

  const handleExportCopy = async () => {
    const json = exportBackupJson();
    setBackupText(json);
    try {
      await Clipboard.setStringAsync(json);
      notify('Backup in Zwischenablage kopiert!');
    } catch {
      notify('Backup-JSON unten erzeugt');
    }
  };

  const handleImport = () => {
    const ok = importBackupJson(backupText);
    if (ok) {
      setShowBackupModal(false);
      notify('Backup erfolgreich importiert!');
    } else {
      notify('Ungültiges Backup-JSON');
    }
  };

  const handleAddGym = () => {
    if (!newGymName.trim()) return;
    addGymProfile(newGymName.trim());
    setNewGymName('');
    setShowAddGym(false);
    notify('Neues Gym-Profil angelegt');
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Gym & Filter</Text>
          <Text style={styles.subtitle}>
            Bestimme, welche Geräte es gibt & was das Rad komplett blocken soll.
          </Text>
        </View>

        {/* Global Equipment Blocker */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="ban-outline" size={18} color={Colors.accent} />
            <Text style={styles.sectionTitle}>Equipment erlauben / blocken</Text>
          </View>
          <Text style={styles.sectionDesc}>
            Ausgeschaltete Kategorien (z. B. Eigengewicht) erscheinen niemals auf dem Rad.
          </Text>

          {ALL_EQUIPMENT.map((eq) => {
            const isAllowed = !state.filters.blockedEquipment.includes(eq);
            const count = state.exercises.filter((ex) => ex.equipment === eq).length;
            return (
              <View key={eq} style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <Ionicons
                    name={EQUIPMENT_ICONS[eq] as any}
                    size={18}
                    color={isAllowed ? Colors.text : Colors.textMuted}
                  />
                  <View>
                    <Text
                      style={[
                        styles.toggleLabel,
                        !isAllowed && { color: Colors.textMuted, textDecorationLine: 'line-through' },
                      ]}
                    >
                      {EQUIPMENT_LABELS[eq]}
                    </Text>
                    <Text style={styles.toggleMeta}>{count} Übungen</Text>
                  </View>
                </View>
                <Switch
                  value={isAllowed}
                  onValueChange={() => toggleBlockedEquipment(eq)}
                  trackColor={{ false: Colors.surfaceHigh, true: Colors.accent }}
                  thumbColor={Colors.bg}
                />
              </View>
            );
          })}

          <View style={[styles.toggleRow, styles.dividerTop]}>
            <View style={styles.toggleLeft}>
              <Ionicons name="checkmark-done-outline" size={18} color={Colors.green} />
              <View>
                <Text style={styles.toggleLabel}>Erledigte heute ausblenden</Text>
                <Text style={styles.toggleMeta}>Keine doppelte Übung am selben Tag</Text>
              </View>
            </View>
            <Switch
              value={state.filters.excludeDoneToday}
              onValueChange={toggleExcludeDoneToday}
              trackColor={{ false: Colors.surfaceHigh, true: Colors.green }}
              thumbColor={Colors.bg}
            />
          </View>
        </View>

        {/* Gym Profiles */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionHeader}>
              <Ionicons name="business-outline" size={18} color={Colors.cyan} />
              <Text style={styles.sectionTitle}>Gym-Profile</Text>
            </View>
            <Pressable
              onPress={() => setShowAddGym((v) => !v)}
              style={styles.smallBtn}
            >
              <Ionicons name="add" size={16} color={Colors.accentText} />
              <Text style={styles.smallBtnText}>Neu</Text>
            </Pressable>
          </View>

          {showAddGym && (
            <View style={styles.addGymRow}>
              <TextInput
                value={newGymName}
                onChangeText={setNewGymName}
                placeholder="z. B. FitX, McFit, Homegym..."
                placeholderTextColor={Colors.textMuted}
                style={styles.addGymInput}
              />
              <Pressable onPress={handleAddGym} style={styles.addGymSave}>
                <Text style={styles.addGymSaveText}>OK</Text>
              </Pressable>
            </View>
          )}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.gymRow}
          >
            {state.gymProfiles.map((gym) => {
              const active = gym.id === activeGym?.id;
              return (
                <Pressable
                  key={gym.id}
                  onPress={() => setActiveGym(gym.id)}
                  style={[styles.gymChip, active && styles.gymChipActive]}
                >
                  <Text style={[styles.gymChipText, active && styles.gymChipTextActive]}>
                    {gym.name}
                  </Text>
                  <Text style={styles.gymChipMeta}>
                    {gym.unavailableExerciseIds.length} aus
                  </Text>
                  {state.gymProfiles.length > 1 && active && (
                    <Pressable
                      onPress={() => deleteGymProfile(gym.id)}
                      hitSlop={8}
                      style={{ marginLeft: 4 }}
                    >
                      <Ionicons name="close-circle" size={15} color={Colors.danger} />
                    </Pressable>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Exercise Library Checklist */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionHeader}>
              <Ionicons name="list-outline" size={18} color={Colors.purple} />
              <Text style={styles.sectionTitle}>
                Übungen ({state.exercises.length})
              </Text>
            </View>
            <Pressable
              onPress={() => setShowAddExercise(true)}
              style={styles.smallBtn}
            >
              <Ionicons name="add" size={16} color={Colors.accentText} />
              <Text style={styles.smallBtnText}>Eigene</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionDesc}>
            Tippe auf das Studio-Icon, wenn ein Gerät in „{activeGym?.name}“ fehlt, oder auf
            Blocken, um die Übung global zu sperren.
          </Text>

          <View style={styles.searchWrap}>
            <Ionicons name="search" size={16} color={Colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Übung filtern..."
              placeholderTextColor={Colors.textMuted}
              style={styles.searchInput}
            />
          </View>

          {filteredExercises.map((ex) => {
            const notInGym = unavailableSet.has(ex.id);
            const equipBlocked = state.filters.blockedEquipment.includes(ex.equipment);
            const blocked = ex.isBlocked;

            return (
              <View key={ex.id} style={styles.exRow}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.exName,
                      (blocked || notInGym || equipBlocked) && { color: Colors.textMuted },
                    ]}
                  >
                    {ex.name}
                  </Text>
                  <Text style={styles.exMeta}>
                    {EQUIPMENT_LABELS[ex.equipment]} ·{' '}
                    {ex.muscleGroups.map((m) => MUSCLE_LABELS[m]).join(', ')}
                    {equipBlocked ? ' · Kat. aus' : ''}
                  </Text>
                </View>

                <Pressable
                  onPress={() => toggleExerciseAvailableInGym(ex.id)}
                  style={[styles.iconToggle, !notInGym ? styles.iconToggleOk : styles.iconToggleOff]}
                  hitSlop={6}
                >
                  <Ionicons
                    name={notInGym ? 'business-outline' : 'business'}
                    size={16}
                    color={!notInGym ? Colors.cyan : Colors.textMuted}
                  />
                </Pressable>

                <Pressable
                  onPress={() => toggleExerciseBlocked(ex.id)}
                  style={[styles.iconToggle, blocked && styles.iconToggleBlocked]}
                  hitSlop={6}
                >
                  <Ionicons
                    name={blocked ? 'ban' : 'ban-outline'}
                    size={16}
                    color={blocked ? Colors.danger : Colors.textMuted}
                  />
                </Pressable>

                {ex.isCustom && (
                  <Pressable
                    onPress={() => deleteCustomExercise(ex.id)}
                    style={styles.iconToggle}
                    hitSlop={6}
                  >
                    <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>

        {/* Backup / Export (Store-ready!) */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="save-outline" size={18} color={Colors.gold} />
            <Text style={styles.sectionTitle}>Backup & Daten</Text>
          </View>
          <Text style={styles.sectionDesc}>
            100 % offline gespeichert. Perfekt für Handywechsel oder zum Teilen mit Kumpels.
          </Text>
          <View style={styles.backupBtnRow}>
            <Pressable
              onPress={() => {
                setBackupText(exportBackupJson());
                setShowBackupModal(true);
              }}
              style={styles.backupBtn}
            >
              <Ionicons name="download-outline" size={16} color={Colors.text} />
              <Text style={styles.backupBtnText}>Export / Import (JSON)</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                resetAllData();
                notify('Alle Daten zurückgesetzt');
              }}
              style={[styles.backupBtn, { borderColor: Colors.dangerDim }]}
            >
              <Ionicons name="refresh-outline" size={16} color={Colors.danger} />
              <Text style={[styles.backupBtnText, { color: Colors.danger }]}>Reset</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {feedback && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{feedback}</Text>
        </View>
      )}

      <AddExerciseModal
        visible={showAddExercise}
        onClose={() => setShowAddExercise(false)}
        onAdd={(input) => {
          addCustomExercise(input);
          notify(`„${input.name}“ hinzugefügt!`);
        }}
      />

      {/* JSON Backup Modal */}
      <Modal
        visible={showBackupModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBackupModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Backup (JSON)</Text>
              <Pressable onPress={() => setShowBackupModal(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </Pressable>
            </View>
            <Text style={styles.sectionDesc}>
              Kopiere dieses Backup zum Sichern oder füge ein gespeichertes Backup ein.
            </Text>
            <TextInput
              value={backupText}
              onChangeText={setBackupText}
              multiline
              style={styles.jsonInput}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.backupBtnRow}>
              <Pressable onPress={handleExportCopy} style={styles.smallBtnWide}>
                <Ionicons name="copy-outline" size={16} color={Colors.accentText} />
                <Text style={styles.smallBtnText}>Kopieren</Text>
              </Pressable>
              <Pressable onPress={handleImport} style={styles.backupBtn}>
                <Ionicons name="push-outline" size={16} color={Colors.text} />
                <Text style={styles.backupBtnText}>Importieren</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    marginBottom: Spacing.md,
  },
  title: {
    color: Colors.text,
    fontSize: 25,
    fontWeight: '900',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 15.5,
    fontWeight: '800',
  },
  sectionDesc: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
    marginBottom: Spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
  },
  dividerTop: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: 6,
    paddingTop: 12,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  toggleLabel: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  toggleMeta: {
    color: Colors.textMuted,
    fontSize: 11.5,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  smallBtnWide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingVertical: 11,
    borderRadius: Radius.sm,
  },
  smallBtnText: {
    color: Colors.accentText,
    fontSize: 12,
    fontWeight: '800',
  },
  addGymRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 8,
  },
  addGymInput: {
    flex: 1,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    color: Colors.text,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13.5,
  },
  addGymSave: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  addGymSaveText: {
    color: Colors.accentText,
    fontWeight: '800',
    fontSize: 13,
  },
  gymRow: {
    gap: 8,
    paddingTop: 6,
  },
  gymChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radius.md,
  },
  gymChipActive: {
    backgroundColor: Colors.cyanDim,
    borderColor: Colors.cyan,
  },
  gymChipText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  gymChipTextActive: {
    color: Colors.cyan,
  },
  gymChipMeta: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  exName: {
    color: Colors.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  exMeta: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  iconToggle: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconToggleOk: {
    borderColor: 'rgba(34, 211, 238, 0.35)',
    backgroundColor: Colors.cyanDim,
  },
  iconToggleOff: {
    opacity: 0.65,
  },
  iconToggleBlocked: {
    backgroundColor: Colors.dangerDim,
    borderColor: Colors.danger,
  },
  backupBtnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  backupBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 11,
    borderRadius: Radius.sm,
  },
  backupBtnText: {
    color: Colors.text,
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
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: Spacing.lg,
  },
  jsonInput: {
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    color: Colors.textSecondary,
    fontSize: 11.5,
    minHeight: 180,
    maxHeight: 260,
    padding: 10,
    textAlignVertical: 'top',
    marginBottom: Spacing.sm,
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
