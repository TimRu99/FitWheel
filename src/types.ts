export type ThemeMode = 'dark' | 'light';

export type AccentPaletteId = 'lime' | 'cyan' | 'orange' | 'crimson' | 'violet';

export type SplitSystemId =
  | 'ppl'
  | 'upper_lower'
  | 'full'
  | 'four_split'
  | 'five_split'
  | 'custom';

export type SplitDay =
  | 'push'
  | 'pull'
  | 'legs'
  | 'upper'
  | 'lower'
  | 'full'
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'core'
  | 'chest_triceps'
  | 'back_biceps'
  | 'shoulders_core'
  | 'custom';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'biceps'
  | 'triceps'
  | 'core';

export type EquipmentType =
  | 'machine'
  | 'smith'
  | 'cable'
  | 'barbell'
  | 'dumbbell'
  | 'ez_bar'
  | 'kettlebell'
  | 'bodyweight'
  | 'bands'
  | 'other';

export type ExerciseCategory = 'strength' | 'stretching' | 'cardio';

export interface Exercise {
  id: string;
  name: string;
  muscleGroups: MuscleGroup[];
  splitTags: Exclude<SplitDay, 'custom'>[];
  equipment: EquipmentType;
  category?: ExerciseCategory;
  isBlocked: boolean;
  isCustom?: boolean;
  imageStart?: string;
  imagePeak?: string;
  instructions?: string[];
  notes?: string;
}

export interface SetEntry {
  id: string;
  weight: number;
  reps: number;
}

export interface WorkoutLog {
  id: string;
  exerciseId: string;
  date: string; // ISO YYYY-MM-DD
  createdAt: number;
  sets: SetEntry[];
  note?: string;
  gymId?: string;
  splitLabel?: string;
}

export interface GymProfile {
  id: string;
  name: string;
  /** Exercise IDs explicitly disabled (machine not available) in this gym */
  unavailableExerciseIds: string[];
}

export interface FilterSettings {
  /** Equipment types globally blocked from the wheel */
  blockedEquipment: EquipmentType[];
  /** Exercise categories globally blocked from the wheel */
  blockedCategories: ExerciseCategory[];
  /** Exclude exercises already done today from the wheel */
  excludeDoneToday: boolean;
  /** Max exercises per primary muscle group per day (0 = no limit) */
  maxExercisesPerMuscle: number;
}

export interface ThemePreferences {
  mode: ThemeMode;
  accent: AccentPaletteId;
}

export interface CustomSplitDayConfig {
  id: string;
  muscles: MuscleGroup[];
}

export interface PersistedAppState {
  version: number;
  exercises: Exercise[];
  logs: WorkoutLog[];
  gymProfiles: GymProfile[];
  activeGymId: string;
  filters: FilterSettings;
  theme: ThemePreferences;
  splitSystem: SplitSystemId;
  selectedSplit: SplitDay;
  /** Editable day configurations for 4er-Split and 5er-Split */
  customSplits: {
    four_split: CustomSplitDayConfig[];
    five_split: CustomSplitDayConfig[];
  };
  /** Selected day index when using four_split or five_split */
  selectedCustomSplitDayId: string;
  customMuscles: MuscleGroup[];
  /** Exercise IDs temporarily skipped for today (e.g. machine occupied) */
  skippedTodayDate: string;
  skippedTodayIds: string[];
  /** Exercise IDs marked done today (in addition to logged today) */
  doneTodayIds: string[];
}

export interface ExerciseStats {
  lastLog: WorkoutLog | null;
  lastLogIsPR: boolean;
  totalSessions: number;
  bestWeight: number;
  bestVolumeSet: { weight: number; reps: number } | null;
  bestSessionVolume: number;
}
