import { useState } from 'react';
import type { TestResult, TimelineSample } from '../types';

interface SessionChartProps {
  timeline: TimelineSample[];
}

export function SessionChart({ timeline }: SessionChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!timeline || timeline.length < 2) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-line bg-surface/50 text-sm text-ink-muted">
        Graficul sesiunii apare pentru teste de cel puțin 2 secunde.
      </div>
    );
  }

  const width = 760;
  const height = 210;
  const pad = { top: 20, right: 20, bottom: 28, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxSpeed = Math.max(
    40,
    ...timeline.map((s) => Math.max(s.cpm, s.raw)),
  );
  const yMax = Math.ceil(maxSpeed / 20) * 20;
  const maxSec = timeline[timeline.length - 1].second || 1;
  const minSec = timeline[0].second;
  const secSpan = Math.max(1, maxSec - minSec);

  const xOf = (sec: number) => pad.left + ((sec - minSec) / secSpan) * plotW;
  const yOf = (val: number) => pad.top + plotH - (val / yMax) * plotH;

  const cpmPath = timeline
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.second).toFixed(1)} ${yOf(pt.cpm).toFixed(1)}`)
    .join(' ');

  const rawPath = timeline
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.second).toFixed(1)} ${yOf(pt.raw).toFixed(1)}`)
    .join(' ');

  const areaPath = `${cpmPath} L ${xOf(maxSec).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${xOf(minSec).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(t * yMax));
  const xTickStep = Math.max(1, Math.ceil(timeline.length / 6));
  const hovered = hoverIdx !== null ? timeline[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <div className="mb-2 flex items-center justify-between text-xs text-ink-muted">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[2px] w-3.5 bg-accent" aria-hidden="true" />
            <span>CPM net</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0 w-3.5 border-t border-dashed border-ink-subtle" aria-hidden="true" />
            <span>CPM brut</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-err" aria-hidden="true" />
            <span>Erori</span>
          </span>
        </div>
        {hovered && (
          <div className="font-mono tabular-nums text-ink">
            {hovered.second}s · {hovered.cpm} CPM · {hovered.raw} brut
            {hovered.errors > 0 ? ` · ${hovered.errors} er.` : ''}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Graficul vitezei de tastare pe durata testului"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="sessionAmberFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-amber-accent)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--color-amber-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {yTicks.map((val) => {
          const y = yOf(val);
          return (
            <g key={val}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="var(--border-line)"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-ink-subtle font-mono text-[10px]"
              >
                {val}
              </text>
            </g>
          );
        })}

        {timeline.map((pt, idx) => {
          const showLabel =
            idx === 0 || idx === timeline.length - 1 || idx % xTickStep === 0;
          if (!showLabel) return null;
          return (
            <text
              key={pt.second}
              x={xOf(pt.second)}
              y={height - 8}
              textAnchor="middle"
              className="fill-ink-subtle font-mono text-[10px]"
            >
              {pt.second}s
            </text>
          );
        })}

        <path d={areaPath} fill="url(#sessionAmberFill)" />
        <path
          d={rawPath}
          fill="none"
          stroke="var(--text-subtle)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d={cpmPath}
          fill="none"
          stroke="var(--color-amber-accent)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {timeline.map((pt) =>
          pt.errors > 0 ? (
            <circle
              key={`err-${pt.second}`}
              cx={xOf(pt.second)}
              cy={yOf(pt.cpm)}
              r="4"
              fill="var(--color-status-err)"
              stroke="var(--bg-canvas)"
              strokeWidth="1.5"
            />
          ) : null,
        )}

        {hovered && (
          <g>
            <line
              x1={xOf(hovered.second)}
              x2={xOf(hovered.second)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="var(--color-amber-accent)"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <circle
              cx={xOf(hovered.second)}
              cy={yOf(hovered.cpm)}
              r="4.5"
              fill="var(--color-amber-accent)"
              stroke="var(--bg-canvas)"
              strokeWidth="2"
            />
          </g>
        )}

        {/* Zone invizibile de hover */}
        {timeline.map((pt, idx) => {
          const prevX = idx === 0 ? pad.left : (xOf(timeline[idx - 1].second) + xOf(pt.second)) / 2;
          const nextX =
            idx === timeline.length - 1
              ? width - pad.right
              : (xOf(pt.second) + xOf(timeline[idx + 1].second)) / 2;
          return (
            <rect
              key={`hit-${pt.second}`}
              x={prevX}
              y={pad.top}
              width={Math.max(4, nextX - prevX)}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(idx)}
            />
          );
        })}
      </svg>
    </div>
  );
}

interface ProgressChartProps {
  results: TestResult[];
}

export function ProgressChart({ results }: ProgressChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const ordered = [...results].reverse().slice(-40);

  if (ordered.length < 2) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-line bg-surface/40 px-6 text-center text-sm text-ink-muted">
        Completează cel puțin 2 teste pentru a vedea graficul de evoluție a vitezei și acurateței.
      </div>
    );
  }

  const width = 760;
  const height = 240;
  const pad = { top: 22, right: 44, bottom: 28, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxCpm = Math.max(40, ...ordered.map((r) => r.cpm));
  const yMax = Math.ceil(maxCpm / 20) * 20;

  const xOf = (i: number) =>
    pad.left + (i / Math.max(1, ordered.length - 1)) * plotW;
  const yOfCpm = (val: number) => pad.top + plotH - (val / yMax) * plotH;
  const yOfAcc = (val: number) => {
    const clamped = Math.max(50, Math.min(100, val));
    return pad.top + plotH - ((clamped - 50) / 50) * plotH;
  };

  const cpmPath = ordered
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOfCpm(r.cpm).toFixed(1)}`)
    .join(' ');
  const accPath = ordered
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOfAcc(r.accuracy).toFixed(1)}`)
    .join(' ');

  const areaPath = `${cpmPath} L ${xOf(ordered.length - 1).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${xOf(0).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(t * yMax));
  const accTicks = [50, 75, 100];
  const hovered = hoverIdx !== null ? ordered[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[2px] w-3.5 bg-accent" aria-hidden="true" />
            <span>CPM net</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[2px] w-3.5 bg-ok" aria-hidden="true" />
            <span>Acuratețe (%)</span>
          </span>
        </div>
        {hovered ? (
          <div className="font-mono tabular-nums text-ink">
            {new Date(hovered.timestamp).toLocaleDateString('ro-RO', {
              day: '2-digit',
              month: 'short',
            })}{' '}
            · {hovered.cpm} CPM · {hovered.accuracy}% ·{' '}
            {hovered.mode === 'timp' ? `${hovered.value}s` : `${hovered.value} cuv.`}
          </div>
        ) : (
          <span>Ultimele {ordered.length} sesiuni</span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Grafic evoluție CPM și acuratețe"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="progressAmberFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-amber-accent)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--color-amber-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {yTicks.map((val) => {
          const y = yOfCpm(val);
          return (
            <g key={val}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="var(--border-line)"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-ink-subtle font-mono text-[10px]"
              >
                {val}
              </text>
            </g>
          );
        })}

        {accTicks.map((val) => (
          <text
            key={`acc-${val}`}
            x={width - pad.right + 8}
            y={yOfAcc(val) + 4}
            textAnchor="start"
            className="fill-ok/80 font-mono text-[10px]"
          >
            {val}%
          </text>
        ))}

        <text
          x={pad.left}
          y={height - 8}
          textAnchor="start"
          className="fill-ink-subtle font-mono text-[10px]"
        >
          #{1}
        </text>
        <text
          x={width - pad.right}
          y={height - 8}
          textAnchor="end"
          className="fill-ink-subtle font-mono text-[10px]"
        >
          #{ordered.length}
        </text>

        <path d={areaPath} fill="url(#progressAmberFill)" />
        <path
          d={accPath}
          fill="none"
          stroke="var(--color-status-ok)"
          strokeWidth="1.6"
          strokeOpacity="0.8"
          strokeLinejoin="round"
        />
        <path
          d={cpmPath}
          fill="none"
          stroke="var(--color-amber-accent)"
          strokeWidth="2.3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {ordered.map((r, i) => (
          <circle
            key={r.id}
            cx={xOf(i)}
            cy={yOfCpm(r.cpm)}
            r={hoverIdx === i ? 4.5 : ordered.length <= 20 ? 3 : 2}
            fill="var(--color-amber-accent)"
            stroke="var(--bg-canvas)"
            strokeWidth="1.5"
          />
        ))}

        {hovered && hoverIdx !== null && (
          <line
            x1={xOf(hoverIdx)}
            x2={xOf(hoverIdx)}
            y1={pad.top}
            y2={pad.top + plotH}
            stroke="var(--color-amber-accent)"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
        )}

        {ordered.map((r, i) => {
          const prevX = i === 0 ? pad.left : (xOf(i - 1) + xOf(i)) / 2;
          const nextX =
            i === ordered.length - 1 ? width - pad.right : (xOf(i) + xOf(i + 1)) / 2;
          return (
            <rect
              key={`hit-${r.id}`}
              x={prevX}
              y={pad.top}
              width={Math.max(6, nextX - prevX)}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>
    </div>
  );
}
