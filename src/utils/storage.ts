import type { KeyStatsMap, TestResult, UserSettings } from '../types';

const HISTORY_KEY = 'tastarapida_history_v1';
const SETTINGS_KEY = 'tastarapida_settings_v1';
const KEY_STATS_KEY = 'tastarapida_keystats_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  dailyGoal: 5,
  showKeyboard: true,
  mode: 'timp',
  timeOption: 30,
  wordCountOption: 25,
  punctuation: false,
  numbers: false,
  weakKeysMode: false,
};

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      dailyGoal:
        typeof parsed.dailyGoal === 'number' && parsed.dailyGoal >= 1 && parsed.dailyGoal <= 50
          ? Math.round(parsed.dailyGoal)
          : DEFAULT_SETTINGS.dailyGoal,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors in restricted storage modes
  }
}

export function loadHistory(): TestResult[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(results: TestResult[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(results));
  } catch {
    // Ignore quota errors
  }
}

export function loadKeyStats(): KeyStatsMap {
  try {
    const raw = localStorage.getItem(KEY_STATS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as KeyStatsMap) : {};
  } catch {
    return {};
  }
}

export function saveKeyStats(stats: KeyStatsMap): void {
  try {
    localStorage.setItem(KEY_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore quota errors
  }
}

export function mergeKeyStats(
  current: KeyStatsMap,
  hits: Record<string, number>,
  errors: Record<string, number>,
): KeyStatsMap {
  const next: KeyStatsMap = { ...current };
  const keys = new Set([...Object.keys(hits), ...Object.keys(errors)]);
  keys.forEach((key) => {
    const existing = next[key] || { hits: 0, errors: 0 };
    next[key] = {
      hits: existing.hits + (hits[key] || 0),
      errors: existing.errors + (errors[key] || 0),
    };
  });
  return next;
}

export function getTopWeakKeys(stats: KeyStatsMap, limit = 6): string[] {
  return Object.entries(stats)
    .filter(([k, v]) => /^[a-z]$/.test(k) && v.errors > 0 && v.hits + v.errors >= 3)
    .map(([key, v]) => ({
      key,
      rate: v.errors / (v.hits + v.errors),
      errors: v.errors,
    }))
    .sort((a, b) => b.rate - a.rate || b.errors - a.errors)
    .slice(0, limit)
    .map((item) => item.key);
}

export function computeTodayCount(history: TestResult[]): number {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  return history.filter((item) => {
    const dt = new Date(item.timestamp);
    return dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d;
  }).length;
}

export function computeTodayMinutes(history: TestResult[]): number {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  const totalSeconds = history
    .filter((item) => {
      const dt = new Date(item.timestamp);
      return dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d;
    })
    .reduce((acc, item) => acc + item.durationSeconds, 0);
  return Math.round(totalSeconds / 60);
}

export function computeStreak(history: TestResult[]): number {
  if (history.length === 0) return 0;
  const days = new Set<string>();
  history.forEach((item) => {
    const dt = new Date(item.timestamp);
    days.add(`${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`);
  });

  const cursor = new Date();
  const todayKey = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
  if (!days.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    const yesterdayKey = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
    if (!days.has(yesterdayKey)) return 0;
  }

  let streak = 0;
  while (true) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
    if (days.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function formatShortDate(timestamp: number): string {
  const dt = new Date(timestamp);
  return dt.toLocaleDateString('ro-RO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function clearAllStorage(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(KEY_STATS_KEY);
  } catch {
    // Ignore
  }
}
