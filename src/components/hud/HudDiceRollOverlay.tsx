'use client';

import { useEffect, useState } from 'react';

import { getDoubleSixBonus } from '@/game/dice';
import { useGameCommands, useGameState } from '@/state/gameStore';
import type { DiceRollDisplay, DiceRollResult } from '@/types/game';

const ROLL_INTERVAL_MS = 80;
const ROLL_DURATION_MS = 720;
const ROLL_TICKS = Math.floor(ROLL_DURATION_MS / ROLL_INTERVAL_MS);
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
  /** Meta de sucessos quando a defesa é uma dificuldade, não uma rolagem. */
  difficulty?: number;
  /** Dados que acabaram de ser re-rolados pelo Ímpeto do Perfeccionista. */
  highlightedIndices?: number[];
}

function DiceColumn({
  label,
  name,
  roll,
  rolling,
  tick,
  tone,
  difficulty,
  highlightedIndices = [],
}: DiceColumnProps) {
  const accent =
    tone === 'attacker'
      ? 'border-sky-500/40 bg-sky-500/5 text-sky-200'
      : 'border-purple-500/40 bg-purple-500/5 text-purple-200';

  return (
    <div className={`min-w-0 rounded-lg border p-[1vmin] ${accent}`}>
      <p className="text-[length:var(--hud-xs)] font-bold uppercase tracking-widest opacity-80">
        {label}
      </p>
      <p className="truncate text-[length:var(--hud-sm)] font-semibold text-slate-100">
        {name}
      </p>
      <div className="mt-[0.7vmin] flex min-h-[3vmin] flex-wrap items-center gap-[0.5vmin]">
        {roll ? (
          <>
            {roll.rolls.slice(0, MAX_FACES).map((value, index) => {
              const highlighted =
                tone === 'attacker' && highlightedIndices.includes(index);
              return (
                <span
                  key={index}
                  aria-hidden="true"
                  className={`flex h-[3vmin] w-[3vmin] items-center justify-center rounded border font-mono text-[length:var(--hud-sm)] font-bold shadow-md ${
                    highlighted
                      ? 'border-rose-400 bg-rose-200 text-rose-900 ring-1 ring-rose-400/60'
                      : 'border-brass bg-slate-100 text-slate-950'
                  } ${rolling ? 'dice-rolling' : 'dice-settle'}`}
                >
                  {faceFor(value, index, tick, rolling)}
                </span>
              );
            })}
            {roll.rolls.length > MAX_FACES && (
              <span className="font-mono text-[length:var(--hud-sm)] text-slate-500">
                +{roll.rolls.length - MAX_FACES}
              </span>
            )}
          </>
        ) : difficulty !== undefined ? (
          <span className="rounded border border-dashed border-slate-500 bg-slate-900/70 px-[1vmin] py-[0.4vmin] text-[length:var(--hud-sm)] font-semibold text-slate-300">
            Meta: {difficulty} sucesso{difficulty === 1 ? '' : 's'}
          </span>
        ) : (
          <span className="text-[length:var(--hud-sm)] text-slate-600">sem rolagem</span>
        )}
      </div>
      <p className="mt-1 font-mono text-[length:var(--hud-sm)] text-slate-400">
        {roll
          ? `${roll.successes} sucs${getDoubleSixBonus(roll.rolls) > 0 ? ` (+${getDoubleSixBonus(roll.rolls)} de 6 duplo)` : ''} • MoS ${roll.mos >= 0 ? `+${roll.mos}` : roll.mos}`
          : '—'}
      </p>
      {roll && roll.tier === 'CRITICAL' && getDoubleSixBonus(roll.rolls) > 0 && (
        <p className="text-[length:var(--hud-xs)] font-bold text-amber-300">
          Crítico por dupla de 6
        </p>
      )}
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

/**
 * Mostra o confronto de dados e espera a decisão do jogador.
 * O overlay não se fecha sozinho: `Continuar` aplica o resultado final e
 * `Re-rolar` gasta 1 Ímpeto para trocar até 2 dados falhos (quantas vezes
 * quiser), sem aplicar efeitos antes da confirmação.
 */
export function HudDiceRollOverlay() {
  const state = useGameState();
  const commands = useGameCommands();
  const roll = state?.diceRoll ?? null;
  const decision = roll?.decision ?? null;
  const impetus = state?.player.impetus ?? 0;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!roll) return;
    setTick(0);
    const interval = window.setInterval(
      () => setTick((current) => current + 1),
      ROLL_INTERVAL_MS,
    );
    const settleTimeout = window.setTimeout(() => {
      window.clearInterval(interval);
      setTick(ROLL_TICKS);
    }, ROLL_DURATION_MS);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(settleTimeout);
    };
    // Re-rolagens mantêm o mesmo id: não reiniciam a animação.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roll?.id]);

  if (!roll) return null;

  const rolling = tick < ROLL_TICKS;
  const freeReroll = (decision?.rerollCost ?? 1) === 0;
  const canReroll =
    Boolean(decision) &&
    Boolean(commands) &&
    impetus >= (decision?.rerollCost ?? 1) &&
    (decision?.failedDice ?? 0) > 0;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute left-[1vmin] top-[1vmin] z-40 w-[min(24rem,38vw,calc(100%-2vmin))]"
    >
      <div className="hud-panel p-[1.2vmin]">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-slate-200">
            {roll.label}
          </p>
          <p className="shrink-0 text-[length:var(--hud-xs)] font-semibold uppercase tracking-widest text-slate-600">
            {decision ? 'decisão pendente' : 'ataque vs defesa'}
          </p>
        </div>

        <div className="mt-[1vmin] grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[1vmin]">
          <DiceColumn
            label="Atacante"
            name={roll.attackerName}
            roll={roll.attackerRoll}
            rolling={rolling}
            tick={tick}
            tone="attacker"
            highlightedIndices={decision?.lastRerolledIndices}
          />
          <span className="font-black text-slate-600">VS</span>
          <DiceColumn
            label="Defensor"
            name={roll.defenderName}
            roll={roll.defenderRoll}
            rolling={rolling}
            tick={tick}
            tone="defender"
            difficulty={roll.defenderDifficulty ?? roll.attackerRoll.difficulty}
          />
        </div>

        <p
          className={`mt-2 text-center text-[length:var(--hud-sm)] font-bold ${RESULT_TONES[roll.tone]} ${
            rolling ? 'opacity-40' : 'opacity-100'
          }`}
        >
          {rolling ? 'rolando…' : roll.result}
        </p>

        {decision && (
          <div className="mt-[1vmin] rounded-lg border border-rose-500/30 bg-rose-500/10 px-[1vmin] py-[0.7vmin]">
            <p className="text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-rose-200">
              {freeReroll ? 'Atributo-chave Carisma' : 'Ímpeto do Perfeccionista'}
            </p>
            <p className="text-[length:var(--hud-sm)] text-rose-100/80">
              {freeReroll
                ? '1 re-rolagem grátis por rodada • '
                : '1 Ímpeto re-rola até 2 dados falhos • '}
              re-rolagens: {decision.rerollsUsed}
            </p>
          </div>
        )}

        <div className="pointer-events-auto mt-[1vmin] flex items-center justify-end gap-[1vmin]">
          {decision && (
            <button
              type="button"
              disabled={!canReroll}
              onClick={(event) => {
                event.currentTarget.blur();
                commands?.rerollFailedDice();
              }}
              className="rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[length:var(--hud-sm)] font-bold text-rose-200 hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-slate-800/60 disabled:text-slate-500"
            >
              Re-rolar ({freeReroll ? 'grátis' : `${decision.rerollCost} Ímpeto`}) ·{' '}
              {impetus} disp.
              <kbd className="ml-1 rounded border border-current/30 px-1 font-mono text-[length:var(--hud-xs)]">
                R
              </kbd>
            </button>
          )}
          <button
            type="button"
            onClick={(event) => {
              event.currentTarget.blur();
              commands?.confirmDiceRoll();
            }}
            className="rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-1 text-[length:var(--hud-sm)] font-bold text-sky-200 hover:bg-sky-500/25"
          >
            Continuar
            <kbd className="ml-1 rounded border border-current/30 px-1 font-mono text-[length:var(--hud-xs)]">
              Enter
            </kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
