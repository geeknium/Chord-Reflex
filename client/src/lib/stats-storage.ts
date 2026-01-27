import { ChordType } from "./music-logic";

export interface ChordAttempt {
  root: string;
  type: ChordType;
  inversion: string;
  correct: boolean;
  timestamp: number;
}

export interface SessionRecord {
  date: number;
  totalChords: number;
  correctChords: number;
  accuracy: number;
  timeSeconds: number;
}

export interface StatsData {
  attempts: ChordAttempt[];
  sessions: SessionRecord[];
  version: number;
}

const STATS_KEY = "chord-trainer-stats";
const CURRENT_VERSION = 1;

export function loadStats(): StatsData {
  const saved = localStorage.getItem(STATS_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed.version === CURRENT_VERSION) {
        return parsed;
      }
    } catch (e) {
      console.error("Failed to parse stats:", e);
    }
  }
  return { attempts: [], sessions: [], version: CURRENT_VERSION };
}

export function saveStats(stats: StatsData): void {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}

export function recordAttempt(attempt: ChordAttempt): void {
  const stats = loadStats();
  stats.attempts.push(attempt);
  saveStats(stats);
}

export function recordSession(session: SessionRecord): void {
  const stats = loadStats();
  stats.sessions.push(session);
  saveStats(stats);
}

export function resetStats(): void {
  localStorage.removeItem(STATS_KEY);
}

export function exportStats(): string {
  const stats = loadStats();
  return JSON.stringify(stats, null, 2);
}

export function importStats(jsonString: string): boolean {
  try {
    const parsed = JSON.parse(jsonString);
    if (parsed.attempts && parsed.sessions) {
      parsed.version = CURRENT_VERSION;
      saveStats(parsed);
      return true;
    }
    return false;
  } catch (e) {
    console.error("Failed to import stats:", e);
    return false;
  }
}

export interface WeakChord {
  root: string;
  type: ChordType;
  inversion: string;
  attempts: number;
  correct: number;
  accuracy: number;
}

export function getWeakChords(minAttempts: number = 5, maxAccuracy: number = 70): WeakChord[] {
  const stats = loadStats();
  const chordMap = new Map<string, { attempts: number; correct: number }>();

  for (const attempt of stats.attempts) {
    const key = `${attempt.root}|${attempt.type}|${attempt.inversion}`;
    const existing = chordMap.get(key) || { attempts: 0, correct: 0 };
    existing.attempts++;
    if (attempt.correct) existing.correct++;
    chordMap.set(key, existing);
  }

  const weakChords: WeakChord[] = [];
  for (const [key, data] of Array.from(chordMap.entries())) {
    if (data.attempts >= minAttempts) {
      const [root, type, inversion] = key.split("|");
      const accuracy = Math.round((data.correct / data.attempts) * 100);
      if (accuracy <= maxAccuracy) {
        weakChords.push({
          root,
          type: type as ChordType,
          inversion,
          attempts: data.attempts,
          correct: data.correct,
          accuracy,
        });
      }
    }
  }

  return weakChords.sort((a, b) => a.accuracy - b.accuracy);
}

export function getRecentSessions(limit: number = 20): SessionRecord[] {
  const stats = loadStats();
  return stats.sessions.slice(-limit);
}

export function getTotalStats(): { totalAttempts: number; totalCorrect: number; overallAccuracy: number } {
  const stats = loadStats();
  const totalAttempts = stats.attempts.length;
  const totalCorrect = stats.attempts.filter(a => a.correct).length;
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
  return { totalAttempts, totalCorrect, overallAccuracy };
}
