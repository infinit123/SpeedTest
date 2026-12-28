import { useMemo, useState } from 'react';
import { ArrowRight, Target, Trash2 } from 'lucide-react';
import { ProgressChart } from './Charts';
import {
  computeStreak,
  computeTodayCount,
  computeTodayMinutes,
  formatShortDate,
} from '../utils/storage';
import type { KeyStatsMap, TestResult } from '../types';

const GOAL_OPTIONS = [3, 5, 10, 15, 20];

interface ProgressViewProps {
  history: TestResult[];
  keyStats: KeyStatsMap;
  dailyGoal: number;
  onChangeDailyGoal: (goal: number) => void;
  onDeleteResult: (id: string) => void;
  onClearHistory: () => void;
  onPracticeWeakKeys: (keys: string[]) => void;
  onStartTraining: () => void;
}

export function ProgressView({
  history,
  keyStats,
  dailyGoal,
  onChangeDailyGoal,
  onDeleteResult,
  onClearHistory,
  onPracticeWeakKeys,
  onStartTraining,
}: ProgressViewProps) {
  const [filter, setFilter] = useState<'toate' | 'timp' | 'cuvinte'>('toate');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'toate') return history;
    return history.filter((item) => item.mode === filter);
  }, [filter, history]);

  const todayCount = useMemo(() => computeTodayCount(history), [history]);
  const todayMinutes = useMemo(() => computeTodayMinutes(history), [history]);
  const streak = useMemo(() => computeStreak(history), [history]);
  const goalPct = Math.min(100, Math.round((todayCount / Math.max(1, dailyGoal)) * 100));

  const kpis = useMemo(() => {
    if (filtered.length === 0) {
      return { best: 0, avg10: 0, avgAcc: 0, total: 0 };
    }
    const best = Math.max(...filtered.map((r) => r.cpm));
    const recent10 = filtered.slice(0, 10);
    const avg10 = Math.round(
      recent10.reduce((sum, r) => sum + r.cpm, 0) / recent10.length,
    );
    const avgAcc = Math.round(
      filtered.reduce((sum, r) => sum + r.accuracy, 0) / filtered.length,
    );
    return { best, avg10, avgAcc, total: filtered.length };
  }, [filtered]);

  const weakKeyRows = useMemo(() => {
    return Object.entries(keyStats)
      .filter(([k, v]) => /^[a-z]$/.test(k) && v.errors > 0 && v.hits + v.errors >= 2)
      .map(([key, v]) => {
        const total = v.hits + v.errors;
        return {
          key,
          errors: v.errors,
          total,
          rate: Math.round((v.errors / total) * 100),
        };
      })
      .sort((a, b) => b.rate - a.rate || b.errors - a.errors)
      .slice(0, 8);
  }, [keyStats]);

  if (history.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center py-20 text-center">
        <h1 className="text-balance text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Progresul tău începe după primul test
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
          Toate scorurile, graficele de evoluție și tastele pe care le greșești cel mai des
          sunt salvate exclusiv local, în browserul tău.
        </p>
        <button
          type="button"
          onClick={onStartTraining}
          className="focus-ring mt-7 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90"
        >
          <span>Începe primul test</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10">
      {/* Antet + Obiectiv zilnic */}
      <section className="flex flex-col gap-6 border-b border-line pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Progres și istoric local
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Datele sunt salvate doar pe acest dispozitiv · Serie actuală:{' '}
            <span className="font-mono font-medium tabular-nums text-ink">
              {streak} {streak === 1 ? 'zi' : 'zile'}
            </span>
            {todayMinutes > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums text-ink">{todayMinutes} min</span> azi
              </>
            )}
          </p>
        </div>

        <div className="w-full max-w-sm">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-ink-muted">Obiectiv zilnic</span>
            <div className="flex items-center gap-2">
              <span
                className={`font-mono font-medium tabular-nums ${
                  todayCount >= dailyGoal ? 'text-ok' : 'text-ink'
                }`}
              >
                {todayCount}/{dailyGoal} teste
              </span>
              <span className="text-ink-subtle" aria-hidden="true">
                ·
              </span>
              <label className="inline-flex items-center gap-1 text-ink-muted">
                <span>Țintă</span>
                <select
                  value={dailyGoal}
                  onChange={(e) => onChangeDailyGoal(Number(e.target.value))}
                  aria-label="Alege obiectivul zilnic de teste"
                  className="focus-ring cursor-pointer rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-xs tabular-nums text-ink"
                >
                  {GOAL_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                todayCount >= dailyGoal ? 'bg-ok' : 'bg-accent'
              }`}
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Filtru + KPI sintetici */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface p-1">
            {(
              [
                { id: 'toate', label: 'Toate' },
                { id: 'timp', label: 'Timp' },
                { id: 'cuvinte', label: 'Cuvinte' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`focus-ring cursor-pointer whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  filter === opt.id
                    ? 'bg-accent text-accent-ink'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs tabular-nums text-ink-muted">
            {filtered.length} {filtered.length === 1 ? 'înregistrare' : 'înregistrări'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-6 border-y border-line py-6 sm:grid-cols-4">
          <div>
            <div className="text-xs text-ink-muted">Cel mai bun CPM</div>
            <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-accent">
              {kpis.best}
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Media ultimelor 10</div>
            <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-ink">
              {kpis.avg10}
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Acuratețe medie</div>
            <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-ink">
              {kpis.avgAcc}%
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Total teste</div>
            <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-ink">
              {kpis.total}
            </div>
          </div>
        </div>
      </section>

      {/* Grafic evoluție */}
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-ink">Evoluția vitezei și preciziei</h2>
        <div className="rounded-xl border border-line bg-surface/40 p-4 sm:p-6">
          <ProgressChart results={filtered} />
        </div>
      </section>

      {/* Taste greșite */}
      <section className="flex flex-col gap-4 border-t border-line pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">Tastele cu cele mai multe erori</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Calculat cumulativ pe baza tuturor sesiunilor salvate local.
            </p>
          </div>
          {weakKeyRows.length > 0 && (
            <button
              type="button"
              onClick={() => onPracticeWeakKeys(weakKeyRows.slice(0, 6).map((r) => r.key))}
              className="focus-ring inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-elevated"
            >
              <Target className="h-3.5 w-3.5 text-accent" />
              <span>Antrenează aceste taste</span>
            </button>
          )}
        </div>

        {weakKeyRows.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Nu există încă suficiente date despre greșeli. Continuă antrenamentul pentru analiză.
          </p>
        ) : (
          <div className="grid gap-x-10 gap-y-3 sm:grid-cols-2">
            {weakKeyRows.map((row) => (
              <div key={row.key} className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface font-mono text-sm font-semibold uppercase text-ink">
                  {row.key}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-err">{row.rate}% erori</span>
                    <span className="font-mono tabular-nums text-ink-subtle">
                      {row.errors} / {row.total} apăsări
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                    <div
                      className="h-full rounded-full bg-err"
                      style={{ width: `${Math.min(100, Math.max(4, row.rate))}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tabel istoric */}
      <section className="flex flex-col gap-4 border-t border-line pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">Istoricul sesiunilor</h2>
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-err/10 hover:text-err"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Șterge istoricul</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-ink-muted">Ștergi toate datele locale?</span>
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="focus-ring cursor-pointer rounded-md bg-err px-2.5 py-1 font-medium text-white transition-opacity hover:opacity-90"
              >
                Da, șterge
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="focus-ring cursor-pointer rounded-md border border-line bg-surface px-2.5 py-1 text-ink hover:bg-surface-elevated"
              >
                Anulează
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs font-medium text-ink-muted">
                <th className="py-2.5 pr-4">Data</th>
                <th className="py-2.5 px-3">Mod</th>
                <th className="py-2.5 px-3 text-right">CPM</th>
                <th className="py-2.5 px-3 text-right">Brut</th>
                <th className="py-2.5 px-3 text-right">Acuratețe</th>
                <th className="py-2.5 px-3 text-right">Erori</th>
                <th className="py-2.5 px-3 text-right">Durată</th>
                <th className="py-2.5 pl-3 text-right">Acțiune</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.slice(0, 50).map((item) => {
                const extras = [
                  item.punctuation ? 'Punctuație' : null,
                  item.numbers ? 'Cifre' : null,
                  item.weakKeysMode ? 'Taste slabe' : null,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-surface/60"
                  >
                    <td className="py-3 pr-4 font-mono text-xs tabular-nums text-ink-muted">
                      {formatShortDate(item.timestamp)}
                    </td>
                    <td className="py-3 px-3 text-ink">
                      <div className="font-medium">
                        {item.mode === 'timp' ? `${item.value}s` : `${item.value} cuvinte`}
                      </div>
                      {extras && (
                        <div className="text-[11px] text-ink-subtle">{extras}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-accent">
                      {item.cpm}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-ink-muted">
                      {item.raw}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-ink">
                      {item.accuracy}%
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums ${
                        item.incorrectChars + item.extraChars > 0
                          ? 'text-err'
                          : 'text-ink-subtle'
                      }`}
                    >
                      {item.incorrectChars + item.extraChars}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-ink-muted">
                      {Math.round(item.durationSeconds)}s
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteResult(item.id)}
                        aria-label="Șterge acest test"
                        title="Șterge acest test"
                        className="focus-ring inline-flex cursor-pointer items-center justify-center rounded-md p-1.5 text-ink-subtle transition-colors hover:bg-err/10 hover:text-err"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
