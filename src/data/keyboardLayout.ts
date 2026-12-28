import type { FingerId } from '../types';

export interface FingerInfo {
  id: FingerId;
  label: string;
  shortLabel: string;
  hand: 'stanga' | 'dreapta' | 'ambele';
  cssVar: string;
  tip: string;
}

export const FINGER_INFO: Record<FingerId, FingerInfo> = {
  'l-pinky': {
    id: 'l-pinky',
    label: 'Deget mic stânga',
    shortLabel: 'Mic S',
    hand: 'stanga',
    cssVar: 'var(--finger-l-pinky)',
    tip: 'Rămâne pe tasta A și acoperă Q, Z, 1, Tab și Shift stânga.',
  },
  'l-ring': {
    id: 'l-ring',
    label: 'Inelar stânga',
    shortLabel: 'Inelar S',
    hand: 'stanga',
    cssVar: 'var(--finger-l-ring)',
    tip: 'Rămâne pe tasta S și urcă spre W sau coboară spre X și 2.',
  },
  'l-middle': {
    id: 'l-middle',
    label: 'Mijlociu stânga',
    shortLabel: 'Mijl. S',
    hand: 'stanga',
    cssVar: 'var(--finger-l-middle)',
    tip: 'Rămâne pe tasta D și apasă E, C și 3 cu mișcare verticală.',
  },
  'l-index': {
    id: 'l-index',
    label: 'Arătător stânga',
    shortLabel: 'Arăt. S',
    hand: 'stanga',
    cssVar: 'var(--finger-l-index)',
    tip: 'Ancorat pe marcajul tactil al tastei F; acoperă și R, T, G, V, B, 4, 5.',
  },
  thumb: {
    id: 'thumb',
    label: 'Degetele mari',
    shortLabel: 'Mare',
    hand: 'ambele',
    cssVar: 'var(--finger-thumb)',
    tip: 'Se odihnesc ușor pe bara de spațiu. Folosește degetul mare opus ultimei mâini active.',
  },
  'r-index': {
    id: 'r-index',
    label: 'Arătător dreapta',
    shortLabel: 'Arăt. D',
    hand: 'dreapta',
    cssVar: 'var(--finger-r-index)',
    tip: 'Ancorat pe marcajul tactil al tastei J; acoperă și Y, U, H, N, M, 6, 7.',
  },
  'r-middle': {
    id: 'r-middle',
    label: 'Mijlociu dreapta',
    shortLabel: 'Mijl. D',
    hand: 'dreapta',
    cssVar: 'var(--finger-r-middle)',
    tip: 'Rămâne pe tasta K și urcă spre I sau coboară spre virgula și 8.',
  },
  'r-ring': {
    id: 'r-ring',
    label: 'Inelar dreapta',
    shortLabel: 'Inelar D',
    hand: 'dreapta',
    cssVar: 'var(--finger-r-ring)',
    tip: 'Rămâne pe tasta L și acoperă O, punctul și cifra 9.',
  },
  'r-pinky': {
    id: 'r-pinky',
    label: 'Deget mic dreapta',
    shortLabel: 'Mic D',
    hand: 'dreapta',
    cssVar: 'var(--finger-r-pinky)',
    tip: 'Rămâne pe tasta ; și acoperă P, /, Enter, Backspace și semnele din dreapta.',
  },
};

export const FINGER_ORDER: FingerId[] = [
  'l-pinky',
  'l-ring',
  'l-middle',
  'l-index',
  'thumb',
  'r-index',
  'r-middle',
  'r-ring',
  'r-pinky',
];

export interface KeyDef {
  code: string; // normalized lowercase key match
  label: string;
  shiftLabel?: string;
  finger: FingerId;
  width?: string; // tailwind flex ratio class
  isHome?: boolean;
  isBump?: boolean;
}

