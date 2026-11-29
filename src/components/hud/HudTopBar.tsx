'use client';

import { useGameState } from '@/state/gameStore';
import type { TurnPhase } from '@/types/game';

import { HudMeter } from './HudMeter';
import { HudTooltip } from './HudTooltip';
import { getPlayerConditions } from './hudView';

const PHASE_LABELS: Record<TurnPhase, string> = {
  PLAYER_TURN: 'Seu turno',
  ANIMATING: 'Animando',
  ENEMY_TURN: 'Turno inimigo',
  REACTION_PROMPT: 'Reação!',
  VICTORY: 'Vitória',
  DEFEAT: 'Derrota',
};

const PHASE_CLASSES: Record<TurnPhase, string> = {
  PLAYER_TURN: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  ANIMATING: 'bg-slate-700/60 text-slate-300 ring-slate-600',
  ENEMY_TURN: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
  REACTION_PROMPT: 'bg-amber-400/15 text-amber-300 ring-amber-400/40',
  VICTORY: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  DEFEAT: 'bg-rose-600/20 text-rose-300 ring-rose-500/40',
};

const CONDITION_CLASSES = {
  danger: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  warning: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  info: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
} as const;

/** Coluna lateral esquerda: HP/escudo, recursos, turno/condições e Relógio. */
export function HudTopBar() {
  const state = useGameState();
  const player = state?.player ?? null;
  const conditions = player ? getPlayerConditions(player) : [];
  const clock = state?.enemyClock ?? 0;
  const clockMax = Math.max(1, state?.enemyClockMax ?? 8);
  const phase = state?.phase ?? 'ANIMATING';
  const activeInitiative = state?.initiative.find(
    (entry) => entry.id === state.activeInitiativeId,
  );

  return (
    <section
      aria-label="Status e turno"
      className="hud-panel p-[1.2vmin]"
    >
      <div className="flex items-start gap-[1vmin]">
        {/* TODO(assets): retrato/emblema do personagem ativo. */}
        <div className="hud-portrait flex h-[4.5vmin] w-[4.5vmin] shrink-0 items-center justify-center text-[length:var(--hud-icon-sm)] text-sky-300">
          ⚔
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[length:var(--hud-md)] text-slate-50">
            {player?.name ?? 'Carregando personagem…'}
          </p>
          <p className="truncate text-[length:var(--hud-sm)] text-slate-500">
            {activeInitiative
              ? `${activeInitiative.card.label} · ${activeInitiative.actor.label}`
              : 'Iniciativa: aguardando cartas'}
          </p>
        </div>
      </div>

      <div className="mt-[1vmin] flex flex-wrap items-center gap-[0.7vmin]">
        <span
          className={`rounded-[3px] px-[1vmin] py-[0.3vmin] text-[length:var(--hud-sm)] font-bold ring-1 ${PHASE_CLASSES[phase]}`}
        >
          {PHASE_LABELS[phase]}
        </span>
        <span className="rounded-full bg-slate-800 px-[1vmin] py-[0.3vmin] text-[length:var(--hud-sm)] font-semibold text-slate-300">
          Turno {state?.turnNumber ?? 1}
        </span>
        <HudTooltip
          label="Relógio de Catástrofe"
          details={[
            'Avança 1 passo por turno inimigo.',
            'Não há ação para reduzi-lo: planeje o combate antes da crise.',
          ]}
          footer="Ao chegar no máximo, a cena entra em crise."
        >
          <span
            tabIndex={0}
            className="flex cursor-help items-center gap-[0.5vmin] rounded-full bg-slate-800 px-[1vmin] py-[0.3vmin] font-mono text-[length:var(--hud-sm)] text-rose-300 outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            aria-label={`Relógio de Catástrofe: ${clock} de ${clockMax}`}
          >
            <span className="text-[length:var(--hud-xs)] uppercase text-slate-400">Relógio</span>
            {clock}/{clockMax}
          </span>
        </HudTooltip>
      </div>

      <div className="mt-[1vmin] grid grid-cols-2 gap-x-[0.8vmin] gap-y-[0.7vmin]">
        <HudMeter
          compact
          label="HP"
          value={player?.pv ?? 0}
          max={player?.maxPv ?? 1}
          shield={player?.shield ?? 0}
          tone="emerald"
        />
        <HudMeter
          compact
          label="PM"
          value={player?.pm ?? 0}
          max={player?.maxPm ?? 1}
          tone="purple"
        />
        <HudMeter
          compact
          label="Ímpeto"
          value={player?.impetus ?? 0}
          max={player?.maxImpetus ?? 1}
          tone="rose"
        />
        <HudMeter
          compact
          label="Limiar"
          value={player?.arcaneHeat ?? 0}
          max={player?.arcaneLimit ?? 7}
          tone={(player?.arcaneHeat ?? 0) > (player?.arcaneLimit ?? 7) ? 'rose' : 'amber'}
          note={
            player?.magicLocked
              ? 'Magias travadas.'
              : undefined
          }
        />
      </div>

      {conditions.length > 0 && (
        <div className="mt-[1vmin] flex flex-wrap items-center gap-[0.7vmin]">
          {conditions.map((condition) => (
            <HudTooltip
              key={condition.id}
              label={condition.label}
              details={[condition.hint]}
              side="bottom"
            >
              <span
                tabIndex={0}
                className={`cursor-help rounded border px-[0.7vmin] py-[0.3vmin] text-[length:var(--hud-sm)] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${CONDITION_CLASSES[condition.tone]}`}
              >
                {condition.label}
              </span>
            </HudTooltip>
          ))}
        </div>
      )}

      <div className="mt-[1vmin] flex items-center gap-[0.5vmin]" aria-hidden="true">
        {Array.from({ length: clockMax }).map((_, index) => (
          <span
            key={index}
            className={`h-[0.6vmin] flex-1 rounded-[1px] ${
              index < clock ? 'bg-rose-500 shadow-[0_0_6px_rgba(198,62,57,0.7)]' : 'bg-slate-800'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
