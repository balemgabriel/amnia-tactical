'use client';

import { useGameCommands, useGameState } from '@/state/gameStore';
import type { ReactionTrigger } from '@/types/game';

const TRIGGER_TITLES: Record<ReactionTrigger, string> = {
  ATTACK: 'Você foi atacado',
  PROJECTILE_SPELL: 'Projétil mágico contra você',
  ENEMY_MOVE: 'Inimigo se move ao seu alcance',
};

const TRIGGER_DESCRIPTIONS: Record<ReactionTrigger, string> = {
  ATTACK: 'Escolha uma reação para responder ao ataque.',
  PROJECTILE_SPELL: 'Você pode duelar a magia ou usar uma reação defensiva.',
  ENEMY_MOVE: 'Um inimigo dentro do seu alcance corpo a corpo está se movendo.',
};

/** Prompt modal de reação: aparece só quando o combate pede uma decisão. */
export function HudReactionPrompt() {
  const state = useGameState();
  const commands = useGameCommands();

  if (
    state?.phase !== 'REACTION_PROMPT' ||
    !state.pendingReaction ||
    !state.reactionAvailable
  ) {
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
      <div className="w-full max-w-md space-y-3 hud-panel hud-panel-alert p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 id="reaction-title" className="text-[length:var(--hud-md)] font-bold text-amber-300">
              {TRIGGER_TITLES[pendingReaction.trigger]}
            </h2>
            <span className="rounded border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[length:var(--hud-xs)] font-bold uppercase tracking-wide text-amber-200">
              1 reação grátis
            </span>
          </div>
          <p className="mt-1 text-[length:var(--hud-sm)] text-slate-300">
            {TRIGGER_DESCRIPTIONS[pendingReaction.trigger]}
          </p>
          {pendingReaction.attackerRoll && (
            <p className="mt-1 font-mono text-[length:var(--hud-sm)] text-slate-500">
              {pendingReaction.attackerName}: [{pendingReaction.attackerRoll.rolls.join(', ')}] →{' '}
              {pendingReaction.attackerRoll.successes} sucessos • {pendingReaction.potentialDamage}{' '}
              dano potencial
            </p>
          )}
          {pendingReaction.trigger === 'ENEMY_MOVE' && (
            <p className="mt-1 text-[length:var(--hud-sm)] text-slate-400">
              {pendingReaction.attackerName} está se reposicionando.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          {pendingReaction.options.map((option) => (
            <button
              key={option.type}
              type="button"
              disabled={!option.enabled}
              onClick={() => commands?.resolveReaction(option.type)}
              className={`w-full rounded px-2.5 py-1.5 text-left text-[length:var(--hud-sm)] transition ${
                option.enabled
                  ? 'border border-amber-500/50 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20'
                  : 'cursor-not-allowed border border-slate-800 bg-slate-950/60 opacity-60'
              }`}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{option.label}</span>
                {!option.enabled && option.reason && (
                  <span className="shrink-0 text-[length:var(--hud-xs)] uppercase tracking-wide text-slate-500">
                    {option.reason}
                  </span>
                )}
              </span>
              <span className="mt-0.5 block text-[length:var(--hud-sm)] leading-snug text-slate-400">
                {option.detail}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => commands?.resolveReaction('NONE')}
          className="w-full rounded bg-slate-800 px-3 py-1.5 text-[length:var(--hud-sm)] text-slate-300 hover:bg-slate-700"
        >
          Não reagir (guarda a reação para o próximo ataque)
        </button>
      </div>
    </div>
  );
}
