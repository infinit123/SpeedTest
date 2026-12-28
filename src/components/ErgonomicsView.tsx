import { useState } from 'react';
import { FINGER_INFO, FINGER_ORDER } from '../data/keyboardLayout';
import type { FingerId } from '../types';
import { VirtualKeyboard } from './VirtualKeyboard';

const POSTURE_GUIDES = [
  {
    id: 'scaun',
    title: 'Spatele sprijinit și genunchii la 90°',
    summary:
      'Stai cu tălpile complet pe podea și coapsele paralele cu solul. Zona lombară rămâne susținută de spătar, cu umerii relaxați și coborâți.',
    metric: '90°–100° unghi la șold și genunchi',
    svg: (
      <svg viewBox="0 0 180 120" className="h-24 w-36" fill="none" aria-hidden="true">
        {/* Scaun */}
        <path d="M44 26 V74 H86 M56 74 V104 M78 74 V104" stroke="var(--text-subtle)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Persoană */}
        <circle cx="62" cy="24" r="8" stroke="var(--color-amber-accent)" strokeWidth="2.5" />
        <path d="M60 32 L56 68 H92 L96 102" stroke="var(--text-ink)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Unghi 90 */}
        <path d="M58 58 H68 V68" stroke="var(--color-amber-accent)" strokeWidth="1.5" />
        {/* Masă și monitor */}
        <path d="M108 60 H156 M132 60 V104" stroke="var(--text-subtle)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M142 36 V54 M134 54 H148" stroke="var(--text-ink)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'ecran',
    title: 'Monitorul la nivelul ochilor',
    summary:
      'Marginea superioară a ecranului trebuie să fie la înălțimea privirii, la o distanță de aproximativ un braț întins. Evită aplecarea gâtului înainte.',
    metric: '50–70 cm distanță optimă',
    svg: (
      <svg viewBox="0 0 180 120" className="h-24 w-36" fill="none" aria-hidden="true">
        <circle cx="48" cy="40" r="10" stroke="var(--text-ink)" strokeWidth="2.5" />
        <path d="M48 50 V98" stroke="var(--text-subtle)" strokeWidth="2.5" strokeLinecap="round" />
        {/* Linie privire */}
        <path d="M62 38 H134" stroke="var(--color-amber-accent)" strokeWidth="2" strokeDasharray="4 4" />
        {/* Ecran */}
        <rect x="136" y="34" width="12" height="44" rx="2" stroke="var(--text-ink)" strokeWidth="2.5" />
        <path d="M142 78 V94 M126 94 H156" stroke="var(--text-subtle)" strokeWidth="2.5" strokeLinecap="round" />
        {/* Săgeată distanță */}
        <path d="M66 76 H128 M66 76 L72 72 M66 76 L72 80 M128 76 L122 72 M128 76 L122 80" stroke="var(--color-amber-accent)" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'incheieturi',
    title: 'Antebrațe paralele, încheieturi drepte',
    summary:
      'Menține încheieturile în linie dreaptă cu antebrațul — nu le îndoi în sus sau în jos. Lasă degetele ușor curbate deasupra rândului de bază.',
    metric: '0° deviație a încheieturii',
    svg: (
      <svg viewBox="0 0 180 120" className="h-24 w-36" fill="none" aria-hidden="true">
        {/* Masă */}
        <path d="M22 84 H158" stroke="var(--text-subtle)" strokeWidth="2.5" strokeLinecap="round" />
        {/* Tastatură joasă */}
        <path d="M98 78 H144 L148 84 H94 Z" stroke="var(--text-ink)" strokeWidth="2" strokeLinejoin="round" />
        {/* Braț drept */}
        <path d="M24 62 H92 C104 62 110 66 116 74" stroke="var(--text-ink)" strokeWidth="3" strokeLinecap="round" />
        {/* Linie referință dreaptă */}
        <path d="M24 54 H116" stroke="var(--color-amber-accent)" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="116" cy="74" r="3" fill="var(--color-amber-accent)" />
      </svg>
    ),
  },
  {
    id: 'pauze',
    title: 'Regula 20-20-20 și relaxarea mâinilor',
    summary:
      'La fiecare 20 de minute de tastare intensă, privește un obiect aflat la cel puțin 6 metri timp de 20 de secunde și scutură ușor palmele și umerii.',
    metric: 'Pauză scurtă la fiecare 20 min',
    svg: (
      <svg viewBox="0 0 180 120" className="h-24 w-36" fill="none" aria-hidden="true">
        <circle cx="90" cy="60" r="36" stroke="var(--border-line)" strokeWidth="3" />
        <path
          d="M90 24 A36 36 0 0 1 124 72"
          stroke="var(--color-amber-accent)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path d="M90 60 V40 M90 60 L106 68" stroke="var(--text-ink)" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="90" cy="60" r="3" fill="var(--color-amber-accent)" />
      </svg>
    ),
  },
];

const TRAINING_STEPS = [
  {
    num: '01.',
    title: 'Acuratețea înaintea vitezei',
    detail:
      'Țintește mai întâi 96–98% acuratețe în testele scurte de 30s. Viteza reală apare natural atunci când degetele nu mai ezită și nu mai apeși des Backspace.',
  },
  {
    num: '02.',
    title: 'Ancorează arătătoarele pe F și J',
    detail:
      'Găsește mereu proeminențele tactile de pe tastele F și J fără să privești tastatura. Restul degetelor se așază automat pe A, S, D și K, L, ;.',
  },
  {
    num: '03.',
    title: 'Evită să privești tastele',
    detail:
      'Urmărește doar tastatura virtuală de pe ecran în primele zile. Memoria musculară se formează mult mai rapid atunci când privirea rămâne pe text.',
  },
  {
    num: '04.',
    title: 'Exersează ritmic câte 10 minute zilnic',
    detail:
      'Sesiunile scurte și constante bat antrenamentele lungi făcute rar. Folosește obiectivul zilnic din pagina Progres pentru continuitate.',
  },
  {
    num: '05.',
    title: 'Atacă literele care îți scad ritmul',
    detail:
      'După câteva sesiuni, activează modul Taste slabe. Cuvintele românești generate vor include exact literele pe care le ratezi cel mai des.',
  },
];

export function ErgonomicsView() {
  const [selectedFinger, setSelectedFinger] = useState<FingerId>('l-index');
  const activeInfo = FINGER_INFO[selectedFinger];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-12">
      {/* Introducere */}
      <section className="border-b border-line pb-8">
        <h1 className="text-balance text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Ergonomie și poziția corectă a mâinilor
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
          Viteza constantă la tastatură vine din relaxare și aliniere corectă, nu din apăsări
          puternice. Aplică aceste repere simple pentru a tasta rapid fără oboseală în încheieturi
          sau umeri.
        </p>
      </section>

      {/* Ghid postură */}
      <section className="grid gap-8 md:grid-cols-2">
        {POSTURE_GUIDES.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-4 border-b border-line pb-7 sm:flex-row sm:items-center sm:gap-6"
          >
            <div className="flex shrink-0 items-center justify-center rounded-xl border border-line bg-surface/60 p-2">
              {item.svg}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-mono text-accent">{item.metric}</div>
              <h2 className="mt-1 text-base font-semibold text-ink">{item.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {item.summary}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Hartă interactivă a degetelor */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Poziția de bază: ASDF — JKL;
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Selectează un deget mai jos pentru a vedea ce taste îi aparțin și cum se întoarce
              mereu pe rândul de bază.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {FINGER_ORDER.map((fingerId) => {
            const info = FINGER_INFO[fingerId];
            const isSelected = selectedFinger === fingerId;
            return (
              <button
                key={fingerId}
                type="button"
                onClick={() => setSelectedFinger(fingerId)}
                className={`focus-ring inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'border-accent bg-accent-soft text-ink'
                    : 'border-line bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-[3px]"
                  style={{ backgroundColor: info.cssVar }}
                  aria-hidden="true"
                />
                <span>{info.label}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-line bg-surface/40 px-4 py-3 text-sm text-ink-muted">
          <span className="font-semibold text-ink">{activeInfo.label}:</span>{' '}
          {activeInfo.tip}
        </div>

        <VirtualKeyboard
          activeFinger={selectedFinger}
          onSelectFinger={(f) => setSelectedFinger(f || 'l-index')}
          interactiveLegend
        />
      </section>

      {/* Rutină practică */}
      <section className="flex flex-col gap-6 border-t border-line pt-8">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            5 reguli simple pentru progres rapid
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Recomandări practice pe care le poți aplica direct în testele zilnice.
          </p>
        </div>

        <div className="divide-y divide-line">
          {TRAINING_STEPS.map((step) => (
            <div
              key={step.num}
              className="grid gap-2 py-4 sm:grid-cols-[260px_1fr] sm:items-baseline sm:gap-8"
            >
              <h3 className="text-sm font-semibold text-ink">
                <span className="mr-2 font-mono text-accent">{step.num}</span>
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-ink-muted">{step.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
