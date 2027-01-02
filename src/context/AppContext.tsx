import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AccentPaletteId,
  EquipmentType,
  Exercise,
  ExerciseCategory,
  ExerciseStats,
  GymProfile,
  MuscleGroup,
  PersistedAppState,
  SetEntry,
  SplitDay,
  SplitSystemId,
  ThemeMode,
  WorkoutLog,
} from '../types';
import {
  createInitialState,
  loadAppState,
  parseBackup,
  saveAppState,
  serializeBackup,
} from '../storage/appStorage';
import { SPLIT_META, SPLIT_SYSTEMS } from '../data/defaultExercises';
import { getThemeColors, ThemeColors } from '../theme';
import { calculateExerciseStats, generateId, getTodayISO } from '../utils/format';

interface AppContextValue {
  isReady: boolean;
  state: PersistedAppState;
  colors: ThemeColors;
  activeGym: GymProfile;
  wheelPool: Exercise[];
  doneTodaySet: Set<string>;
  skippedTodaySet: Set<string>;
  setThemeMode: (mode: ThemeMode) => void;
  setAccentPalette: (accent: AccentPaletteId) => void;
  setSplitSystem: (system: SplitSystemId) => void;
  setSelectedSplit: (split: SplitDay) => void;
  setSelectedCustomSplitDayId: (dayId: string) => void;
  toggleCustomSplitDayMuscle: (
    system: 'four_split' | 'five_split',
    dayId: string,
    muscle: MuscleGroup
  ) => void;
  toggleCustomMuscle: (muscle: MuscleGroup) => void;
  toggleBlockedEquipment: (equipment: EquipmentType) => void;
  toggleBlockedCategory: (category: ExerciseCategory) => void;
  toggleExcludeDoneToday: () => void;
  setMaxExercisesPerMuscle: (limit: number) => void;
  toggleExerciseBlocked: (exerciseId: string) => void;
  toggleExerciseAvailableInGym: (exerciseId: string) => void;
  setActiveGym: (gymId: string) => void;
  addGymProfile: (name: string) => void;
  renameGymProfile: (gymId: string, name: string) => void;
  deleteGymProfile: (gymId: string) => void;
  addCustomExercise: (input: {
    name: string;
    equipment: EquipmentType;
    muscleGroups: MuscleGroup[];
    splitTags: Exclude<SplitDay, 'custom'>[];
  }) => Exercise;
  deleteCustomExercise: (exerciseId: string) => void;
  skipExerciseToday: (exerciseId: string) => void;
  markExerciseDoneToday: (exerciseId: string) => void;
  resetTodaySession: () => void;
  logWorkout: (input: {
    exerciseId: string;
    date: string;
    sets: Omit<SetEntry, 'id'>[];
    note?: string;
    gymId?: string;
    splitLabel?: string;
  }) => WorkoutLog;
  updateLog: (
    logId: string,
    input: {
      date: string;
      sets: Omit<SetEntry, 'id'>[];
    }
  ) => void;
  deleteLog: (logId: string) => void;
  getStats: (exerciseId: string, gymId?: string) => ExerciseStats;
  getLogsForExercise: (exerciseId: string, gymId?: string) => WorkoutLog[];
  exportBackupJson: () => string;
  importBackupJson: (json: string) => boolean;
  seedDemoLogs: () => void;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedAppState>(() => createInitialState());
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadAppState().then((loaded) => {
      if (mounted) {
        setState(loaded);
        setIsReady(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isReady) return;
    saveAppState(state);
  }, [state, isReady]);

  const colors = useMemo(
    () => getThemeColors(state.theme.mode, state.theme.accent),
    [state.theme.mode, state.theme.accent]
  );

  const activeGym = useMemo(
    () => state.gymProfiles.find((g) => g.id === state.activeGymId) ?? state.gymProfiles[0],
    [state.gymProfiles, state.activeGymId]
  );

  const todayISO = getTodayISO();

  const doneTodaySet = useMemo(() => {
    const ids = new Set<string>(state.skippedTodayDate === todayISO ? state.doneTodayIds : []);
    for (const log of state.logs) {
      if (log.date === todayISO) ids.add(log.exerciseId);
    }
    return ids;
  }, [state.logs, state.doneTodayIds, state.skippedTodayDate, todayISO]);

  const skippedTodaySet = useMemo(
    () => new Set<string>(state.skippedTodayDate === todayISO ? state.skippedTodayIds : []),
    [state.skippedTodayIds, state.skippedTodayDate, todayISO]
  );

  const wheelPool = useMemo(() => {
    const unavailable = new Set(activeGym?.unavailableExerciseIds ?? []);
    const blockedEquip = new Set(state.filters.blockedEquipment);
    const blockedCat = new Set(state.filters.blockedCategories ?? []);
    const maxPerMuscle = state.filters.maxExercisesPerMuscle ?? 0;

    // Count how many exercises per PRIMARY muscle group were already done today
    const primaryMuscleCounts = new Map<MuscleGroup, number>();
    if (maxPerMuscle > 0) {
      for (const ex of state.exercises) {
        if (doneTodaySet.has(ex.id) && ex.muscleGroups.length > 0) {
          const primary = ex.muscleGroups[0];
          primaryMuscleCounts.set(primary, (primaryMuscleCounts.get(primary) ?? 0) + 1);
        }
      }
    }

    return state.exercises.filter((ex) => {
      const primaryMuscle = ex.muscleGroups[0];
      if (state.splitSystem === 'four_split' || state.splitSystem === 'five_split') {
        const days = state.customSplits[state.splitSystem];
        const activeDay =
          days.find((d) => d.id === state.selectedCustomSplitDayId) ?? days[0];
        if (
          activeDay &&
          activeDay.muscles.length > 0 &&
          (!primaryMuscle || !activeDay.muscles.includes(primaryMuscle))
        ) {
          return false;
        }
      } else if (state.selectedSplit === 'custom') {
        if (
          state.customMuscles.length > 0 &&
          (!primaryMuscle || !state.customMuscles.includes(primaryMuscle))
        ) {
          return false;
        }
      } else {
        if (!ex.splitTags.includes(state.selectedSplit)) return false;
      }

      if (ex.isBlocked) return false;
      if (blockedEquip.has(ex.equipment)) return false;
      if (blockedCat.has(ex.category ?? 'strength')) return false;
      if (unavailable.has(ex.id)) return false;
      if (skippedTodaySet.has(ex.id)) return false;
      if (state.filters.excludeDoneToday && doneTodaySet.has(ex.id)) return false;

      if (maxPerMuscle > 0 && ex.muscleGroups.length > 0) {
        const primary = ex.muscleGroups[0];
        if ((primaryMuscleCounts.get(primary) ?? 0) >= maxPerMuscle) return false;
      }

      return true;
    });
  }, [
    state.exercises,
    state.splitSystem,
    state.customSplits,
    state.selectedCustomSplitDayId,
    state.selectedSplit,
    state.customMuscles,
    state.filters.blockedEquipment,
    state.filters.blockedCategories,
    state.filters.excludeDoneToday,
    state.filters.maxExercisesPerMuscle,
    activeGym,
    skippedTodaySet,
    doneTodaySet,
  ]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setState((prev) => ({ ...prev, theme: { ...prev.theme, mode } }));
  }, []);

