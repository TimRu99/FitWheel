import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_CUSTOM_SPLITS,
  DEFAULT_EXERCISES,
  DEFAULT_GYM_PROFILES,
} from '../data/defaultExercises';
import { PersistedAppState } from '../types';
import { getTodayISO } from '../utils/format';

const STORAGE_KEY = '@fitwheel_state_v4';
const LEGACY_STORAGE_KEY_V3 = '@fitwheel_state_v3';

export function createInitialState(): PersistedAppState {
  return {
    version: 4,
    exercises: DEFAULT_EXERCISES,
    logs: [],
    gymProfiles: DEFAULT_GYM_PROFILES,
    activeGymId: DEFAULT_GYM_PROFILES[0].id,
    filters: {
      blockedEquipment: [],
      blockedCategories: ['stretching', 'cardio'],
      excludeDoneToday: true,
      maxExercisesPerMuscle: 2,
    },
    theme: {
      mode: 'dark',
      accent: 'cyan',
    },
    splitSystem: 'ppl',
    selectedSplit: 'legs',
    customSplits: {
      four_split: DEFAULT_CUSTOM_SPLITS.four_split.map((d) => ({ ...d, muscles: [...d.muscles] })),
      five_split: DEFAULT_CUSTOM_SPLITS.five_split.map((d) => ({ ...d, muscles: [...d.muscles] })),
    },
    selectedCustomSplitDayId: '4_1',
    customMuscles: ['chest', 'biceps'],
    skippedTodayDate: getTodayISO(),
    skippedTodayIds: [],
    doneTodayIds: [],
  };
}

export async function loadAppState(): Promise<PersistedAppState> {
  try {
    let raw = await AsyncStorage.getItem(STORAGE_KEY);

    if (!raw) {
      const legacy = await AsyncStorage.getItem(LEGACY_STORAGE_KEY_V3);
      if (legacy) {
        raw = legacy;
      }
    }

    if (!raw) return createInitialState();

    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const fallback = createInitialState();
    const today = getTodayISO();
    const sameDay = parsed.skippedTodayDate === today;

    // Always refresh built-in catalog metadata from DEFAULT_EXERCISES while preserving user blocks & custom exercises
    let exercises = fallback.exercises;
    if (Array.isArray(parsed.exercises)) {
      const blockedIds = new Set(
        parsed.exercises.filter((e) => e.isBlocked).map((e) => e.id)
      );
      const customOnes = parsed.exercises.filter((e) => e.isCustom);
      const refreshedBuiltins = fallback.exercises.map((ex) =>
        blockedIds.has(ex.id) ? { ...ex, isBlocked: true } : ex
      );
      exercises = [...customOnes, ...refreshedBuiltins];
    }

    return {
      version: 4,
      exercises,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      gymProfiles:
        Array.isArray(parsed.gymProfiles) && parsed.gymProfiles.length > 0
          ? parsed.gymProfiles
          : fallback.gymProfiles,
      activeGymId:
        parsed.activeGymId &&
        Array.isArray(parsed.gymProfiles) &&
        parsed.gymProfiles.some((g) => g.id === parsed.activeGymId)
          ? parsed.activeGymId
          : (parsed.gymProfiles?.[0]?.id ?? fallback.activeGymId),
      filters: {
        blockedEquipment: Array.isArray(parsed.filters?.blockedEquipment)
          ? parsed.filters.blockedEquipment
          : [],
        blockedCategories: Array.isArray(parsed.filters?.blockedCategories)
          ? parsed.filters.blockedCategories
          : fallback.filters.blockedCategories,
        excludeDoneToday:
          typeof parsed.filters?.excludeDoneToday === 'boolean'
            ? parsed.filters.excludeDoneToday
            : true,
        maxExercisesPerMuscle:
          typeof parsed.filters?.maxExercisesPerMuscle === 'number'
            ? parsed.filters.maxExercisesPerMuscle
            : 2,
      },
      theme: {
        mode: parsed.theme?.mode === 'light' ? 'light' : 'dark',
        accent: parsed.theme?.accent ?? 'cyan',
      },
      splitSystem: parsed.splitSystem ?? fallback.splitSystem,
      selectedSplit: parsed.selectedSplit ?? fallback.selectedSplit,
      customSplits: {
        four_split:
          Array.isArray(parsed.customSplits?.four_split) &&
          parsed.customSplits.four_split.length === 4
            ? parsed.customSplits.four_split
            : fallback.customSplits.four_split,
        five_split:
          Array.isArray(parsed.customSplits?.five_split) &&
          parsed.customSplits.five_split.length === 5
            ? parsed.customSplits.five_split
            : fallback.customSplits.five_split,
      },
      selectedCustomSplitDayId:
        parsed.selectedCustomSplitDayId ?? fallback.selectedCustomSplitDayId,
      customMuscles:
        Array.isArray(parsed.customMuscles) && parsed.customMuscles.length > 0
          ? parsed.customMuscles
          : fallback.customMuscles,
      skippedTodayDate: today,
      skippedTodayIds: sameDay && Array.isArray(parsed.skippedTodayIds) ? parsed.skippedTodayIds : [],
      doneTodayIds: sameDay && Array.isArray(parsed.doneTodayIds) ? parsed.doneTodayIds : [],
    };
  } catch (err) {
    console.warn('FitWheel: Failed to load state, using defaults', err);
    return createInitialState();
  }
}

export async function saveAppState(state: PersistedAppState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('FitWheel: Failed to save state', err);
  }
}

export function serializeBackup(state: PersistedAppState): string {
  return JSON.stringify(
    {
      app: 'Gym Randomizer',
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2
  );
}

export function parseBackup(jsonString: string): PersistedAppState | null {
  try {
    const parsed = JSON.parse(jsonString);
    const isKnownApp = parsed?.app === 'Gym Randomizer' || parsed?.app === 'FitWheel';
    const data = isKnownApp && parsed?.data ? parsed.data : parsed;
    if (!data || !Array.isArray(data.exercises) || !Array.isArray(data.logs)) {
      return null;
    }
    const fallback = createInitialState();
    return {
      ...fallback,
      ...data,
      version: 4,
      gymProfiles:
        Array.isArray(data.gymProfiles) && data.gymProfiles.length > 0
          ? data.gymProfiles
          : fallback.gymProfiles,
      activeGymId: data.activeGymId ?? fallback.activeGymId,
      theme: {
        mode: data.theme?.mode === 'light' ? 'light' : 'dark',
        accent: data.theme?.accent ?? 'cyan',
      },
      splitSystem: data.splitSystem ?? fallback.splitSystem,
      filters: {
        blockedEquipment: Array.isArray(data.filters?.blockedEquipment)
          ? data.filters.blockedEquipment
          : [],
        blockedCategories: Array.isArray(data.filters?.blockedCategories)
          ? data.filters.blockedCategories
          : fallback.filters.blockedCategories,
        excludeDoneToday:
          typeof data.filters?.excludeDoneToday === 'boolean'
            ? data.filters.excludeDoneToday
            : true,
        maxExercisesPerMuscle:
          typeof data.filters?.maxExercisesPerMuscle === 'number'
            ? data.filters.maxExercisesPerMuscle
            : 2,
      },
    };
  } catch {
    return null;
  }
}
