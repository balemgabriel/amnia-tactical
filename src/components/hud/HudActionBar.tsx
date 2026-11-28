'use client';

import { useGameState } from '@/state/gameStore';

import { buildAbilityGroups } from './abilityCatalog';
import { HudAbilitySlot } from './HudAbilitySlot';
import { HudEndTurnButton } from './HudEndTurnButton';
import { HudManobraQuickPanel } from './HudManobraQuickPanel';
import { HudPaTracker } from './HudPaTracker';

interface HudActionBarProps {
  previewCost: number | null;
  onPreviewChange: (paCost: number | null) => void;
}

/** Barra inferior: PA no topo, ações ao centro, Encerrar Turno à direita. */
export function HudActionBar({
  previewCost,
  onPreviewChange,
}: HudActionBarProps) {
  const state = useGameState();
  const { core, runes, spells, utilities } = buildAbilityGroups(state);
  const quickUtilities = utilities.filter((ability) => ability.action.command !== 'endTurn');
  const magicBar = [...runes, ...spells];

  return (
    <section
      aria-label="Barra de ações táticas"
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 shadow-lg backdrop-blur md:p-4"
    >
      <div className="mb-3 flex justify-center border-b border-slate-800 pb-3">
        <HudPaTracker
          pa={state?.player.pa ?? 0}
          maxPa={state?.player.maxPa ?? 4}
          previewCost={previewCost}
          hoveredCost={state?.hoveredCost ?? null}
          tilesPerPa={state?.movementTilesPerPa ?? 1}
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-start justify-center gap-x-4 gap-y-2">
            <div>
              <p className="mb-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500">
                Ações principais
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {core.map((ability) => (
                  <HudAbilitySlot
                    key={ability.id}
                    ability={ability}
                    onPreviewChange={onPreviewChange}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500">
                Magias &amp; itens
              </p>
              <div className="flex min-h-[2.5rem] flex-wrap justify-center gap-1">
                {magicBar.map((ability) => (
                  <HudAbilitySlot
                    key={ability.id}
                    ability={ability}
                    onPreviewChange={onPreviewChange}
                    compact
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="h-px w-full bg-slate-800" />

          <div>
            <p className="mb-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500">
              Ações rápidas
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {quickUtilities.map((ability) => (
                <HudAbilitySlot
                  key={ability.id}
                  ability={ability}
                  onPreviewChange={onPreviewChange}
                />
              ))}
            </div>
            <p className="mb-1 mt-2 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500">
              Manobras &amp; ações
            </p>
            <div className="mx-auto w-full max-w-xl">
              <HudManobraQuickPanel />
            </div>
          </div>

          <p className="text-center text-[10px] leading-relaxed text-slate-600">
            Atalhos: <span className="text-slate-400">1-3 ações</span>,{' '}
            <span className="text-slate-400">4+ runas/magias</span>,{' '}
            <span className="text-slate-400">Q/E utilitários</span>,{' '}
            <span className="text-slate-400">grupos abrem manobras</span>,{' '}
            <span className="text-slate-400">Esc fecha cards</span>,{' '}
            <span className="text-slate-400">Enter encerra</span>.
          </p>
        </div>

        <div className="flex justify-end">
          <HudEndTurnButton />
        </div>
      </div>
    </section>
  );
}