  const setAccentPalette = useCallback((accent: AccentPaletteId) => {
    setState((prev) => ({ ...prev, theme: { ...prev.theme, accent } }));
  }, []);

  const setSplitSystem = useCallback((system: SplitSystemId) => {
    const meta = SPLIT_SYSTEMS.find((s) => s.id === system) ?? SPLIT_SYSTEMS[0];
    setState((prev) => {
      let nextDayId = prev.selectedCustomSplitDayId;
      if (system === 'four_split' || system === 'five_split') {
        const days = prev.customSplits[system];
        if (!days.some((d) => d.id === nextDayId)) {
          nextDayId = days[0].id;
        }
      }
      return {
        ...prev,
        splitSystem: system,
        selectedCustomSplitDayId: nextDayId,
        selectedSplit: meta.days.includes(prev.selectedSplit) ? prev.selectedSplit : meta.days[0],
      };
    });
  }, []);

  const setSelectedSplit = useCallback((split: SplitDay) => {
    setState((prev) => ({ ...prev, selectedSplit: split }));
  }, []);

  const setSelectedCustomSplitDayId = useCallback((dayId: string) => {
    setState((prev) => ({ ...prev, selectedCustomSplitDayId: dayId }));
  }, []);

  const toggleCustomSplitDayMuscle = useCallback(
    (system: 'four_split' | 'five_split', dayId: string, muscle: MuscleGroup) => {
      setState((prev) => {
        const days = prev.customSplits[system].map((d) => {
          if (d.id !== dayId) return d;
          const exists = d.muscles.includes(muscle);
          const next = exists
            ? d.muscles.filter((m) => m !== muscle)
            : [...d.muscles, muscle];
          // Keep at least 1 muscle selected per day
          return { ...d, muscles: next.length > 0 ? next : [muscle] };
        });
        return {
          ...prev,
          customSplits: {
            ...prev.customSplits,
            [system]: days,
          },
        };
      });
    },
    []
  );

