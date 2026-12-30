import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_EXERCISES, DEFAULT_GYM_PROFILES } from '../data/defaultExercises';
import { PersistedAppState } from '../types';
import { getTodayISO } from '../utils/format';

const STORAGE_KEY = '@fitwheel_state_v1';

export function createInitialState(): PersistedAppState {
  return {
    version: 1,
    exercises: DEFAULT_EXERCISES,
    logs: [],
    gymProfiles: DEFAULT_GYM_PROFILES,
    activeGymId: DEFAULT_GYM_PROFILES[0].id,
    filters: {
      blockedEquipment: [],
      excludeDoneToday: true,
    },
    selectedSplit: 'legs',
    customMuscles: ['chest', 'biceps'],
    skippedTodayDate: getTodayISO(),
    skippedTodayIds: [],
    doneTodayIds: [],
  };
}

export async function loadAppState(): Promise<PersistedAppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();

    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const fallback = createInitialState();
    const today = getTodayISO();

    // Reset daily skips/done list automatically when a new day starts
    const sameDay = parsed.skippedTodayDate === today;

    return {
      version: 1,
      exercises:
        Array.isArray(parsed.exercises) && parsed.exercises.length > 0
          ? parsed.exercises
          : fallback.exercises,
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
        excludeDoneToday:
          typeof parsed.filters?.excludeDoneToday === 'boolean'
            ? parsed.filters.excludeDoneToday
            : true,
      },
      selectedSplit: parsed.selectedSplit ?? fallback.selectedSplit,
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
      app: 'FitWheel',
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
    const data = parsed?.app === 'FitWheel' && parsed?.data ? parsed.data : parsed;
    if (!data || !Array.isArray(data.exercises) || !Array.isArray(data.logs)) {
      return null;
    }
    const fallback = createInitialState();
    return {
      ...fallback,
      ...data,
      version: 1,
      gymProfiles:
        Array.isArray(data.gymProfiles) && data.gymProfiles.length > 0
          ? data.gymProfiles
          : fallback.gymProfiles,
      activeGymId: data.activeGymId ?? fallback.activeGymId,
      filters: {
        blockedEquipment: Array.isArray(data.filters?.blockedEquipment)
          ? data.filters.blockedEquipment
          : [],
        excludeDoneToday:
          typeof data.filters?.excludeDoneToday === 'boolean'
            ? data.filters.excludeDoneToday
            : true,
      },
    };
  } catch {
    return null;
  }
}
