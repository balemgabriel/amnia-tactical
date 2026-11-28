'use client';

import { useGameCommands, useGameState } from '@/state/gameStore';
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

/** Topo discreto: HP/escudo, recursos, turno/condições e Relógio. */
export function HudTopBar() {
  const state = useGameState();
  const commands = useGameCommands();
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
      className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2.5 shadow-lg backdrop-blur md:px-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* TODO(assets): retrato/emblema do personagem ativo. */}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-base text-sky-300">
            ⚔
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-50">
              {player?.name ?? 'Carregando personagem…'}
            </p>
            <p className="text-[11px] text-slate-500">
              {activeInitiative
                ? `Iniciativa: ${activeInitiative.card.label} · ${activeInitiative.actor.label}`
                : 'Iniciativa: aguardando cartas'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${PHASE_CLASSES[phase]}`}
          >
            {PHASE_LABELS[phase]}
          </span>
          <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
            Turno {state?.turnNumber ?? 1}
          </span>
          <HudTooltip
            label="Relógio de Catástrofe"
            details={[
              'Avança 1 passo por turno inimigo.',
              'Intervenção (1 PA) pode reduzir 2 passos.',
            ]}
            footer="Ao chegar no máximo, a cena entra em crise."
          >
            <span
              tabIndex={0}
              className="flex cursor-help items-center gap-1.5 rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-mono text-rose-300 outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              aria-label={`Relógio de Catástrofe: ${clock} de ${clockMax}`}
            >
              <span className="text-[10px] uppercase text-slate-400">Relógio</span>
              {clock}/{clockMax}
            </span>
          </HudTooltip>
          <HudTooltip
            label="Pontos de Sujeito (SP)"
            details={[
              'Gaste 1 SP para ignorar resilience no próximo ataque.',
              'O gasto só é debitado quando o ataque resolve.',
            ]}
            side="bottom"
          >
            <button
              type="button"
              onClick={() => commands?.togglePierceResilience()}
              disabled={!player || player.sp <= 0 || phase !== 'PLAYER_TURN'}
              aria-pressed={state?.pierceResilience ?? false}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-sky-400 disabled:cursor-not-allowed disabled:opacity-40 ${
                state?.pierceResilience
                  ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/50'
                  : 'bg-slate-800 text-slate-300 ring-1 ring-slate-700'
              }`}
            >
              SP {player?.sp ?? 0} · {state?.pierceResilience ? 'resilience OFF' : 'ignorar res.'}
            </button>
          </HudTooltip>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-3">
        <HudMeter
          label="HP"
          value={player?.pv ?? 0}
          max={player?.maxPv ?? 1}
          shield={player?.shield ?? 0}
          tone="emerald"
        />
        <HudMeter
          label="PM"
          value={player?.pm ?? 0}
          max={player?.maxPm ?? 1}
          tone="purple"
        />
        <HudMeter
          label={`Limiar Arcano (máx ${player?.arcaneLimit ?? 7})`}
          value={player?.arcaneHeat ?? 0}
          max={player?.arcaneLimit ?? 7}
          tone={(player?.arcaneHeat ?? 0) > (player?.arcaneLimit ?? 7) ? 'rose' : 'amber'}
          note={
            player?.magicLocked
              ? 'Suprimido: magias travadas até o próximo turno.'
              : undefined
          }
        />
      </div>

      <div className="mt-2 flex min-h-5 flex-wrap items-center gap-1.5">
        {conditions.length === 0 ? (
          <span className="text-[11px] text-slate-600">Sem condições ativas</span>
        ) : (
          conditions.map((condition) => (
            <HudTooltip
              key={condition.id}
              label={condition.label}
              details={[condition.hint]}
              side="bottom"
            >
              <span
                tabIndex={0}
                className={`cursor-help rounded border px-1.5 py-0.5 text-[10px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${CONDITION_CLASSES[condition.tone]}`}
              >
                {condition.label}
              </span>
            </HudTooltip>
          ))
        )}
      </div>

      <div className="mt-2 flex items-center gap-1" aria-hidden="true">
        {Array.from({ length: clockMax }).map((_, index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-full ${
              index < clock ? 'bg-rose-500' : 'bg-slate-800'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
