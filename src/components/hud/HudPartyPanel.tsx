'use client';

import { heightLabel } from '@/game/verticality';
import { useGameCommands, useGameState } from '@/state/gameStore';
import type { PartyMemberSummary } from '@/types/game';
import { MAX_COMPANIONS } from '@/types/shop';

import { HudMeter } from './HudMeter';
import { HudTooltip } from './HudTooltip';
import { getPartyFallback } from './hudView';

const MIN_SLOTS = 3;

/** Lateral do grupo. Hoje o combate tem 1 personagem; os demais são slots visuais. */
export function HudPartyPanel() {
  const state = useGameState();
  const commands = useGameCommands();
  const members: PartyMemberSummary[] = state?.party ??
    (state?.player ? getPartyFallback(state.player) : []);
  const slotCount = Math.max(MIN_SLOTS, members.length);

  return (
    <section
      aria-label="Grupo"
      className="hud-panel p-3"
    >
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-slate-400">
          Grupo
        </h2>
        <span className="text-[length:var(--hud-sm)] text-slate-600">
          {members.length || 1}/{slotCount}
        </span>
      </div>

      <div className="space-y-2">
        {Array.from({ length: slotCount }).map((_, index) => {
          const member = members[index];
          if (!member) {
            return (
              <div
                key={`empty-${index}`}
                className="flex items-center gap-2 rounded-lg border border-dashed border-slate-800 bg-slate-950/40 p-2 opacity-60"
              >
                <div className="h-[4vmin] w-[4vmin] shrink-0 rounded-md border border-slate-800 bg-slate-900" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[length:var(--hud-sm)] text-slate-600">Slot vazio</p>
                  <p className="text-[length:var(--hud-sm)] text-slate-700">Aguardando personagem</p>
                </div>
              </div>
            );
          }

          const canSwitch =
            Boolean(commands?.selectPartyMember) && !member.isActive;

          return (
            <button
              key={member.id}
              type="button"
              aria-disabled={!canSwitch}
              aria-pressed={member.isActive}
              onClick={() => {
                if (canSwitch) commands?.selectPartyMember?.(member.id);
              }}
              className={`w-full rounded-lg border p-2 text-left outline-none transition ${
                member.isActive
                  ? 'border-sky-500/60 bg-sky-500/10 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.2)]'
                  : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
              } ${canSwitch ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <div className="flex items-center gap-2">
                {/* TODO(assets): trocar o initials por <Image src={member.portraitUrl} />. */}
                <div
                  className={`flex h-[4vmin] w-[4vmin] shrink-0 items-center justify-center rounded-md border text-[length:var(--hud-sm)] font-bold ${
                    member.isActive
                      ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                  aria-hidden="true"
                >
                  {member.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="truncate text-[length:var(--hud-sm)] font-semibold text-slate-200">
                      {member.name}
                    </p>
                    {member.isActive && (
                      <span className="rounded bg-sky-500/20 px-1 py-0.5 text-[length:var(--hud-xs)] font-bold uppercase text-sky-300">
                        Ativo
                      </span>
                    )}
                  </div>
                  <HudMeter
                    compact
                    label="HP"
                    value={member.pv}
                    max={member.maxPv}
                    shield={member.shield ?? 0}
                    tone="emerald"
                  />
                </div>
              </div>

              {member.conditions.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {member.conditions.map((condition) => (
                    <HudTooltip
                      key={condition}
                      label={condition}
                      details={['Condição ativa — ver detalhes no topo.']}
                      side="right"
                    >
                      <span className="cursor-help rounded border border-amber-500/40 bg-amber-500/10 px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold text-amber-300">
                        {condition}
                      </span>
                    </HudTooltip>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {state?.companions && state.companions.length > 0 && (
        <p className="mt-2 text-[length:var(--hud-sm)] text-slate-500">
          Companheiros {state.companions.length}/{MAX_COMPANIONS} ·{' '}
          {state.companions
            .map((companion) => {
              const role =
                companion.role === 'healer'
                  ? 'curandeiro'
                  : companion.role === 'attacker'
                    ? 'atacante'
                    : 'apoio';
              return `${companion.name} (${role})`;
            })
            .join(' · ')}
        </p>
      )}

      {(state?.playerElevation ?? 0) > 0 && (
        <p className="mt-2 text-[length:var(--hud-sm)] text-slate-500">
          Altura: {heightLabel(state?.playerElevation ?? 0)} (Z=
          {state?.playerElevation ?? 0}) · botão direito em tiles elevados para Subir,
          Pular ou Escalar.
        </p>
      )}
    </section>
  );
}
