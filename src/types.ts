export type SplitDay =
  | 'push'
  | 'pull'
  | 'legs'
  | 'upper'
  | 'lower'
  | 'full'
  | 'arms'
  | 'core'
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
  | 'cable'
  | 'barbell'
  | 'dumbbell'
  | 'bodyweight'
  | 'other';

export interface Exercise {
  id: string;
  name: string;
  muscleGroups: MuscleGroup[];
  splitTags: Exclude<SplitDay, 'custom'>[];
  equipment: EquipmentType;
  isBlocked: boolean;
  isCustom?: boolean;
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
  /** Exclude exercises already done today from the wheel */
  excludeDoneToday: boolean;
}

export interface PersistedAppState {
  version: number;
  exercises: Exercise[];
  logs: WorkoutLog[];
  gymProfiles: GymProfile[];
  activeGymId: string;
  filters: FilterSettings;
  selectedSplit: SplitDay;
  customMuscles: MuscleGroup[];
  /** Exercise IDs temporarily skipped for today (e.g. machine occupied) */
  skippedTodayDate: string;
  skippedTodayIds: string[];
  /** Exercise IDs marked done today (in addition to logged today) */
  doneTodayIds: string[];
}

export interface ExerciseStats {
  lastLog: WorkoutLog | null;
  totalSessions: number;
  bestWeight: number;
  bestVolumeSet: { weight: number; reps: number } | null;
  bestSessionVolume: number;
}
