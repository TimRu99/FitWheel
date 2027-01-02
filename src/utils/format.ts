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

export function formatShortDateDE(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function formatCompactDateDE(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}.${parts[1]}.${parts[0].slice(-2)}`;
}

/**
 * Parses either TT.MM.JJJJ or JJJJ-MM-TT and verifies it is a real calendar date.
 * Rejects invalid dates such as 31.02.2027 or 99.99.2027.
 */
export function parseDateDEOrISO(input: string): string | null {
  const trimmed = input.trim();
  let y: number;
  let m: number;
  let d: number;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const deMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);

  if (isoMatch) {
    y = Number(isoMatch[1]);
    m = Number(isoMatch[2]);
    d = Number(isoMatch[3]);
  } else if (deMatch) {
    d = Number(deMatch[1]);
    m = Number(deMatch[2]);
    y = Number(deMatch[3]);
  } else {
    return null;
  }

  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(y, m - 1, d);
  if (check.getFullYear() !== y || check.getMonth() !== m - 1 || check.getDate() !== d) {
    return null;
  }

  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function formatRelativeDateDE(iso: string): string {
  const todayISO = getTodayISO();
  if (iso === todayISO) return formatDateDE(iso);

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
  if (weight === 0) return 'BW';
  return Number.isInteger(weight) ? `${weight} kg` : `${weight.toFixed(1).replace('.', ',')} kg`;
}

export function summarizeSets(sets: SetEntry[]): string {
  if (sets.length === 0) return 'Keine Sätze';

  const first = sets[0];
  const allSame = sets.every((s) => s.weight === first.weight && s.reps === first.reps);
  if (allSame) {
    const w = first.weight > 0 ? ` · ${formatWeight(first.weight)}` : ' · BW';
    return `${sets.length} × ${first.reps}${w}`;
  }

  const maxW = Math.max(...sets.map((s) => s.weight));
  if (maxW > 0) {
    return `${sets.length} Sätze · max. ${formatWeight(maxW)}`;
  }
  const maxReps = Math.max(...sets.map((s) => s.reps));
  return `${sets.length} Sätze · max. ${maxReps} Wdh.`;
}

export function getSetVolume(set: SetEntry): number {
  return (set.weight > 0 ? set.weight : 1) * set.reps;
}

export function getLogVolume(log: WorkoutLog): number {
  return log.sets.reduce((acc, s) => acc + s.weight * s.reps, 0);
}

/**
 * Returns IDs of logs that achieved a genuine new Personal Record:
 * - Requires at least 2 sessions for an exercise (the 1st session is a baseline, not a PR).
 * - Walks chronologically oldest -> newest and marks a log as PR only when it strictly beats
 *   the previous best weight (or previous max reps for bodyweight-only logs).
 */
export function computePRLogIds(logs: WorkoutLog[]): Set<string> {
  const byExercise = new Map<string, WorkoutLog[]>();
  for (const log of logs) {
    const arr = byExercise.get(log.exerciseId);
    if (arr) arr.push(log);
    else byExercise.set(log.exerciseId, [log]);
  }

  const prIds = new Set<string>();

  for (const exLogs of byExercise.values()) {
    if (exLogs.length < 2) continue;

    // Sort oldest -> newest
    const chrono = [...exLogs].sort((a, b) => {
      const cmp = a.date.localeCompare(b.date);
      return cmp !== 0 ? cmp : a.createdAt - b.createdAt;
    });

    let bestWeight = Math.max(0, ...chrono[0].sets.map((s) => s.weight));
    let bestBwReps =
      bestWeight === 0 ? Math.max(0, ...chrono[0].sets.map((s) => s.reps)) : 0;

    for (let i = 1; i < chrono.length; i++) {
      const log = chrono[i];
      const topW = Math.max(0, ...log.sets.map((s) => s.weight));
      const topReps = Math.max(0, ...log.sets.map((s) => s.reps));

      if (topW > 0) {
        if (topW > bestWeight) {
          bestWeight = topW;
          prIds.add(log.id);
        }
      } else if (bestWeight === 0 && topReps > bestBwReps) {
        bestBwReps = topReps;
        prIds.add(log.id);
      }
    }
  }

  return prIds;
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
      lastLogIsPR: false,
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

  const prIds = computePRLogIds(exerciseLogs);

  return {
    lastLog: exerciseLogs[0],
    lastLogIsPR: prIds.has(exerciseLogs[0].id),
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
