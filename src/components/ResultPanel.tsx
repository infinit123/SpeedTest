import { ArrowRight, RotateCcw, Target } from 'lucide-react';
import type { TestResult } from '../types';
import { SessionChart } from './Charts';

interface ResultPanelProps {
  result: TestResult;
  isPersonalBest: boolean;
  onRestart: () => void;
  onPracticeWeakKeys: (keys: string[]) => void;
  onGoProgress: () => void;
}

export function ResultPanel({
  result,
  isPersonalBest,
  onRestart,
  onPracticeWeakKeys,
  onGoProgress,
}: ResultPanelProps) {
  const weakKeys = Object.entries(result.keyErrors)
    .filter(([k, count]) => count > 0 && k !== ' ')
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const letterWeakKeys = weakKeys
    .map(([k]) => k.toLowerCase())
    .filter((k) => /^[a-z]$/.test(k));

  return (
    <div className="mx-auto w-full max-w-4xl py-2 sm:py-4">
      {/* Antet rezultat */}
      <div className="flex flex-col gap-6 border-b border-line pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs text-ink-muted">
            <span>
              {result.mode === 'timp'
                ? `Test pe timp · ${result.value}s`
                : `Test de cuvinte · ${result.value} cuvinte`}
            </span>
            {result.punctuation && (
              <>
                <span aria-hidden="true">·</span>
                <span>Punctuație</span>
              </>
            )}
            {result.numbers && (
              <>
                <span aria-hidden="true">·</span>
                <span>Cifre</span>
              </>
            )}
            {result.weakKeysMode && (
              <>
                <span aria-hidden="true">·</span>
                <span>Taste slabe</span>
              </>
            )}
            {isPersonalBest && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-accent">Record personal</span>
              </>
            )}
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-6xl font-semibold tracking-tight tabular-nums text-accent sm:text-7xl">
              {result.cpm}
            </span>
            <span className="text-lg font-medium text-ink-muted">CPM net</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
          <div>
            <div className="text-xs text-ink-muted">Acuratețe</div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-ink">
              {result.accuracy}%
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">CPM brut</div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-ink">
              {result.raw}
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Caractere</div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-ink">
              <span className="text-ok">{result.correctChars}</span>
              <span className="text-ink-subtle">/</span>
              <span className={result.incorrectChars + result.extraChars > 0 ? 'text-err' : 'text-ink-muted'}>
                {result.incorrectChars + result.extraChars}
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Durată</div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-ink">
              {Math.round(result.durationSeconds)}s
            </div>
          </div>
        </div>
      </div>

      {/* Grafic sesiune */}
      <div className="border-b border-line py-7">
        <SessionChart timeline={result.timeline} />
      </div>

      {/* Taste greșite + acțiuni */}
      <div className="flex flex-col gap-6 pt-7 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="mb-2 text-xs text-ink-muted">
            {weakKeys.length > 0 ? 'Taste greșite în această sesiune' : 'Nicio tastă greșită'}
          </div>
          {weakKeys.length > 0 ? (
            <div className="flex flex-wrap items-center gap-3">
              {weakKeys.map(([key, count]) => (
                <div
                  key={key}
                  className="inline-flex items-baseline gap-1.5 font-mono text-sm"
                >
                  <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-md border border-err/40 bg-err/10 px-1.5 font-semibold text-err">
                    {key === ' ' ? '␣' : key}
                  </span>
                  <span className="text-xs tabular-nums text-ink-muted">×{count}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ok">Precizie excelentă — zero caractere greșite.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {letterWeakKeys.length > 0 && (
            <button
              type="button"
              onClick={() => onPracticeWeakKeys(letterWeakKeys)}
              className="focus-ring inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-elevated"
            >
              <Target className="h-4 w-4 text-accent" />
              <span>Antrenează tastele slabe</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoProgress}
            className="focus-ring inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-elevated"
          >
            <span>Vezi progresul</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="focus-ring inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Test nou</span>
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-ink-subtle">
        Apasă Tab sau Enter pentru un test nou imediat.
      </p>
    </div>
  );
}
