import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  EquipmentType,
  Exercise,
  ExerciseStats,
  GymProfile,
  MuscleGroup,
  PersistedAppState,
  SetEntry,
  SplitDay,
  WorkoutLog,
} from '../types';
import {
  createInitialState,
  loadAppState,
  parseBackup,
  saveAppState,
  serializeBackup,
} from '../storage/appStorage';
import { calculateExerciseStats, generateId, getTodayISO } from '../utils/format';

interface AppContextValue {
  isReady: boolean;
  state: PersistedAppState;
  activeGym: GymProfile;
  wheelPool: Exercise[];
  doneTodaySet: Set<string>;
  skippedTodaySet: Set<string>;
  setSelectedSplit: (split: SplitDay) => void;
  toggleCustomMuscle: (muscle: MuscleGroup) => void;
  toggleBlockedEquipment: (equipment: EquipmentType) => void;
  toggleExcludeDoneToday: () => void;
  toggleExerciseBlocked: (exerciseId: string) => void;
  toggleExerciseAvailableInGym: (exerciseId: string) => void;
  setActiveGym: (gymId: string) => void;
  addGymProfile: (name: string) => void;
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
  }) => WorkoutLog;
  deleteLog: (logId: string) => void;
  getStats: (exerciseId: string) => ExerciseStats;
  getLogsForExercise: (exerciseId: string) => WorkoutLog[];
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

    return state.exercises.filter((ex) => {
      // Split or custom combo match
      if (state.selectedSplit === 'custom') {
        if (
          state.customMuscles.length > 0 &&
          !ex.muscleGroups.some((m) => state.customMuscles.includes(m))
        ) {
          return false;
        }
      } else {
        if (!ex.splitTags.includes(state.selectedSplit)) return false;
      }

      // Blocked manually or by equipment
      if (ex.isBlocked) return false;
      if (blockedEquip.has(ex.equipment)) return false;
      // Not available in active gym
      if (unavailable.has(ex.id)) return false;
      // Temporarily skipped today
      if (skippedTodaySet.has(ex.id)) return false;
      // Exclude already done today
      if (state.filters.excludeDoneToday && doneTodaySet.has(ex.id)) return false;

      return true;
    });
  }, [
    state.exercises,
    state.selectedSplit,
    state.customMuscles,
    state.filters.blockedEquipment,
    state.filters.excludeDoneToday,
    activeGym,
    skippedTodaySet,
    doneTodaySet,
  ]);

  const setSelectedSplit = useCallback((split: SplitDay) => {
    setState((prev) => ({ ...prev, selectedSplit: split }));
  }, []);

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

  const toggleExcludeDoneToday = useCallback(() => {
    setState((prev) => ({
      ...prev,
      filters: { ...prev.filters, excludeDoneToday: !prev.filters.excludeDoneToday },
    }));
  }, []);

  const toggleExerciseBlocked = useCallback((exerciseId: string) => {
    setState((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) =>
        ex.id === exerciseId ? { ...ex, isBlocked: !ex.isBlocked } : ex
      ),
    }));
  }, []);

  const toggleExerciseAvailableInGym = useCallback((exerciseId: string) => {
    setState((prev) => ({
      ...prev,
      gymProfiles: prev.gymProfiles.map((g) => {
        if (g.id !== prev.activeGymId) return g;
        const exists = g.unavailableExerciseIds.includes(exerciseId);
        return {
          ...g,
          unavailableExerciseIds: exists
            ? g.unavailableExerciseIds.filter((id) => id !== exerciseId)
            : [...g.unavailableExerciseIds, exerciseId],
        };
      }),
    }));
  }, []);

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
    }): WorkoutLog => {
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
      };
      const today = getTodayISO();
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
    []
  );

  const deleteLog = useCallback((logId: string) => {
    setState((prev) => ({
      ...prev,
      logs: prev.logs.filter((l) => l.id !== logId),
    }));
  }, []);

  const getStats = useCallback(
    (exerciseId: string): ExerciseStats => calculateExerciseStats(state.logs, exerciseId),
    [state.logs]
  );

  const getLogsForExercise = useCallback(
    (exerciseId: string): WorkoutLog[] =>
      state.logs
        .filter((l) => l.exerciseId === exerciseId)
        .sort((a, b) => {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
          return b.createdAt - a.createdAt;
        }),
    [state.logs]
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
        exerciseId: 'leg_press',
        date: daysAgo(5),
        createdAt: Date.now() - 5 * 86400000,
        sets: [
          { id: 'ds1', weight: 140, reps: 12 },
          { id: 'ds2', weight: 160, reps: 10 },
          { id: 'ds3', weight: 160, reps: 9 },
        ],
        note: 'Tiefe sauber halten, Knie nicht durchdrücken.',
      },
      {
        id: generateId('demo'),
        exerciseId: 'leg_press',
        date: daysAgo(12),
        createdAt: Date.now() - 12 * 86400000,
        sets: [
          { id: 'ds4', weight: 130, reps: 12 },
          { id: 'ds5', weight: 150, reps: 10 },
          { id: 'ds6', weight: 150, reps: 10 },
        ],
      },
      {
        id: generateId('demo'),
        exerciseId: 'chest_bench_barbell',
        date: daysAgo(3),
        createdAt: Date.now() - 3 * 86400000,
        sets: [
          { id: 'ds7', weight: 80, reps: 8 },
          { id: 'ds8', weight: 85, reps: 6 },
          { id: 'ds9', weight: 80, reps: 8 },
        ],
        note: 'Starker Tag, nächstes Mal 85 kg für 7–8!',
      },
      {
        id: generateId('demo'),
        exerciseId: 'back_lat_pulldown',
        date: daysAgo(4),
        createdAt: Date.now() - 4 * 86400000,
        sets: [
          { id: 'ds10', weight: 65, reps: 10 },
          { id: 'ds11', weight: 70, reps: 8 },
          { id: 'ds12', weight: 70, reps: 8 },
        ],
      },
      {
        id: generateId('demo'),
        exerciseId: 'leg_curl_seated',
        date: daysAgo(5),
        createdAt: Date.now() - 5 * 86400000,
        sets: [
          { id: 'ds13', weight: 55, reps: 12 },
          { id: 'ds14', weight: 60, reps: 10 },
          { id: 'ds15', weight: 60, reps: 10 },
        ],
      },
      {
        id: generateId('demo'),
        exerciseId: 'sh_lat_raise_cable',
        date: daysAgo(3),
        createdAt: Date.now() - 3 * 86400000,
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
    activeGym,
    wheelPool,
    doneTodaySet,
    skippedTodaySet,
    setSelectedSplit,
    toggleCustomMuscle,
    toggleBlockedEquipment,
    toggleExcludeDoneToday,
    toggleExerciseBlocked,
    toggleExerciseAvailableInGym,
    setActiveGym,
    addGymProfile,
    deleteGymProfile,
    addCustomExercise,
    deleteCustomExercise,
    skipExerciseToday,
    markExerciseDoneToday,
    resetTodaySession,
    logWorkout,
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