  const toggleCustomMuscle = useCallback((muscle: MuscleGroup) => {
    setState((prev) => {
      const exists = prev.customMuscles.includes(muscle);
      const next = exists
        ? prev.customMuscles.filter((m) => m !== muscle)
        : [...prev.customMuscles, muscle];
      return { ...prev, customMuscles: next.length > 0 ? next : [muscle] };
    });
  }, []);

  const toggleBlockedEquipment = useCallback((equipment: EquipmentType) => {
    setState((prev) => {
      const exists = prev.filters.blockedEquipment.includes(equipment);
      const blockedEquipment = exists
        ? prev.filters.blockedEquipment.filter((e) => e !== equipment)
        : [...prev.filters.blockedEquipment, equipment];
      return {
        ...prev,
        filters: { ...prev.filters, blockedEquipment },
      };
    });
  }, []);

  const toggleBlockedCategory = useCallback((category: ExerciseCategory) => {
    setState((prev) => {
      const current = prev.filters.blockedCategories ?? [];
      const exists = current.includes(category);
      const blockedCategories = exists
        ? current.filter((c) => c !== category)
        : [...current, category];
      return {
        ...prev,
        filters: { ...prev.filters, blockedCategories },
      };
    });
  }, []);

  const toggleExcludeDoneToday = useCallback(() => {
    setState((prev) => ({
      ...prev,
      filters: { ...prev.filters, excludeDoneToday: !prev.filters.excludeDoneToday },
    }));
  }, []);

  const setMaxExercisesPerMuscle = useCallback((limit: number) => {
    setState((prev) => ({
      ...prev,
      filters: { ...prev.filters, maxExercisesPerMuscle: Math.max(0, limit) },
    }));
  }, []);

  const toggleExerciseBlocked = useCallback((exerciseId: string) => {
    setState((prev) => {
      const targetEx = prev.exercises.find((e) => e.id === exerciseId);
      const currentGym = prev.gymProfiles.find((g) => g.id === prev.activeGymId) ?? prev.gymProfiles[0];
      const inGymUnavailable = currentGym?.unavailableExerciseIds.includes(exerciseId) ?? false;
      const isCurrentlyExcluded = inGymUnavailable || Boolean(targetEx?.isBlocked);

      return {
        ...prev,
        exercises: targetEx?.isBlocked
          ? prev.exercises.map((ex) =>
              ex.id === exerciseId ? { ...ex, isBlocked: false } : ex
            )
          : prev.exercises,
        gymProfiles: prev.gymProfiles.map((g) => {
          if (g.id !== prev.activeGymId) return g;
          return {
            ...g,
            unavailableExerciseIds: isCurrentlyExcluded
              ? g.unavailableExerciseIds.filter((id) => id !== exerciseId)
              : inGymUnavailable
                ? g.unavailableExerciseIds
                : [...g.unavailableExerciseIds, exerciseId],
          };
        }),
      };
    });
  }, []);

  const toggleExerciseAvailableInGym = toggleExerciseBlocked;

  const setActiveGym = useCallback((gymId: string) => {
    setState((prev) => ({ ...prev, activeGymId: gymId }));
  }, []);

