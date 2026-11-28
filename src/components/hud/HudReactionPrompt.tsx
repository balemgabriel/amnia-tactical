'use client';

import { useGameCommands, useGameState } from '@/state/gameStore';

/** Prompt modal de reação: aparece só quando o combate pede uma decisão. */
export function HudReactionPrompt() {
  const state = useGameState();
  const commands = useGameCommands();

  if (state?.phase !== 'REACTION_PROMPT' || !state.pendingReaction) {
    return null;
  }

  const { pendingReaction } = state;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reaction-title"
    >
      <div className="w-full max-w-md space-y-3 rounded-xl border-2 border-amber-400/70 bg-slate-900 p-4 shadow-2xl">
        <div>
          <h2 id="reaction-title" className="text-sm font-bold text-amber-300">
            Reação defensiva
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            {pendingReaction.attackerName} acertou o ataque ({pendingReaction.potentialDamage} dano).
          </p>
          <p className="mt-1 font-mono text-[11px] text-slate-500">
            [{pendingReaction.attackerRoll.rolls.join(', ')}] →{' '}
            {pendingReaction.attackerRoll.successes} sucessos • MoS{' '}
            {pendingReaction.attackerRoll.mos >= 0
              ? `+${pendingReaction.attackerRoll.mos}`
              : pendingReaction.attackerRoll.mos}
          </p>
        </div>

        {pendingReaction.canStandardReaction ? (
          <button
            type="button"
            onClick={() => commands?.resolveReaction('STANDARD')}
            className="w-full rounded-lg bg-sky-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
          >
            Reação Padrão (1 PA • {state.player.defenseDice}d6)
          </button>
        ) : (
          <div className="space-y-1.5">
            <p className="text-[11px] text-slate-400">
              Sem PA para reação padrão — escolha uma reação desesperada:
            </p>
            <button
              type="button"
              onClick={() => commands?.resolveReaction('DESPERATE', 'TAKE_DAMAGE')}
              className="w-full rounded bg-rose-600 px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-rose-500"
            >
              Desesperada (0 PA): -1 PV
            </button>
            <button
              type="button"
              onClick={() => commands?.resolveReaction('DESPERATE', 'EXHAUSTED')}
              className="w-full rounded bg-orange-600 px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-orange-500"
            >
              Desesperada (0 PA): Exausto (-1d6)
            </button>
            <button
              type="button"
              onClick={() => commands?.resolveReaction('DESPERATE', 'ADVANCE_CLOCK')}
              className="w-full rounded bg-purple-600 px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-purple-500"
            >
              Desesperada (0 PA): +1 Relógio
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => commands?.resolveReaction('NONE')}
          className="w-full rounded bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
        >
          Não reagir
        </button>
      </div>
    </div>
  );
}
