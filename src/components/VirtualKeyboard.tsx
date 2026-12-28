import { useMemo } from 'react';
import {
  FINGER_INFO,
  FINGER_ORDER,
  KEYBOARD_ROWS,
  charNeedsShift,
  getFingerForChar,
  normalizeKeyForBoard,
} from '../data/keyboardLayout';
import type { FingerId } from '../types';

interface VirtualKeyboardProps {
  nextChar?: string;
  lastPress?: { key: string; correct: boolean; stamp: number } | null;
  activeFinger?: FingerId | null;
  onSelectFinger?: (finger: FingerId | null) => void;
  interactiveLegend?: boolean;
  compact?: boolean;
}

export function VirtualKeyboard({
  nextChar = '',
  lastPress = null,
  activeFinger = null,
  onSelectFinger,
  interactiveLegend = false,
  compact = false,
}: VirtualKeyboardProps) {
  const targetCode = useMemo(() => normalizeKeyForBoard(nextChar), [nextChar]);
  const needsShift = useMemo(() => charNeedsShift(nextChar), [nextChar]);
  const targetFinger = useMemo(() => (nextChar ? getFingerForChar(nextChar) : null), [nextChar]);
  const pressedCode = useMemo(
    () => (lastPress ? normalizeKeyForBoard(lastPress.key) : ''),
    [lastPress],
  );

  const displayFinger = activeFinger || targetFinger;
  const activeFingerInfo = displayFinger ? FINGER_INFO[displayFinger] : null;

  return (
    <div className="w-full select-none">
      {/* Legendă scurtă cu degetul recomandat */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {FINGER_ORDER.map((fingerId) => {
            const info = FINGER_INFO[fingerId];
            const isHighlighted = displayFinger === fingerId;
            return (
              <button
                key={fingerId}
                type="button"
                onClick={
                  interactiveLegend && onSelectFinger
                    ? () => onSelectFinger(activeFinger === fingerId ? null : fingerId)
                    : undefined
                }
                className={`focus-ring inline-flex items-center gap-1.5 whitespace-nowrap transition-opacity ${
                  interactiveLegend ? 'cursor-pointer' : 'cursor-default'
                } ${displayFinger && !isHighlighted ? 'opacity-45 hover:opacity-80' : 'opacity-100'}`}
              >
                <span
                  className="inline-block h-2 w-2 rounded-[2px]"
                  style={{ backgroundColor: info.cssVar }}
                  aria-hidden="true"
                />
                <span className={isHighlighted ? 'font-medium text-ink' : ''}>
                  {info.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {activeFingerInfo && (
          <div className="text-xs text-ink-muted">
            <span className="font-medium text-ink">{activeFingerInfo.label}</span>
            {needsShift && !activeFinger && (
              <span>
                <span aria-hidden="true"> · </span>
                + Shift
              </span>
            )}
          </div>
        )}
      </div>

      {/* Grila de taste */}
      <div
        className={`w-full rounded-xl border border-line bg-surface/60 ${
          compact ? 'p-2.5 sm:p-3' : 'p-3 sm:p-4'
        }`}
        aria-label="Tastatura virtuala cu zone colorate pe degete"
      >
        <div className="flex flex-col gap-1.5">
          {KEYBOARD_ROWS.map((row, rowIndex) => (
            <div key={rowIndex} className="flex w-full gap-1.5">
              {row.map((keyDef) => {
                const fingerMeta = FINGER_INFO[keyDef.finger];
                const isShiftTarget =
                  needsShift && (keyDef.code === 'shift' || keyDef.code === 'shift-r');
                const isTarget =
                  !activeFinger && (targetCode === keyDef.code || isShiftTarget);
                const isFingerSelected = activeFinger === keyDef.finger;
                const isPressed =
                  !activeFinger &&
                  lastPress &&
                  pressedCode === keyDef.code &&
                  keyDef.code !== 'shift-r';

                const dimmed = activeFinger !== null && !isFingerSelected;

                let stateClasses =
                  'bg-surface border-line text-ink-muted';
                if (isPressed && lastPress?.correct) {
                  stateClasses =
                    'bg-ok/15 border-ok text-ok scale-[0.95]';
                } else if (isPressed && !lastPress?.correct) {
                  stateClasses =
                    'bg-err/15 border-err text-err scale-[0.95]';
                } else if (isTarget) {
                  stateClasses =
                    'bg-accent-soft border-accent text-ink font-semibold';
                } else if (isFingerSelected) {
                  stateClasses =
                    'bg-surface-elevated border-line text-ink font-medium';
                }

                return (
                  <div
                    key={`${rowIndex}-${keyDef.code}`}
                    className={`relative flex min-w-0 items-center justify-center rounded-md border font-mono transition-transform duration-100 ${
                      keyDef.width || 'flex-1'
                    } ${compact ? 'h-9 text-[11px] sm:h-10 sm:text-xs' : 'h-10 text-xs sm:h-11 sm:text-[13px]'} ${stateClasses} ${
                      dimmed ? 'opacity-30' : 'opacity-100'
                    }`}
                  >
                    <span className="truncate px-0.5">{keyDef.label}</span>

                    {/* Bară discretă jos în culoarea degetului */}
                    <span
                      className="pointer-events-none absolute right-1.5 bottom-1 left-1.5 h-[2px] rounded-full transition-opacity"
                      style={{
                        backgroundColor: isTarget ? 'var(--color-amber-accent)' : fingerMeta.cssVar,
                        opacity: isTarget || isFingerSelected ? 0.95 : 0.45,
                      }}
                      aria-hidden="true"
                    />

                    {/* Marcaj tactil pentru tastele F și J */}
                    {keyDef.isBump && (
                      <span
                        className="pointer-events-none absolute bottom-2 left-1/2 h-[2px] w-2.5 -translate-x-1/2 rounded-full bg-ink/70"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
