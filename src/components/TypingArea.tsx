import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, RotateCcw } from 'lucide-react';
import { generateRomanianWords } from '../data/romanianWords';
import { getTopWeakKeys } from '../utils/storage';
import type {
  KeyStatsMap,
  TestMode,
  TestResult,
  TimeOption,
  TimelineSample,
  UserSettings,
  WordCountOption,
} from '../types';
import { ResultPanel } from './ResultPanel';
import { VirtualKeyboard } from './VirtualKeyboard';

const TIME_OPTIONS: TimeOption[] = [15, 30, 60, 120];
const WORD_OPTIONS: WordCountOption[] = [10, 25, 50, 100];

interface TypingAreaProps {
  settings: UserSettings;
  keyStats: KeyStatsMap;
  todayCount: number;
  bestCpm: number;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onCompleteTest: (result: TestResult) => void;
  onGoProgress: () => void;
  externalWeakKeys?: string[] | null;
  onClearExternalWeakKeys?: () => void;
}

export function TypingArea({
  settings,
  keyStats,
  todayCount,
  bestCpm,
  onUpdateSettings,
  onCompleteTest,
  onGoProgress,
  externalWeakKeys,
  onClearExternalWeakKeys,
}: TypingAreaProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const activeLineRef = useRef(0);

  const activeWeakKeys = useMemo(() => {
    if (externalWeakKeys && externalWeakKeys.length > 0) return externalWeakKeys;
    return getTopWeakKeys(keyStats, 6);
  }, [externalWeakKeys, keyStats]);

  const targetCount = settings.mode === 'timp' ? 95 : settings.wordCountOption;

  const [words, setWords] = useState<string[]>(() =>
    generateRomanianWords({
      count: targetCount,
      punctuation: settings.punctuation,
      numbers: settings.numbers,
      weakKeys: settings.weakKeysMode ? activeWeakKeys : [],
    }),
  );

  // Istoricul cuvintelor tastate pentru fiecare index
  const [typedWords, setTypedWords] = useState<string[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [wordIndex, setWordIndex] = useState(0);
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [focused, setFocused] = useState(true);
  const [lastPress, setLastPress] = useState<{
    key: string;
    correct: boolean;
    stamp: number;
  } | null>(null);
  const [result, setResult] = useState<TestResult | null>(null);
  const [wasPersonalBest, setWasPersonalBest] = useState(false);
  const [scrollOffset, setScrollOffset] = useState(0);

  // Refs pentru calcule precise în interval și finalizare
  const startTimeRef = useRef<number | null>(null);
  const timelineRef = useRef<TimelineSample[]>([]);
  const keyErrorsRef = useRef<Record<string, number>>({});
  const keyHitsRef = useRef<Record<string, number>>({});
  const secErrorsRef = useRef(0);
  const typedWordsRef = useRef<string[]>([]);
  const currentInputRef = useRef('');
  const wordIndexRef = useRef(0);
  const wordsRef = useRef<string[]>(words);
  const finishedRef = useRef(false);

  useEffect(() => {
    wordsRef.current = words;
  }, [words]);

  useEffect(() => {
    typedWordsRef.current = typedWords;
  }, [typedWords]);

  useEffect(() => {
    currentInputRef.current = currentInput;
  }, [currentInput]);

  useEffect(() => {
    wordIndexRef.current = wordIndex;
  }, [wordIndex]);

  const computeCounts = useCallback(
    (wList: string[], tWords: string[], currInput: string, wIdx: number) => {
      let correctChars = 0;
      let incorrectChars = 0;
      let extraChars = 0;
      let missedChars = 0;

      for (let i = 0; i < wIdx; i++) {
        const target = wList[i] || '';
        const typed = tWords[i] || '';
        const minLen = Math.min(target.length, typed.length);
        for (let c = 0; c < minLen; c++) {
          if (typed[c] === target[c]) correctChars++;
          else incorrectChars++;
        }
        if (typed.length > target.length) {
          extraChars += typed.length - target.length;
        } else if (typed.length < target.length) {
          missedChars += target.length - typed.length;
        }
        // Spațiu corect între cuvinte
        if (typed.length > 0) {
          correctChars++;
        }
      }

      const activeTarget = wList[wIdx] || '';
      const minLen = Math.min(activeTarget.length, currInput.length);
      for (let c = 0; c < minLen; c++) {
        if (currInput[c] === activeTarget[c]) correctChars++;
        else incorrectChars++;
      }
      if (currInput.length > activeTarget.length) {
        extraChars += currInput.length - activeTarget.length;
      }

      return { correctChars, incorrectChars, extraChars, missedChars };
    },
    [],
  );

  const focusInput = useCallback(() => {
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const resetTest = useCallback(
    (nextSettings?: Partial<UserSettings>, overrideWeakKeys?: string[]) => {
      const merged = { ...settings, ...nextSettings };
      const weakList =
        overrideWeakKeys && overrideWeakKeys.length > 0
          ? overrideWeakKeys
          : merged.weakKeysMode
            ? activeWeakKeys
            : [];

      const count = merged.mode === 'timp' ? 95 : merged.wordCountOption;
      const freshWords = generateRomanianWords({
        count,
        punctuation: merged.punctuation,
        numbers: merged.numbers,
        weakKeys: weakList,
      });

      setWords(freshWords);
      wordsRef.current = freshWords;
      setTypedWords([]);
      typedWordsRef.current = [];
      setCurrentInput('');
      currentInputRef.current = '';
      setWordIndex(0);
      wordIndexRef.current = 0;
      setStatus('idle');
      setElapsedMs(0);
      setResult(null);
      setWasPersonalBest(false);
      setLastPress(null);
      setScrollOffset(0);
      activeLineRef.current = 0;
      startTimeRef.current = null;
      timelineRef.current = [];
      keyErrorsRef.current = {};
      keyHitsRef.current = {};
      secErrorsRef.current = 0;
      finishedRef.current = false;
      focusInput();
    },
    [activeWeakKeys, focusInput, settings],
  );

  // Re-generează testul dacă utilizatorul a apăsat „Antrenează tastele slabe” din Progres
  useEffect(() => {
    if (externalWeakKeys && externalWeakKeys.length > 0) {
      resetTest({ weakKeysMode: true }, externalWeakKeys);
    }
  }, [externalWeakKeys]); // eslint-disable-line react-hooks/exhaustive-deps

  const finishTest = useCallback(
    (overrideWordIndex?: number, overrideTypedWords?: string[], overrideCurrInput?: string) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      const finalElapsedMs =
        settings.mode === 'timp'
          ? settings.timeOption * 1000
          : Math.max(1000, Date.now() - (startTimeRef.current || Date.now()));
      const durationSeconds = finalElapsedMs / 1000;
      const minutes = Math.max(1 / 60, durationSeconds / 60);

      const wIdx = overrideWordIndex ?? wordIndexRef.current;
      const tWords = overrideTypedWords ?? typedWordsRef.current;
      const cInput = overrideCurrInput ?? currentInputRef.current;

      const counts = computeCounts(wordsRef.current, tWords, cInput, wIdx);
      const totalTyped =
        counts.correctChars + counts.incorrectChars + counts.extraChars;
      const cpm = Math.max(0, Math.round(counts.correctChars / 5 / minutes));
      const raw = Math.max(0, Math.round(totalTyped / 5 / minutes));
      const denom = counts.correctChars + counts.incorrectChars + counts.extraChars + counts.missedChars;
      const accuracy =
        denom > 0 ? Math.max(0, Math.min(100, Math.round((counts.correctChars / denom) * 100))) : 100;

      const lastSec = Math.max(1, Math.round(durationSeconds));
      const timeline = [...timelineRef.current];
      if (timeline.length === 0 || timeline[timeline.length - 1].second < lastSec) {
        timeline.push({
          second: lastSec,
          cpm,
          raw,
          errors: secErrorsRef.current,
        });
      }

      const finalResult: TestResult = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        mode: settings.mode,
        value: settings.mode === 'timp' ? settings.timeOption : settings.wordCountOption,
        punctuation: settings.punctuation,
        numbers: settings.numbers,
        weakKeysMode: settings.weakKeysMode,
        cpm,
        raw,
        accuracy,
        correctChars: counts.correctChars,
        incorrectChars: counts.incorrectChars,
        extraChars: counts.extraChars,
        missedChars: counts.missedChars,
        durationSeconds,
        timeline,
        keyErrors: { ...keyErrorsRef.current },
        keyHits: { ...keyHitsRef.current },
      };

      setWasPersonalBest(cpm > bestCpm && cpm > 0);
      setResult(finalResult);
      setStatus('finished');
      setElapsedMs(finalElapsedMs);
      onCompleteTest(finalResult);
    },
    [bestCpm, computeCounts, onCompleteTest, settings],
  );

  // Cronometru și eșantionare pe secundă
  useEffect(() => {
    if (status !== 'running') return;

    let lastSampledSecond = 0;
    const interval = window.setInterval(() => {
      if (!startTimeRef.current || finishedRef.current) return;
      const elapsed = Date.now() - startTimeRef.current;
      setElapsedMs(elapsed);

      const currentSec = Math.floor(elapsed / 1000);
      if (currentSec > lastSampledSecond && currentSec >= 1) {
        lastSampledSecond = currentSec;
        const minutes = currentSec / 60;
        const counts = computeCounts(
          wordsRef.current,
          typedWordsRef.current,
          currentInputRef.current,
          wordIndexRef.current,
        );
        const totalTyped =
          counts.correctChars + counts.incorrectChars + counts.extraChars;
        timelineRef.current.push({
          second: currentSec,
          cpm: Math.max(0, Math.round(counts.correctChars / 5 / minutes)),
          raw: Math.max(0, Math.round(totalTyped / 5 / minutes)),
          errors: secErrorsRef.current,
        });
        secErrorsRef.current = 0;
      }

      if (settings.mode === 'timp' && elapsed >= settings.timeOption * 1000) {
        finishTest();
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [computeCounts, finishTest, settings.mode, settings.timeOption, status]);

  // Adaugă cuvinte suplimentare în modul timp pe măsură ce avansează utilizatorul
  useEffect(() => {
    if (settings.mode === 'timp' && status === 'running' && wordIndex > words.length - 30) {
      const more = generateRomanianWords({
        count: 45,
        punctuation: settings.punctuation,
        numbers: settings.numbers,
        weakKeys: settings.weakKeysMode ? activeWeakKeys : [],
      });
      setWords((prev) => [...prev, ...more]);
    }
  }, [activeWeakKeys, settings, status, wordIndex, words.length]);

  // Derulează discret liniile astfel încât cuvântul curent să stea pe linia 1–2
  useEffect(() => {
    const el = wordRefs.current[wordIndex];
    if (!el) return;
    const top = el.offsetTop;
    const lineHeight = el.offsetHeight + 14; // gap-y
    const lineNumber = Math.floor(top / Math.max(1, lineHeight));
    if (lineNumber > activeLineRef.current && lineNumber >= 2) {
      activeLineRef.current = lineNumber;
      setScrollOffset((lineNumber - 1) * lineHeight);
    } else if (lineNumber < activeLineRef.current && lineNumber <= 1) {
      activeLineRef.current = lineNumber;
      setScrollOffset(0);
    }
  }, [wordIndex]);

  // Scurtături globale (Tab / Esc pentru restart, Enter pe ecranul de final)
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        resetTest();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        resetTest();
      } else if (e.key === 'Enter' && status === 'finished') {
        e.preventDefault();
        resetTest();
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [resetTest, status]);

  // Focus inițial la montare
  useEffect(() => {
    focusInput();
  }, [focusInput]);

  // Curăță feedback-ul tastei apăsate după scurt timp
  useEffect(() => {
    if (!lastPress) return;
    const timer = window.setTimeout(() => setLastPress(null), 160);
    return () => window.clearTimeout(timer);
  }, [lastPress]);

  const handleInputChange = (rawVal: string) => {
    if (status === 'finished') return;

    // Pornește cronometrul la prima literă tastată
    if (status === 'idle' && rawVal.length > 0) {
      startTimeRef.current = Date.now();
      setStatus('running');
    }

    const activeTarget = words[wordIndex] || '';

    // Spațiu -> trece la cuvântul următor
    if (rawVal.endsWith(' ')) {
      const submitted = rawVal.trimEnd();
      if (submitted.length === 0) {
        setCurrentInput('');
        return;
      }

      const nextTyped = [...typedWords];
      nextTyped[wordIndex] = submitted;
      const nextIdx = wordIndex + 1;

      setLastPress({ key: ' ', correct: submitted === activeTarget, stamp: Date.now() });

      // În modul cuvinte, se încheie după ultimul cuvânt
      if (settings.mode === 'cuvinte' && nextIdx >= words.length) {
        setTypedWords(nextTyped);
        setWordIndex(nextIdx);
        setCurrentInput('');
        finishTest(nextIdx, nextTyped, '');
        return;
      }

      setTypedWords(nextTyped);
      setWordIndex(nextIdx);
      setCurrentInput('');
      return;
    }

    // Verifică dacă s-a adăugat un caracter nou pentru statistici pe taste
    if (rawVal.length > currentInput.length) {
      const typedChar = rawVal[rawVal.length - 1];
      const expectedChar = activeTarget[rawVal.length - 1];
      const isCorrect = expectedChar !== undefined && typedChar === expectedChar;

      const statKey = (expectedChar || typedChar).toLowerCase();
      if (isCorrect) {
        keyHitsRef.current[statKey] = (keyHitsRef.current[statKey] || 0) + 1;
      } else {
        keyErrorsRef.current[statKey] = (keyErrorsRef.current[statKey] || 0) + 1;
        secErrorsRef.current += 1;
      }

      setLastPress({ key: typedChar, correct: isCorrect, stamp: Date.now() });
    }

    setCurrentInput(rawVal);

    // În modul cuvinte, dacă ultimul cuvânt este scris exact, încheie imediat (fără să ceară spațiu)
    if (
      settings.mode === 'cuvinte' &&
      wordIndex === words.length - 1 &&
      rawVal === activeTarget
    ) {
      const nextTyped = [...typedWords];
      nextTyped[wordIndex] = rawVal;
      setTypedWords(nextTyped);
      setWordIndex(wordIndex + 1);
      setCurrentInput('');
      finishTest(wordIndex + 1, nextTyped, '');
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && currentInput.length === 0 && wordIndex > 0) {
      e.preventDefault();
      const prevIdx = wordIndex - 1;
      const prevTyped = typedWords[prevIdx] || '';
      setWordIndex(prevIdx);
      setCurrentInput(prevTyped);
    }
  };

  // Statistici live în timp real
  const liveStats = useMemo(() => {
    const counts = computeCounts(words, typedWords, currentInput, wordIndex);
    const minutes = Math.max(1 / 60, elapsedMs / 60000);
    const cpm =
      status === 'idle' ? 0 : Math.max(0, Math.round(counts.correctChars / 5 / minutes));
    const errors = counts.incorrectChars + counts.extraChars;
    const denom = counts.correctChars + errors;
    const accuracy = denom > 0 ? Math.round((counts.correctChars / denom) * 100) : 100;
    return { cpm, errors, accuracy };
  }, [computeCounts, currentInput, elapsedMs, status, typedWords, wordIndex, words]);

  const timeRemaining = Math.max(
    0,
    Math.ceil(settings.timeOption - elapsedMs / 1000),
  );

  // Următoarea tastă așteptată pentru tastatura virtuală
  const nextChar = useMemo(() => {
    const activeTarget = words[wordIndex] || '';
    if (currentInput.length < activeTarget.length) {
      return activeTarget[currentInput.length];
    }
    return ' ';
  }, [currentInput.length, wordIndex, words]);

  const handleModeChange = (mode: TestMode) => {
    onClearExternalWeakKeys?.();
    onUpdateSettings({ mode });
    resetTest({ mode });
  };

  const handleTimeChange = (timeOption: TimeOption) => {
    onUpdateSettings({ mode: 'timp', timeOption });
    resetTest({ mode: 'timp', timeOption });
  };

  const handleWordOptionChange = (wordCountOption: WordCountOption) => {
    onUpdateSettings({ mode: 'cuvinte', wordCountOption });
    resetTest({ mode: 'cuvinte', wordCountOption });
  };

  const handleToggleOption = (key: 'punctuation' | 'numbers' | 'weakKeysMode') => {
    if (key === 'weakKeysMode' && settings.weakKeysMode) {
      onClearExternalWeakKeys?.();
    }
    const nextVal = !settings[key];
    onUpdateSettings({ [key]: nextVal });
    resetTest({ [key]: nextVal });
  };

  if (status === 'finished' && result) {
    return (
      <ResultPanel
        result={result}
        isPersonalBest={wasPersonalBest}
        onRestart={() => resetTest()}
        onPracticeWeakKeys={(keys) => {
          onUpdateSettings({ weakKeysMode: true });
          resetTest({ weakKeysMode: true }, keys);
        }}
        onGoProgress={onGoProgress}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-7 sm:gap-8">
      {/* Bară de configurare minimalistă */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm">
          {/* Mod test */}
          <div className="inline-flex items-center gap-1 rounded-lg bg-surface p-1 border border-line">
            <button
              type="button"
              onClick={() => handleModeChange('timp')}
              className={`focus-ring cursor-pointer whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                settings.mode === 'timp'
                  ? 'bg-accent text-accent-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Timp
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('cuvinte')}
              className={`focus-ring cursor-pointer whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                settings.mode === 'cuvinte'
                  ? 'bg-accent text-accent-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Cuvinte
            </button>
          </div>

          {/* Parametri durată / cuvinte */}
          <div className="flex items-center gap-1 font-mono text-xs tabular-nums">
            {settings.mode === 'timp'
              ? TIME_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleTimeChange(opt)}
                    className={`focus-ring cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 transition-colors ${
                      settings.timeOption === opt
                        ? 'font-semibold text-accent'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {opt}s
                  </button>
                ))
              : WORD_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleWordOptionChange(opt)}
                    className={`focus-ring cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 transition-colors ${
                      settings.wordCountOption === opt
                        ? 'font-semibold text-accent'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
          </div>

          <span className="hidden h-4 w-px bg-line sm:inline-block" aria-hidden="true" />

          {/* Opțiuni suplimentare */}
          <div className="flex flex-wrap items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => handleToggleOption('punctuation')}
              className={`focus-ring cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 transition-colors ${
                settings.punctuation
                  ? 'font-medium text-accent'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Punctuație
            </button>
            <button
              type="button"
              onClick={() => handleToggleOption('numbers')}
              className={`focus-ring cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 transition-colors ${
                settings.numbers
                  ? 'font-medium text-accent'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Cifre
            </button>
            <button
              type="button"
              onClick={() => handleToggleOption('weakKeysMode')}
              className={`focus-ring cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 transition-colors ${
                settings.weakKeysMode
                  ? 'font-medium text-accent'
                  : 'text-ink-muted hover:text-ink'
              }`}
              title={
                activeWeakKeys.length > 0
                  ? `Prioritizează literele: ${activeWeakKeys.join(', ')}`
                  : 'Completează câteva teste pentru a identifica tastele slabe'
              }
            >
              Taste slabe
            </button>
          </div>
        </div>

        {/* Comutator tastatură virtuală */}
        <button
          type="button"
          onClick={() => onUpdateSettings({ showKeyboard: !settings.showKeyboard })}
          className={`focus-ring inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
            settings.showKeyboard ? 'text-ink' : 'text-ink-muted hover:text-ink'
          }`}
          aria-pressed={settings.showKeyboard}
        >
          <Keyboard className="h-3.5 w-3.5" />
          <span>Tastatură</span>
        </button>
      </div>

      {/* Indicatori în timp real */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 px-0.5">
        <div className="flex items-baseline gap-7 sm:gap-10">
          <div>
            <div className="text-xs text-ink-muted">
              {settings.mode === 'timp' ? 'Timp rămas' : 'Progres'}
            </div>
            <div className="font-mono text-3xl font-semibold tabular-nums text-accent sm:text-4xl">
              {settings.mode === 'timp'
                ? `${timeRemaining}s`
                : `${Math.min(wordIndex, words.length)}/${words.length}`}
            </div>
          </div>

          <div>
            <div className="text-xs text-ink-muted">CPM</div>
            <div className="font-mono text-3xl font-semibold tabular-nums text-ink sm:text-4xl">
              {liveStats.cpm}
            </div>
          </div>

          <div>
            <div className="text-xs text-ink-muted">Acuratețe</div>
            <div className="font-mono text-3xl font-semibold tabular-nums text-ink sm:text-4xl">
              {liveStats.accuracy}%
            </div>
          </div>

          <div className="hidden sm:block">
            <div className="text-xs text-ink-muted">Erori</div>
            <div
              className={`font-mono text-3xl font-semibold tabular-nums sm:text-4xl ${
                liveStats.errors > 0 ? 'text-err' : 'text-ink'
              }`}
            >
              {liveStats.errors}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-ink-muted">
          <span className="tabular-nums">
            Obiectiv azi:{' '}
            <strong className={todayCount >= settings.dailyGoal ? 'text-ok' : 'text-ink'}>
              {todayCount}/{settings.dailyGoal}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => resetTest()}
            className="focus-ring inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-surface hover:text-ink"
            title="Test nou (Tab sau Esc)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Mod taste slabe informat discret */}
      {settings.weakKeysMode && (
        <div className="-mt-4 text-xs text-ink-muted">
          {activeWeakKeys.length > 0 ? (
            <>
              Mod activ: cuvinte orientate spre literele{' '}
              <span className="font-mono font-medium text-accent">
                {activeWeakKeys.join(', ')}
              </span>
            </>
          ) : (
            'Mod taste slabe activ — finalizează un test cu câteva erori pentru a personaliza lista.'
          )}
        </div>
      )}

      {/* Zona interactivă de tastare */}
      <div
        onClick={focusInput}
        className="relative cursor-text rounded-2xl border border-line bg-surface/40 px-5 py-7 transition-colors sm:px-8 sm:py-9"
      >
        <input
          ref={inputRef}
          type="text"
          value={currentInput}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleInputKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          aria-label="Zona de tastare in limba romana"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        />

        <div
          className={`relative h-[142px] overflow-hidden font-mono text-[22px] leading-[46px] tracking-wide transition-opacity duration-150 sm:h-[152px] sm:text-[26px] sm:leading-[50px] ${
            !focused && status === 'running' ? 'opacity-35' : 'opacity-100'
          }`}
        >
          <div
            className="flex flex-wrap gap-x-3.5 gap-y-0.5 transition-transform duration-200 ease-out"
            style={{ transform: `translateY(-${scrollOffset}px)` }}
          >
            {words.map((word, wIdx) => {
              const isPast = wIdx < wordIndex;
              const isCurrent = wIdx === wordIndex;
              const typed = isPast ? typedWords[wIdx] || '' : isCurrent ? currentInput : '';
              const extra = typed.length > word.length ? typed.slice(word.length) : '';
              const hasWordError = isPast && typed !== word;

              return (
                <span
                  key={`${wIdx}-${word}`}
                  ref={(el) => {
                    wordRefs.current[wIdx] = el;
                  }}
                  className={`relative inline-flex ${
                    hasWordError ? 'underline decoration-err/60 decoration-2 underline-offset-4' : ''
                  }`}
                >
                  {word.split('').map((char, cIdx) => {
                    let cls = 'text-ink-subtle';
                    if (isPast || (isCurrent && cIdx < typed.length)) {
                      if (cIdx >= typed.length) {
                        cls = 'text-err/70';
                      } else if (typed[cIdx] === char) {
                        cls = 'text-ink';
                      } else {
                        cls = 'text-err underline decoration-err/70 decoration-2 underline-offset-4';
                      }
                    }

                    const showCaretBefore = isCurrent && cIdx === typed.length && focused;

                    return (
                      <span key={cIdx} className={`relative ${cls}`}>
                        {showCaretBefore && (
                          <span
                            className={`pointer-events-none absolute -left-[1px] top-1.5 bottom-1.5 w-[2px] rounded-full bg-accent ${
                              status === 'idle' ? 'caret-blink' : ''
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        {char}
                      </span>
                    );
                  })}

                  {/* Caractere în plus tastate greșit */}
                  {extra.split('').map((ex, exIdx) => (
                    <span
                      key={`ex-${exIdx}`}
                      className="text-err/85 underline decoration-err decoration-2 underline-offset-4"
                    >
                      {ex}
                    </span>
                  ))}

                  {/* Cursor la finalul cuvântului */}
                  {isCurrent && typed.length >= word.length && focused && (
                    <span
                      className={`pointer-events-none absolute -right-[2px] top-1.5 bottom-1.5 w-[2px] rounded-full bg-accent ${
                        status === 'idle' ? 'caret-blink' : ''
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </span>
              );
            })}
          </div>
        </div>

        {/* Suprapunere subtilă dacă lipsește focusul */}
        {!focused && status !== 'finished' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl bg-canvas/55 backdrop-blur-[2px]">
            <span className="text-sm font-medium text-ink">
              Apasă aici pentru a continua tastarea
            </span>
          </div>
        )}
      </div>

      {/* Tastatură virtuală colorată pe zone de degete */}
      {settings.showKeyboard && (
        <VirtualKeyboard nextChar={nextChar} lastPress={lastPress} compact />
      )}

      {/* Notă discretă de pornire */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs text-ink-subtle">
        <span>Cuvinte aleatorii în limba română, fără diacritice</span>
        <span aria-hidden="true">·</span>
        <span>Începe să tastezi pentru a porni</span>
        <span aria-hidden="true">·</span>
        <span>Tab sau Esc pentru restart</span>
      </div>
    </div>
  );
}
