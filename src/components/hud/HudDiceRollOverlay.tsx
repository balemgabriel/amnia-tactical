'use client';

import { useEffect, useState } from 'react';

import { useGameState } from '@/state/gameStore';
import type { DiceRollDisplay, DiceRollResult } from '@/types/game';

const ROLL_INTERVAL_MS = 80;
const ROLL_DURATION_MS = 720;
const ROLL_TICKS = Math.floor(ROLL_DURATION_MS / ROLL_INTERVAL_MS);
const HIDE_DELAY_MS = 1800;
const MAX_FACES = 8;

function faceFor(value: number, index: number, tick: number, rolling: boolean) {
  if (!rolling) return value;
  return 1 + ((value + tick * 2 + index * 3) % 6);
}

interface DiceColumnProps {
  label: string;
  name: string;
  roll: DiceRollResult | null;
  rolling: boolean;
  tick: number;
  tone: 'attacker' | 'defender';
}

function DiceColumn({
  label,
  name,
  roll,
  rolling,
  tick,
  tone,
}: DiceColumnProps) {
  const accent =
    tone === 'attacker'
      ? 'border-sky-500/40 bg-sky-500/5 text-sky-200'
      : 'border-purple-500/40 bg-purple-500/5 text-purple-200';

  return (
    <div className={`min-w-0 rounded-lg border p-2 ${accent}`}>
      <p className="text-[9px] font-bold uppercase tracking-widest opacity-80">
        {label}
      </p>
      <p className="truncate text-[11px] font-semibold text-slate-100">
        {name}
      </p>
      <div className="mt-1.5 flex min-h-7 flex-wrap items-center gap-1">
        {roll ? (
          <>
            {roll.rolls.slice(0, MAX_FACES).map((value, index) => (
              <span
                key={index}
                aria-hidden="true"
                className={`flex h-6 w-6 items-center justify-center rounded border border-slate-600 bg-slate-900 font-mono text-[11px] font-bold text-slate-100 shadow ${
                  rolling ? 'dice-rolling' : 'dice-settle'
                }`}
              >
                {faceFor(value, index, tick, rolling)}
              </span>
            ))}
            {roll.rolls.length > MAX_FACES && (
              <span className="font-mono text-[10px] text-slate-500">
                +{roll.rolls.length - MAX_FACES}
              </span>
            )}
          </>
        ) : (
          <span className="text-[11px] text-slate-600">sem rolagem</span>
        )}
      </div>
      <p className="mt-1 font-mono text-[10px] text-slate-400">
        {roll
          ? `${roll.successes} sucs • MoS ${roll.mos >= 0 ? `+${roll.mos}` : roll.mos}`
          : '—'}
      </p>
    </div>
  );
}

const RESULT_TONES: Record<DiceRollDisplay['tone'], string> = {
  info: 'text-slate-200',
  player: 'text-sky-200',
  enemy: 'text-rose-200',
  arcane: 'text-purple-200',
  reaction: 'text-amber-200',
  error: 'text-red-300',
};

/** Animação curta: os dados giram e param antes do resultado aparecer. */
export function HudDiceRollOverlay() {
  const roll = useGameState()?.diceRoll ?? null;
  const [tick, setTick] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!roll) {
      setVisible(false);
      return;
    }
    setTick(0);
    setVisible(true);
    const interval = window.setInterval(
      () => setTick((current) => current + 1),
      ROLL_INTERVAL_MS,
    );
    const settleTimeout = window.setTimeout(() => {
      window.clearInterval(interval);
      setTick(ROLL_TICKS);
    }, ROLL_DURATION_MS);
    const hideTimeout = window.setTimeout(
      () => setVisible(false),
      HIDE_DELAY_MS,
    );
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(settleTimeout);
      window.clearTimeout(hideTimeout);
    };
  }, [roll, roll?.id]);

  if (!roll || !visible) return null;

  const rolling = tick < ROLL_TICKS;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute left-2 top-2 z-40 w-[min(22rem,62%)]"
    >
      <div className="rounded-xl border border-slate-700 bg-slate-950/95 p-3 shadow-2xl backdrop-blur">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-[11px] font-bold uppercase tracking-wide text-slate-200">
            {roll.label}
          </p>
          <p className="shrink-0 text-[9px] font-semibold uppercase tracking-widest text-slate-600">
            ataque vs defesa
          </p>
        </div>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          <DiceColumn
            label="Atacante"
            name={roll.attackerName}
            roll={roll.attackerRoll}
            rolling={rolling}
            tick={tick}
            tone="attacker"
          />
          <span className="font-black text-slate-600">VS</span>
          <DiceColumn
            label="Defensor"
            name={roll.defenderName}
            roll={roll.defenderRoll}
            rolling={rolling}
            tick={tick}
            tone="defender"
          />
        </div>
        <p
          className={`mt-2 text-center text-xs font-bold ${RESULT_TONES[roll.tone]} ${
            rolling ? 'opacity-40' : 'opacity-100'
          }`}
        >
          {rolling ? 'rolando…' : roll.result}
        </p>
      </div>
    </div>
  );
}