export const KEYBOARD_ROWS: KeyDef[][] = [
  [
    { code: '1', label: '1', shiftLabel: '!', finger: 'l-pinky' },
    { code: '2', label: '2', shiftLabel: '@', finger: 'l-ring' },
    { code: '3', label: '3', shiftLabel: '#', finger: 'l-middle' },
    { code: '4', label: '4', shiftLabel: '$', finger: 'l-index' },
    { code: '5', label: '5', shiftLabel: '%', finger: 'l-index' },
    { code: '6', label: '6', shiftLabel: '^', finger: 'r-index' },
    { code: '7', label: '7', shiftLabel: '&', finger: 'r-index' },
    { code: '8', label: '8', shiftLabel: '*', finger: 'r-middle' },
    { code: '9', label: '9', shiftLabel: '(', finger: 'r-ring' },
    { code: '0', label: '0', shiftLabel: ')', finger: 'r-pinky' },
    { code: '-', label: '-', shiftLabel: '_', finger: 'r-pinky' },
    { code: 'backspace', label: '⌫', finger: 'r-pinky', width: 'flex-[1.7]' },
  ],
  [
    { code: 'q', label: 'Q', finger: 'l-pinky' },
    { code: 'w', label: 'W', finger: 'l-ring' },
    { code: 'e', label: 'E', finger: 'l-middle' },
    { code: 'r', label: 'R', finger: 'l-index' },
    { code: 't', label: 'T', finger: 'l-index' },
    { code: 'y', label: 'Y', finger: 'r-index' },
    { code: 'u', label: 'U', finger: 'r-index' },
    { code: 'i', label: 'I', finger: 'r-middle' },
    { code: 'o', label: 'O', finger: 'r-ring' },
    { code: 'p', label: 'P', finger: 'r-pinky' },
    { code: 'enter', label: 'Enter', finger: 'r-pinky', width: 'flex-[1.4]' },
  ],
  [
    { code: 'a', label: 'A', finger: 'l-pinky', isHome: true },
    { code: 's', label: 'S', finger: 'l-ring', isHome: true },
    { code: 'd', label: 'D', finger: 'l-middle', isHome: true },
    { code: 'f', label: 'F', finger: 'l-index', isHome: true, isBump: true },
    { code: 'g', label: 'G', finger: 'l-index' },
    { code: 'h', label: 'H', finger: 'r-index' },
    { code: 'j', label: 'J', finger: 'r-index', isHome: true, isBump: true },
    { code: 'k', label: 'K', finger: 'r-middle', isHome: true },
    { code: 'l', label: 'L', finger: 'r-ring', isHome: true },
    { code: ';', label: ';', shiftLabel: ':', finger: 'r-pinky', isHome: true },
    { code: "'", label: "'", shiftLabel: '"', finger: 'r-pinky' },
  ],
  [
    { code: 'shift', label: 'Shift', finger: 'l-pinky', width: 'flex-[1.5]' },
    { code: 'z', label: 'Z', finger: 'l-pinky' },
    { code: 'x', label: 'X', finger: 'l-ring' },
    { code: 'c', label: 'C', finger: 'l-middle' },
    { code: 'v', label: 'V', finger: 'l-index' },
    { code: 'b', label: 'B', finger: 'l-index' },
    { code: 'n', label: 'N', finger: 'r-index' },
    { code: 'm', label: 'M', finger: 'r-index' },
    { code: ',', label: ',', shiftLabel: '<', finger: 'r-middle' },
    { code: '.', label: '.', shiftLabel: '>', finger: 'r-ring' },
    { code: '/', label: '?', shiftLabel: '?', finger: 'r-pinky' },
    { code: 'shift-r', label: 'Shift', finger: 'r-pinky', width: 'flex-[1.5]' },
  ],
  [
    { code: ' ', label: 'Spatiu', finger: 'thumb', width: 'flex-[6]' },
  ],
];

// Map characters that live on shifted keys back to their base keyboard code
export function normalizeKeyForBoard(char: string): string {
  if (!char) return '';
  if (char === ' ') return ' ';
  const lower = char.toLowerCase();
  const shiftMap: Record<string, string> = {
    '!': '1',
    '@': '2',
    '#': '3',
    '$': '4',
    '%': '5',
    '^': '6',
    '&': '7',
    '*': '8',
    '(': '9',
    ')': '0',
    '_': '-',
    ':': ';',
    '"': "'",
    '<': ',',
    '>': '.',
    '?': '/',
  };
  return shiftMap[lower] || lower;
}

export function getFingerForChar(char: string): FingerId | null {
  const code = normalizeKeyForBoard(char);
  for (const row of KEYBOARD_ROWS) {
    for (const key of row) {
      if (key.code === code) return key.finger;
    }
  }
  return null;
}

export function charNeedsShift(char: string): boolean {
  if (!char) return false;
  return /^[A-Z!@#$%^&*()_:"<>?]$/.test(char);
}
