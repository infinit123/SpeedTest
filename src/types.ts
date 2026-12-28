export type ViewId = 'antrenament' | 'progres' | 'ergonomie';

export type TestMode = 'timp' | 'cuvinte';
export type TimeOption = 15 | 30 | 60 | 120;
export type WordCountOption = 10 | 25 | 50 | 100;
export type ThemeMode = 'dark' | 'light';

export interface TimelineSample {
  second: number;
  cpm: number;
  raw: number;
  errors: number;
}

export interface TestResult {
  id: string;
  timestamp: number;
  mode: TestMode;
  value: number; // seconds or word count
  punctuation: boolean;
  numbers: boolean;
  weakKeysMode: boolean;
  cpm: number; // Net words per minute (correctChars / 5 / minutes)
  raw: number; // Raw words per minute (totalTyped / 5 / minutes)
  accuracy: number; // 0..100
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  durationSeconds: number;
  timeline: TimelineSample[];
  keyErrors: Record<string, number>;
  keyHits: Record<string, number>;
}

export interface KeyStat {
  hits: number;
  errors: number;
}

export type KeyStatsMap = Record<string, KeyStat>;

export interface UserSettings {
  theme: ThemeMode;
  dailyGoal: number; // tests per day
  showKeyboard: boolean;
  mode: TestMode;
  timeOption: TimeOption;
  wordCountOption: WordCountOption;
  punctuation: boolean;
  numbers: boolean;
  weakKeysMode: boolean;
}

export interface KeyboardFingerId {
  id:
    | 'l-pinky'
    | 'l-ring'
    | 'l-middle'
    | 'l-index'
    | 'thumb'
    | 'r-index'
    | 'r-middle'
    | 'r-ring'
    | 'r-pinky';
}

export type FingerId = KeyboardFingerId['id'];
