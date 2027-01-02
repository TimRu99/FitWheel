import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  ALL_CATEGORIES,
  ALL_EQUIPMENT,
  ALL_MUSCLES,
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  EQUIPMENT_ICONS,
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  getExerciseImageSource,
} from '../data/defaultExercises';
import { EquipmentType, Exercise, ExerciseCategory, MuscleGroup } from '../types';
import { Radius, Spacing, ThemeColors } from '../theme';
import { AddExerciseModal } from '../components/AddExerciseModal';
import { ExercisePreviewModal } from '../components/ExercisePreviewModal';

type FilterTab = 'filters' | 'exercises';
type StatusFilter = 'all' | 'active' | 'blocked';

interface ExerciseRowProps {
  item: Exercise;
  isBlocked: boolean;
  colors: ThemeColors;
  onPressPreview: (ex: Exercise) => void;
  onToggleBlock: (id: string) => void;
  onDeleteCustom: (id: string) => void;
}

const ExerciseRow = memo(function ExerciseRow({
  item,
  isBlocked,
  colors,
  onPressPreview,
  onToggleBlock,
  onDeleteCustom,
}: ExerciseRowProps) {
  const thumbSource = getExerciseImageSource(item.imageStart);

  return (
    <View
      style={[
        styles.exRow,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Pressable
        onPress={() => onPressPreview(item)}
        style={styles.exMainPress}
      >
        <View
          style={[
            styles.thumbBox,
            {
              backgroundColor: thumbSource ? '#DFF4FF' : colors.surfaceElevated,
              borderColor: colors.border,
              opacity: isBlocked ? 0.5 : 1,
            },
          ]}
        >
          {thumbSource ? (
            <Image
              source={thumbSource}
              style={styles.thumbImg}
              resizeMode="contain"
            />
          ) : (
            <Ionicons name="barbell-outline" size={22} color={colors.textMuted} />
          )}
        </View>

        <View style={styles.exInfo}>
          <Text
            style={[
              styles.exName,
              { color: isBlocked ? colors.textMuted : colors.text },
              isBlocked && { textDecorationLine: 'line-through' },
            ]}
            numberOfLines={2}
          >
            {item.name}
          </Text>
          <Text style={[styles.exMeta, { color: colors.textMuted }]} numberOfLines={1}>
            {EQUIPMENT_LABELS[item.equipment]} ·{' '}
            {item.muscleGroups.slice(0, 2).map((m) => MUSCLE_LABELS[m]).join(', ')}
          </Text>
        </View>
      </Pressable>

      <View style={styles.exActions}>
        <Pressable
          onPress={() => onToggleBlock(item.id)}
          style={[
            styles.iconToggle,
            {
              backgroundColor: isBlocked ? colors.dangerDim : colors.surfaceElevated,
              borderColor: isBlocked ? colors.danger : colors.border,
            },
          ]}
          hitSlop={6}
        >
          <Ionicons
            name={isBlocked ? 'ban' : 'ban-outline'}
            size={17}
            color={isBlocked ? colors.danger : colors.textMuted}
          />
        </Pressable>

        {item.isCustom && (
          <Pressable
            onPress={() => onDeleteCustom(item.id)}
            style={[
              styles.iconToggle,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
            hitSlop={6}
          >
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
          </Pressable>
        )}
      </View>
    </View>
  );
});

export function LibraryScreen() {
  const {
    state,
    colors,
    activeGym,
    toggleBlockedEquipment,
    toggleBlockedCategory,
    toggleExcludeDoneToday,
    toggleExerciseBlocked,
    setActiveGym,
    addGymProfile,
    deleteGymProfile,
    addCustomExercise,
    deleteCustomExercise,
  } = useApp();

  const [activeTab, setActiveTab] = useState<FilterTab>('filters');
  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [newGymName, setNewGymName] = useState('');
  const [showAddGym, setShowAddGym] = useState(false);
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [previewExerciseId, setPreviewExerciseId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback((curr) => (curr === msg ? null : curr)), 2400);
  };

  const unavailableSet = useMemo(
    () => new Set(activeGym?.unavailableExerciseIds ?? []),
    [activeGym]
  );

  const blockedEquipSet = useMemo(
    () => new Set<EquipmentType>(state.filters.blockedEquipment),
    [state.filters.blockedEquipment]
  );

  const blockedCatSet = useMemo(
    () => new Set<ExerciseCategory>(state.filters.blockedCategories ?? []),
    [state.filters.blockedCategories]
  );

  const equipmentCounts = useMemo(() => {
    const counts: Record<EquipmentType, number> = {
      machine: 0,
      smith: 0,
      cable: 0,
      barbell: 0,
      dumbbell: 0,
      ez_bar: 0,
      kettlebell: 0,
      bodyweight: 0,
      bands: 0,
      other: 0,
    };
    for (const ex of state.exercises) {
      counts[ex.equipment] = (counts[ex.equipment] ?? 0) + 1;
    }
    return counts;
  }, [state.exercises]);

  const categoryCounts = useMemo(() => {
    const counts: Record<ExerciseCategory, number> = {
      strength: 0,
      stretching: 0,
      cardio: 0,
    };
    for (const ex of state.exercises) {
      const cat = ex.category ?? 'strength';
      counts[cat] = (counts[cat] ?? 0) + 1;
    }
    return counts;
  }, [state.exercises]);

  const filterMatchingExercises = useMemo(
    () =>
      state.exercises.filter(
        (ex) =>
          !blockedEquipSet.has(ex.equipment) &&
          !blockedCatSet.has(ex.category ?? 'strength')
      ),
    [state.exercises, blockedEquipSet, blockedCatSet]
  );

  const filteredExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return filterMatchingExercises.filter((ex) => {
      if (selectedMuscle !== 'all' && ex.muscleGroups[0] !== selectedMuscle) {
        return false;
      }
      const isBlocked = ex.isBlocked || unavailableSet.has(ex.id);
      if (statusFilter === 'active') {
        if (isBlocked) return false;
      } else if (statusFilter === 'blocked') {
        if (!isBlocked) return false;
      }
      if (q) {
        const matchesName = ex.name.toLowerCase().includes(q);
        const matchesEquip = EQUIPMENT_LABELS[ex.equipment].toLowerCase().includes(q);
        if (!matchesName && !matchesEquip) return false;
      }
      return true;
    });
  }, [
    filterMatchingExercises,
    query,
    selectedMuscle,
    statusFilter,
    unavailableSet,
  ]);

  const previewExercise = useMemo(
    () => (previewExerciseId ? state.exercises.find((e) => e.id === previewExerciseId) ?? null : null),
    [state.exercises, previewExerciseId]
  );

  const handleAddGym = () => {
    if (!newGymName.trim()) return;
    addGymProfile(newGymName.trim());
    setNewGymName('');
    setShowAddGym(false);
    notify('Neues Gym angelegt');
  };

  const handleOpenPreview = useCallback((ex: Exercise) => {
    setPreviewExerciseId(ex.id);
  }, []);

  const renderExerciseItem = useCallback(
    ({ item }: { item: Exercise }) => (
      <ExerciseRow
        item={item}
        isBlocked={item.isBlocked || unavailableSet.has(item.id)}
        colors={colors}
        onPressPreview={handleOpenPreview}
        onToggleBlock={toggleExerciseBlocked}
        onDeleteCustom={deleteCustomExercise}
      />
    ),
    [
      unavailableSet,
      colors,
      handleOpenPreview,
      toggleExerciseBlocked,
      deleteCustomExercise,
    ]
  );

  const keyExtractor = useCallback((item: Exercise) => item.id, []);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      {/* Clean Elevated Header + 2-Way Segmented Switch (matching Notizbuch) */}
      <View
        style={[
          styles.headerSurface,
          { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.headerTopRow}>
          <Text style={[styles.title, { color: colors.text }]}>Filter</Text>

          <View
            style={[
              styles.segmentedBar,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <Pressable
              onPress={() => setActiveTab('filters')}
              style={[
                styles.segmentedItem,
                activeTab === 'filters' && { backgroundColor: colors.accent },
              ]}
            >
              <Text
                style={[
                  styles.segmentedText,
                  { color: activeTab === 'filters' ? colors.accentText : colors.textSecondary },
                ]}
              >
                Filter
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveTab('exercises')}
              style={[
                styles.segmentedItem,
                activeTab === 'exercises' && { backgroundColor: colors.accent },
              ]}
            >
              <Text
                style={[
                  styles.segmentedText,
                  { color: activeTab === 'exercises' ? colors.accentText : colors.textSecondary },
                ]}
              >
                Übungen ({filterMatchingExercises.length})
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {activeTab === 'filters' ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Equipment Filter (10 fine-grained types) */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.sectionHeader}>
              <Ionicons name="funnel-outline" size={18} color={colors.accent} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Equipment Filter</Text>
            </View>

            {ALL_EQUIPMENT.map((eq, idx) => {
              const isAllowed = !blockedEquipSet.has(eq);
              const count = equipmentCounts[eq] ?? 0;
              return (
                <View
                  key={eq}
                  style={[
                    styles.toggleRow,
                    idx < ALL_EQUIPMENT.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.toggleLeft}>
                    <Ionicons
                      name={EQUIPMENT_ICONS[eq] as any}
                      size={18}
                      color={isAllowed ? colors.text : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.toggleLabel,
                        { color: isAllowed ? colors.text : colors.textMuted },
                        !isAllowed && { textDecorationLine: 'line-through' },
                      ]}
                    >
                      {EQUIPMENT_LABELS[eq]}
                    </Text>
                    <Text style={[styles.countPill, { color: colors.textMuted }]}>{count}</Text>
                  </View>
                  <Switch
                    value={isAllowed}
                    onValueChange={() => toggleBlockedEquipment(eq)}
                    trackColor={{ false: colors.surfaceHigh, true: colors.accent }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              );
            })}

            <View
              style={[
                styles.toggleRow,
                styles.dividerTop,
                { borderTopColor: colors.borderLight },
              ]}
            >
              <View style={styles.toggleLeft}>
                <Ionicons name="checkmark-done-outline" size={18} color={colors.green} />
                <Text style={[styles.toggleLabel, { color: colors.text }]}>
                  Erledigte ausblenden
                </Text>
              </View>
              <Switch
                value={state.filters.excludeDoneToday}
                onValueChange={toggleExcludeDoneToday}
                trackColor={{ false: colors.surfaceHigh, true: colors.accent }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          {/* Kategorien (Krafttraining / Stretching & Mobility / Cardio) */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.sectionHeader}>
              <Ionicons name="layers-outline" size={18} color={colors.accent} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Kategorien</Text>
            </View>

            {ALL_CATEGORIES.map((cat, idx) => {
              const isAllowed = !blockedCatSet.has(cat);
              const count = categoryCounts[cat] ?? 0;
              return (
                <View
                  key={cat}
                  style={[
                    styles.toggleRow,
                    idx < ALL_CATEGORIES.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.toggleLeft}>
                    <Ionicons
                      name={CATEGORY_ICONS[cat] as any}
                      size={18}
                      color={isAllowed ? colors.text : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.toggleLabel,
                        { color: isAllowed ? colors.text : colors.textMuted },
                        !isAllowed && { textDecorationLine: 'line-through' },
                      ]}
                    >
                      {CATEGORY_LABELS[cat]}
                    </Text>
                    <Text style={[styles.countPill, { color: colors.textMuted }]}>{count}</Text>
                  </View>
                  <Switch
                    value={isAllowed}
                    onValueChange={() => toggleBlockedCategory(cat)}
                    trackColor={{ false: colors.surfaceHigh, true: colors.accent }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              );
            })}
          </View>

          {/* Gym-Profile */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderNoMargin}>
                <MaterialCommunityIcons name="map-marker-radius" size={18} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Gym-Profile</Text>
              </View>
              <Pressable
                onPress={() => setShowAddGym((v) => !v)}
                style={[styles.smallBtn, { backgroundColor: colors.accent }]}
              >
                <Ionicons name="add" size={15} color={colors.accentText} />
                <Text style={[styles.smallBtnText, { color: colors.accentText }]}>Neu</Text>
              </Pressable>
            </View>

            {showAddGym && (
              <View style={styles.addGymRow}>
                <TextInput
                  value={newGymName}
                  onChangeText={setNewGymName}
                  placeholder="z. B. FitX, McFit, Homegym..."
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.addGymInput,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
                <Pressable
                  onPress={handleAddGym}
                  style={[styles.addGymSave, { backgroundColor: colors.accent }]}
                >
                  <Text style={[styles.addGymSaveText, { color: colors.accentText }]}>OK</Text>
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
                    style={[
                      styles.gymChip,
                      {
                        backgroundColor: active ? colors.accentDim : colors.surfaceElevated,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.gymChipText,
                        { color: active ? colors.accent : colors.text },
                      ]}
                    >
                      {gym.name}
                    </Text>
                    <Text style={[styles.gymChipMeta, { color: colors.textMuted }]}>
                      {gym.unavailableExerciseIds.length} aus
                    </Text>
                    {state.gymProfiles.length > 1 && active && (
                      <Pressable
                        onPress={() => deleteGymProfile(gym.id)}
                        hitSlop={8}
                        style={{ marginLeft: 4 }}
                      >
                        <Ionicons name="close-circle" size={16} color={colors.danger} />
                      </Pressable>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.exercisesContainer}>
          {/* Sticky Controls: Search + Muscle Filter + Status Filter */}
          <View
            style={[
              styles.controlsWrap,
              { backgroundColor: colors.bg, borderBottomColor: colors.border },
            ]}
          >
            {/* Search + "+ Eigene" */}
            <View style={styles.searchActionRow}>
              <View
                style={[
                  styles.searchWrap,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="search" size={16} color={colors.textMuted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Übung oder Gerät suchen..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.text }]}
                />
                {query ? (
                  <Pressable onPress={() => setQuery('')} hitSlop={8}>
                    <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>

              <Pressable
                onPress={() => setShowAddExercise(true)}
                style={[styles.addExBtn, { backgroundColor: colors.accent }]}
              >
                <Ionicons name="add" size={16} color={colors.accentText} />
                <Text style={[styles.addExBtnText, { color: colors.accentText }]}>Eigene</Text>
              </Pressable>
            </View>

            {/* Horizontal Muscle Group Filter */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.muscleRow}
            >
              <Pressable
                onPress={() => setSelectedMuscle('all')}
                style={[
                  styles.musclePill,
                  {
                    backgroundColor: selectedMuscle === 'all' ? colors.accentDim : colors.surface,
                    borderColor: selectedMuscle === 'all' ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.musclePillText,
                    { color: selectedMuscle === 'all' ? colors.accent : colors.textSecondary },
                  ]}
                >
                  Alle Muskeln
                </Text>
              </Pressable>

              {ALL_MUSCLES.map((m) => {
                const active = selectedMuscle === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => setSelectedMuscle(m)}
                    style={[
                      styles.musclePill,
                      {
                        backgroundColor: active ? colors.accentDim : colors.surface,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.musclePillText,
                        { color: active ? colors.accent : colors.textSecondary },
                      ]}
                    >
                      {MUSCLE_LABELS[m]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Status Filter + Live Result Count */}
            <View style={styles.statusRow}>
              <View style={styles.statusPills}>
                {(
                  [
                    { id: 'all', label: 'Alle' },
                    { id: 'active', label: 'Aktiv' },
                    { id: 'blocked', label: 'Geblockt' },
                  ] as { id: StatusFilter; label: string }[]
                ).map((st) => {
                  const active = statusFilter === st.id;
                  return (
                    <Pressable
                      key={st.id}
                      onPress={() => setStatusFilter(st.id)}
                      style={[
                        styles.statusChip,
                        {
                          backgroundColor: active ? colors.surfaceHigh : 'transparent',
                          borderColor: active ? colors.borderLight : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusChipText,
                          { color: active ? colors.text : colors.textMuted },
                        ]}
                      >
                        {st.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.resultCount, { color: colors.textMuted }]}>
                {filteredExercises.length} Übungen
              </Text>
            </View>
          </View>

          {/* Virtualized FlatList for all 708 exercises */}
          <FlatList
            data={filteredExercises}
            renderItem={renderExerciseItem}
            keyExtractor={keyExtractor}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={12}
            maxToRenderPerBatch={12}
            windowSize={7}
            removeClippedSubviews
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Ionicons name="search-outline" size={30} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
                  Keine Übungen gefunden
                </Text>
              </View>
            }
          />
        </View>
      )}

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

      <AddExerciseModal
        visible={showAddExercise}
        onClose={() => setShowAddExercise(false)}
        onAdd={(input) => {
          addCustomExercise(input);
          notify(`„${input.name}“ hinzugefügt!`);
        }}
      />

      <ExercisePreviewModal
        visible={previewExercise !== null}
        exercise={previewExercise}
        gymName={activeGym?.name ?? 'Gym 1'}
        isBlocked={
          previewExercise
            ? previewExercise.isBlocked || unavailableSet.has(previewExercise.id)
            : false
        }
        onClose={() => setPreviewExerciseId(null)}
        onToggleBlock={toggleExerciseBlocked}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerSurface: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
  },
  segmentedBar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: 2,
  },
  segmentedItem: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm - 2,
  },
  segmentedText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: 32,
  },
  sectionCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  sectionHeaderNoMargin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
  },
  dividerTop: {
    borderTopWidth: 1,
    marginTop: 4,
    paddingTop: 12,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  countPill: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  smallBtnText: {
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
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  addGymSave: {
    borderRadius: Radius.sm,
    paddingHorizontal: 15,
    justifyContent: 'center',
  },
  addGymSaveText: {
    fontWeight: '800',
    fontSize: 13,
  },
  gymRow: {
    gap: 8,
    paddingTop: 4,
  },
  gymChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radius.md,
  },
  gymChipText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  gymChipMeta: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  /* Exercises Tab */
  exercisesContainer: {
    flex: 1,
  },
  controlsWrap: {
    paddingHorizontal: Spacing.md,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  addExBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.sm,
  },
  addExBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  muscleRow: {
    gap: 6,
    paddingVertical: 1,
  },
  musclePill: {
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  musclePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusChip: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  resultCount: {
    fontSize: 11.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  listContent: {
    padding: Spacing.md,
    gap: 8,
    paddingBottom: 28,
  },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 8,
  },
  exMainPress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumbBox: {
    width: 54,
    height: 54,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  exInfo: {
    flex: 1,
    gap: 2,
  },
  exName: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 17.5,
  },
  exMeta: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  exActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconToggle: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  toast: {
    position: 'absolute',
    bottom: 16,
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
