import { ImageSourcePropType } from 'react-native';
import {
  EquipmentType,
  Exercise,
  ExerciseCategory,
  GymProfile,
  MuscleGroup,
  SplitDay,
  SplitSystemId,
} from '../types';
import repdbExercises from './repdbExercises.json';
import { LOCAL_EXERCISE_IMAGES } from './customExerciseImages';
import { STUDIO_PACK_EXERCISES } from './studioPackExercises';

export const REPDB_IMAGE_BASE =
  'https://cdn.jsdelivr.net/gh/RepDB/exercise-dataset@main/';

export function getExerciseImageUrl(relativePath?: string): string | null {
  if (!relativePath || relativePath.startsWith('local:')) return null;
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath;
  }
  return `${REPDB_IMAGE_BASE}${relativePath}`;
}

export function getExerciseImageSource(relativePath?: string): ImageSourcePropType | null {
  if (!relativePath) return null;
  if (relativePath.startsWith('local:')) {
    return LOCAL_EXERCISE_IMAGES[relativePath] ?? null;
  }
  const url = getExerciseImageUrl(relativePath);
  return url ? { uri: url } : null;
}

export interface SplitMetaItem {
  id: SplitDay;
  label: string;
  short: string;
  /** MaterialCommunityIcons icon name */
  mciIcon: string;
}

export const SPLIT_META: SplitMetaItem[] = [
  { id: 'push', label: 'Push', short: 'Push', mciIcon: 'dumbbell' },
  { id: 'pull', label: 'Pull', short: 'Pull', mciIcon: 'weight-lifter' },
  { id: 'legs', label: 'Beine', short: 'Beine', mciIcon: 'run-fast' },
  { id: 'upper', label: 'Oberkörper', short: 'OK', mciIcon: 'arm-flex' },
  { id: 'lower', label: 'Unterkörper', short: 'UK', mciIcon: 'human-handsdown' },
  { id: 'full', label: 'Ganzkörper', short: 'GK', mciIcon: 'fire' },
  { id: 'chest', label: 'Brust', short: 'Brust', mciIcon: 'shield' },
  { id: 'back', label: 'Rücken', short: 'Rücken', mciIcon: 'human-male' },
  { id: 'shoulders', label: 'Schultern', short: 'Schult.', mciIcon: 'arrow-up-bold-circle-outline' },
  { id: 'arms', label: 'Arme', short: 'Arme', mciIcon: 'arm-flex-outline' },
  { id: 'core', label: 'Core', short: 'Core', mciIcon: 'target' },
  { id: 'chest_triceps', label: 'Brust & Tri', short: 'Br/Tri', mciIcon: 'dumbbell' },
  { id: 'back_biceps', label: 'Rücken & Bi', short: 'Rü/Bi', mciIcon: 'arm-flex' },
  { id: 'shoulders_core', label: 'Schulter & Core', short: 'Sch/Co', mciIcon: 'lightning-bolt' },
  { id: 'custom', label: 'Eigene Kombi', short: 'Kombi', mciIcon: 'tune-variant' },
];

export interface SplitSystemMeta {
  id: SplitSystemId;
  label: string;
  description: string;
  days: SplitDay[];
}

export const SPLIT_SYSTEMS: SplitSystemMeta[] = [
  {
    id: 'ppl',
    label: 'Push / Pull / Beine',
    description: 'Klassischer 3er-Split',
    days: ['push', 'pull', 'legs'],
  },
  {
    id: 'upper_lower',
    label: 'Ober- / Unterkörper',
    description: '2–4 Trainingstage pro Woche',
    days: ['upper', 'lower'],
  },
  {
    id: 'four_split',
    label: '4er-Split',
    description: '4 frei anpassbare Tage',
    days: ['chest_triceps', 'back_biceps', 'shoulders_core', 'legs'],
  },
  {
    id: 'five_split',
    label: '5er-Split',
    description: '5 frei anpassbare Tage',
    days: ['chest', 'back', 'shoulders', 'arms', 'legs'],
  },
  {
    id: 'full',
    label: 'Ganzkörper',
    description: 'Kompletter Mix',
    days: ['full', 'core'],
  },
  {
    id: 'custom',
    label: 'Eigene Kombi',
    description: 'Muskeln frei mischen',
    days: ['custom'],
  },
];

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Brust',
  back: 'Rücken',
  shoulders: 'Schultern',
  quads: 'Quads',
  hamstrings: 'Beinbizeps',
  glutes: 'Po',
  calves: 'Waden',
  biceps: 'Bizeps',
  triceps: 'Trizeps',
  core: 'Bauch / Core',
};