  const addGymProfile = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const newGym: GymProfile = {
      id: generateId('gym'),
      name: trimmed,
      unavailableExerciseIds: [],
    };
    setState((prev) => ({
      ...prev,
      gymProfiles: [...prev.gymProfiles, newGym],
      activeGymId: newGym.id,
    }));
  }, []);

  const renameGymProfile = useCallback((gymId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      gymProfiles: prev.gymProfiles.map((g) => (g.id === gymId ? { ...g, name: trimmed } : g)),
    }));
  }, []);

  const deleteGymProfile = useCallback((gymId: string) => {
    setState((prev) => {
      if (prev.gymProfiles.length <= 1) return prev;
      const nextProfiles = prev.gymProfiles.filter((g) => g.id !== gymId);
      const nextActive =
        prev.activeGymId === gymId ? nextProfiles[0].id : prev.activeGymId;
      return {
        ...prev,
        gymProfiles: nextProfiles,
        activeGymId: nextActive,
      };
    });
  }, []);

  const addCustomExercise = useCallback(
    (input: {
      name: string;
      equipment: EquipmentType;
      muscleGroups: MuscleGroup[];
      splitTags: Exclude<SplitDay, 'custom'>[];
    }): Exercise => {
      const exercise: Exercise = {
        id: generateId('ex_custom'),
        name: input.name.trim(),
        equipment: input.equipment,
        category: 'strength',
        muscleGroups: input.muscleGroups,
        splitTags: input.splitTags,
        isBlocked: false,
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        exercises: [exercise, ...prev.exercises],
      }));
      return exercise;
    },
    []
  );

  const deleteCustomExercise = useCallback((exerciseId: string) => {
    setState((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((ex) => ex.id !== exerciseId),
      logs: prev.logs.filter((l) => l.exerciseId !== exerciseId),
    }));
  }, []);

  const skipExerciseToday = useCallback((exerciseId: string) => {
    const today = getTodayISO();
    setState((prev) => {
      const base = prev.skippedTodayDate === today ? prev.skippedTodayIds : [];
      if (base.includes(exerciseId)) return prev;
      return {
        ...prev,
        skippedTodayDate: today,
        skippedTodayIds: [...base, exerciseId],
      };
    });
  }, []);

  const markExerciseDoneToday = useCallback((exerciseId: string) => {
    const today = getTodayISO();
    setState((prev) => {
      const base = prev.skippedTodayDate === today ? prev.doneTodayIds : [];
      if (base.includes(exerciseId)) return prev;
      return {
        ...prev,
        skippedTodayDate: today,
        doneTodayIds: [...base, exerciseId],
      };
    });
  }, []);

  const resetTodaySession = useCallback(() => {
    setState((prev) => ({
      ...prev,
      skippedTodayDate: getTodayISO(),
      skippedTodayIds: [],
      doneTodayIds: [],
    }));
  }, []);

  const logWorkout = useCallback(
    (input: {
      exerciseId: string;
      date: string;
      sets: Omit<SetEntry, 'id'>[];
      note?: string;
      gymId?: string;
      splitLabel?: string;
    }): WorkoutLog => {
      const today = getTodayISO();
      let resolvedSplitLabel = input.splitLabel;
      if (!resolvedSplitLabel) {
        if (state.splitSystem === 'four_split' || state.splitSystem === 'five_split') {
          const days = state.customSplits[state.splitSystem];
          const dayIdx = Math.max(
            0,
            days.findIndex((d) => d.id === state.selectedCustomSplitDayId)
          );
          resolvedSplitLabel = `Tag ${dayIdx + 1}`;
        } else {
          resolvedSplitLabel =
            SPLIT_META.find((m) => m.id === state.selectedSplit)?.label ?? 'Training';
        }
      }

      const newLog: WorkoutLog = {
        id: generateId('log'),
        exerciseId: input.exerciseId,
        date: input.date,
        createdAt: Date.now(),
        sets: input.sets.map((s, idx) => ({
          id: `${generateId('set')}_${idx}`,
          weight: Number(s.weight) || 0,
          reps: Math.max(1, Math.round(Number(s.reps) || 1)),
        })),
        note: input.note?.trim() || undefined,
        gymId: input.gymId ?? state.activeGymId,
        splitLabel: resolvedSplitLabel,
      };
      setState((prev) => {
        const doneBase = prev.skippedTodayDate === today ? prev.doneTodayIds : [];
        const nextDone =
          input.date === today && !doneBase.includes(input.exerciseId)
            ? [...doneBase, input.exerciseId]
            : doneBase;
        return {
          ...prev,
          logs: [newLog, ...prev.logs],
          skippedTodayDate: today,
          doneTodayIds: nextDone,
        };
      });
      return newLog;
    },
    [
      state.activeGymId,
      state.splitSystem,
      state.customSplits,
      state.selectedCustomSplitDayId,
      state.selectedSplit,
    ]
  );

  const updateLog = useCallback(
    (
      logId: string,
      input: {
        date: string;
        sets: Omit<SetEntry, 'id'>[];
      }
    ) => {
      setState((prev) => ({
        ...prev,
        logs: prev.logs.map((l) =>
          l.id === logId
            ? {
                ...l,
                date: input.date,
                sets: input.sets.map((s, idx) => ({
                  id: `${generateId('set')}_${idx}`,
                  weight: Number(s.weight) || 0,
                  reps: Math.max(1, Math.round(Number(s.reps) || 1)),
                })),
              }
            : l
        ),
      }));
    },
    []
  );

  const deleteLog = useCallback((logId: string) => {
    setState((prev) => ({
      ...prev,
      logs: prev.logs.filter((l) => l.id !== logId),
    }));
  }, []);

  const getStats = useCallback(
    (exerciseId: string, gymId?: string): ExerciseStats => {
      const defaultGymId = state.gymProfiles[0]?.id ?? 'gym_1';
      const scoped = gymId
        ? state.logs.filter((l) => (l.gymId ?? defaultGymId) === gymId)
        : state.logs;
      return calculateExerciseStats(scoped, exerciseId);
    },
    [state.logs, state.gymProfiles]
  );

  const getLogsForExercise = useCallback(
    (exerciseId: string, gymId?: string): WorkoutLog[] => {
      const defaultGymId = state.gymProfiles[0]?.id ?? 'gym_1';
      return state.logs
        .filter((l) => {
          if (l.exerciseId !== exerciseId) return false;
          if (gymId && (l.gymId ?? defaultGymId) !== gymId) return false;
          return true;
        })
        .sort((a, b) => {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
          return b.createdAt - a.createdAt;
        });
    },
    [state.logs, state.gymProfiles]
  );

  const exportBackupJson = useCallback(() => serializeBackup(state), [state]);

  const importBackupJson = useCallback((json: string): boolean => {
    const parsed = parseBackup(json);
    if (!parsed) return false;
    setState(parsed);
    return true;
  }, []);

  const seedDemoLogs = useCallback(() => {
    const daysAgo = (n: number) => {
      const d = new Date();
      d.setDate(d.getDate() - n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
    };

    const demo: WorkoutLog[] = [
      {
        id: generateId('demo'),
        exerciseId: 'horizontal-leg-press',
        date: daysAgo(5),
        createdAt: Date.now() - 5 * 86400000,
        splitLabel: 'Beine',
        sets: [
          { id: 'ds1', weight: 140, reps: 12 },
          { id: 'ds2', weight: 160, reps: 10 },
          { id: 'ds3', weight: 160, reps: 9 },
        ],
      },
      {
        id: generateId('demo'),
        exerciseId: 'bench-press',
        date: daysAgo(3),
        createdAt: Date.now() - 3 * 86400000,
        splitLabel: 'Push',
        sets: [
          { id: 'ds7', weight: 80, reps: 8 },
          { id: 'ds8', weight: 85, reps: 6 },
          { id: 'ds9', weight: 80, reps: 8 },
        ],
      },
      {
        id: generateId('demo'),
        exerciseId: 'lat-pulldown',
        date: daysAgo(4),
        createdAt: Date.now() - 4 * 86400000,
        splitLabel: 'Pull',
        sets: [
          { id: 'ds10', weight: 65, reps: 10 },
          { id: 'ds11', weight: 70, reps: 8 },
          { id: 'ds12', weight: 70, reps: 8 },
        ],
      },
      {
        id: generateId('demo'),
        exerciseId: 'leg-curl',
        date: daysAgo(5),
        createdAt: Date.now() - 5 * 86400000,
        splitLabel: 'Beine',
        sets: [
          { id: 'ds13', weight: 55, reps: 12 },
          { id: 'ds14', weight: 60, reps: 10 },
          { id: 'ds15', weight: 60, reps: 10 },
        ],
      },
      {
        id: generateId('demo'),
        exerciseId: 'cable-lateral-raise',
        date: daysAgo(3),
        createdAt: Date.now() - 3 * 86400000,
        splitLabel: 'Push',
        sets: [
          { id: 'ds16', weight: 10, reps: 15 },
          { id: 'ds17', weight: 10, reps: 14 },
          { id: 'ds18', weight: 10, reps: 12 },
        ],
      },
    ];

    setState((prev) => ({
      ...prev,
      logs: [...demo, ...prev.logs],
    }));
  }, []);

  const resetAllData = useCallback(() => {
    setState(createInitialState());
  }, []);

  const value: AppContextValue = {
    isReady,
    state,
    colors,
    activeGym,
    wheelPool,
    doneTodaySet,
    skippedTodaySet,
    setThemeMode,
    setAccentPalette,
    setSplitSystem,
    setSelectedSplit,
    setSelectedCustomSplitDayId,
    toggleCustomSplitDayMuscle,
    toggleCustomMuscle,
    toggleBlockedEquipment,
    toggleBlockedCategory,
    toggleExcludeDoneToday,
    setMaxExercisesPerMuscle,
    toggleExerciseBlocked,
    toggleExerciseAvailableInGym,
    setActiveGym,
    addGymProfile,
    renameGymProfile,
    deleteGymProfile,
    addCustomExercise,
    deleteCustomExercise,
    skipExerciseToday,
    markExerciseDoneToday,
    resetTodaySession,
    logWorkout,
    updateLog,
    deleteLog,
    getStats,
    getLogsForExercise,
    exportBackupJson,
    importBackupJson,
    seedDemoLogs,
    resetAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export function useTheme(): ThemeColors {
  return useApp().colors;
}
