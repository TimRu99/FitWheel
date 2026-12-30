import { ExerciseStats, SetEntry, WorkoutLog } from '../types';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateDE(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function formatRelativeDateDE(iso: string): string {
  const todayISO = getTodayISO();
  if (iso === todayISO) return 'Heute';

  const [ty, tm, td] = todayISO.split('-').map(Number);
  const [y, m, d] = iso.split('-').map(Number);
  const today = new Date(ty, tm - 1, td);
  const target = new Date(y, m - 1, d);
  const diffDays = Math.round((today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 1) return 'Gestern';
  if (diffDays > 1 && diffDays < 7) return `Vor ${diffDays} Tagen`;
  if (diffDays >= 7 && diffDays < 14) return 'Vor 1 Woche';
  if (diffDays >= 14 && diffDays < 30) return `Vor ${Math.floor(diffDays / 7)} Wochen`;
  if (diffDays >= 30 && diffDays < 60) return 'Vor 1 Monat';
  if (diffDays >= 60) return `Vor ${Math.floor(diffDays / 30)} Monaten`;
  return formatDateDE(iso);
}

export function formatWeight(weight: number): string {
  if (weight === 0) return 'KG';
  return Number.isInteger(weight) ? `${weight} kg` : `${weight.toFixed(1).replace('.', ',')} kg`;
}

export function summarizeSets(sets: SetEntry[]): string {
  if (sets.length === 0) return 'Keine Sätze';

  // If all sets have identical weight & reps, show compact e.g. "3 × 10 @ 100 kg"
  const first = sets[0];
  const allSame = sets.every((s) => s.weight === first.weight && s.reps === first.reps);
  if (allSame) {
    const w = first.weight > 0 ? ` @ ${formatWeight(first.weight)}` : ' (Eigengewicht)';
    return `${sets.length} × ${first.reps}${w}`;
  }

  // Otherwise show top weight and reps range
  const maxW = Math.max(...sets.map((s) => s.weight));
  const repsList = sets.map((s) => s.reps).join('/');
  const wText = maxW > 0 ? ` bis ${formatWeight(maxW)}` : '';
  return `${sets.length} Sätze (${repsList} Wdh.)${wText}`;
}

export function getSetVolume(set: SetEntry): number {
  return (set.weight > 0 ? set.weight : 1) * set.reps;
}

export function getLogVolume(log: WorkoutLog): number {
  return log.sets.reduce((acc, s) => acc + s.weight * s.reps, 0);
}

export function calculateExerciseStats(logs: WorkoutLog[], exerciseId: string): ExerciseStats {
  const exerciseLogs = logs
    .filter((l) => l.exerciseId === exerciseId)
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt - a.createdAt;
    });

  if (exerciseLogs.length === 0) {
    return {
      lastLog: null,
      totalSessions: 0,
      bestWeight: 0,
      bestVolumeSet: null,
      bestSessionVolume: 0,
    };
  }

  let bestWeight = 0;
  let bestVolumeSet: { weight: number; reps: number } | null = null;
  let bestSetVol = 0;
  let bestSessionVolume = 0;

  for (const log of exerciseLogs) {
    const sessionVol = getLogVolume(log);
    if (sessionVol > bestSessionVolume) bestSessionVolume = sessionVol;
    for (const s of log.sets) {
      if (s.weight > bestWeight) bestWeight = s.weight;
      const sv = getSetVolume(s);
      if (sv > bestSetVol) {
        bestSetVol = sv;
        bestVolumeSet = { weight: s.weight, reps: s.reps };
      }
    }
  }

  return {
    lastLog: exerciseLogs[0],
    totalSessions: exerciseLogs.length,
    bestWeight,
    bestVolumeSet,
    bestSessionVolume,
  };
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function truncateLabel(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trimEnd()}…`;
}