export const ALL_MUSCLES: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'biceps',
  'triceps',
  'core',
];

export const DEFAULT_CUSTOM_SPLITS = {
  four_split: [
    { id: '4_1', muscles: ['chest', 'triceps'] as MuscleGroup[] },
    { id: '4_2', muscles: ['back', 'biceps'] as MuscleGroup[] },
    { id: '4_3', muscles: ['shoulders', 'core'] as MuscleGroup[] },
    { id: '4_4', muscles: ['quads', 'hamstrings', 'glutes', 'calves'] as MuscleGroup[] },
  ],
  five_split: [
    { id: '5_1', muscles: ['chest'] as MuscleGroup[] },
    { id: '5_2', muscles: ['back'] as MuscleGroup[] },
    { id: '5_3', muscles: ['shoulders'] as MuscleGroup[] },
    { id: '5_4', muscles: ['biceps', 'triceps'] as MuscleGroup[] },
    { id: '5_5', muscles: ['quads', 'hamstrings', 'glutes', 'calves'] as MuscleGroup[] },
  ],
};

const SHORT_MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Brust',
  back: 'Rücken',
  shoulders: 'Schulter',
  quads: 'Quads',
  hamstrings: 'Beinbiz.',
  glutes: 'Po',
  calves: 'Waden',
  biceps: 'Bi',
  triceps: 'Tri',
  core: 'Core',
};

export function formatCustomDayLabel(muscles: MuscleGroup[], fallback: string): string {
  if (muscles.length === 0) return fallback;
  const hasLegs = muscles.includes('quads') && muscles.includes('hamstrings');
  const hasArms =
    muscles.includes('biceps') && muscles.includes('triceps') && muscles.length === 2;
  if (hasArms) return 'Arme';
  if (hasLegs) {
    const extras = muscles.filter(
      (m) => m !== 'quads' && m !== 'hamstrings' && m !== 'glutes' && m !== 'calves'
    );
    if (extras.length === 0) return 'Beine';
    return `Beine & ${SHORT_MUSCLE_LABELS[extras[0]]}`;
  }
  if (muscles.length === 1) return MUSCLE_LABELS[muscles[0]];
  if (muscles.length === 2) {
    return `${SHORT_MUSCLE_LABELS[muscles[0]]} & ${SHORT_MUSCLE_LABELS[muscles[1]]}`;
  }
  return `${SHORT_MUSCLE_LABELS[muscles[0]]} +${muscles.length - 1}`;
}

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  machine: 'Maschine',
  smith: 'Multipresse',
  cable: 'Kabelzug',
  barbell: 'Langhantel',
  dumbbell: 'Kurzhantel',
  ez_bar: 'SZ-Stange',
  kettlebell: 'Kettlebell',
  bodyweight: 'Eigengewicht',
  bands: 'Bänder & Ringe',
  other: 'Sonstiges',
};

export const EQUIPMENT_ICONS: Record<EquipmentType, string> = {
  machine: 'hardware-chip-outline',
  smith: 'grid-outline',
  cable: 'swap-vertical-outline',
  barbell: 'barbell-outline',
  dumbbell: 'fitness-outline',
  ez_bar: 'pulse-outline',
  kettlebell: 'bowling-ball-outline',
  bodyweight: 'body-outline',
  bands: 'git-commit-outline',
  other: 'construct-outline',
};

export const ALL_EQUIPMENT: EquipmentType[] = [
  'machine',
  'smith',
  'cable',
  'barbell',
  'dumbbell',
  'ez_bar',
  'kettlebell',
  'bodyweight',
  'bands',
  'other',
];

export const CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  strength: 'Krafttraining',
  stretching: 'Stretching & Mobility',
  cardio: 'Cardio',
};

export const CATEGORY_ICONS: Record<ExerciseCategory, string> = {
  strength: 'barbell-outline',
  stretching: 'accessibility-outline',
  cardio: 'heart-outline',
};

export const ALL_CATEGORIES: ExerciseCategory[] = ['strength', 'stretching', 'cardio'];

export const DEFAULT_GYM_PROFILES: GymProfile[] = [
  {
    id: 'gym_1',
    name: 'Gym 1',
    unavailableExerciseIds: [],
  },
];

/** All 734 curated German exercises: 708 from RepDB (repdb.co) + 26 FitWheel Studio-Pack gym classics */
export const DEFAULT_EXERCISES: Exercise[] = [
  ...STUDIO_PACK_EXERCISES,
  ...(repdbExercises as Exercise[]),
].sort((a, b) => a.name.localeCompare(b.name, 'de'));
