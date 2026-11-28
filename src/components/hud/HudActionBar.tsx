'use client';

import { useGameState } from '@/state/gameStore';

import { buildAbilityGroups } from './abilityCatalog';
import { HudAbilitySlot } from './HudAbilitySlot';
import { HudManobraQuickPanel } from './HudManobraQuickPanel';
import { HudPaTracker } from './HudPaTracker';

interface HudActionBarProps {
  previewCost: number | null;
  onPreviewChange: (paCost: number | null) => void;
}

/** Base central: PA + habilidades + ações rápidas. */
export function HudActionBar({
  previewCost,
  onPreviewChange,
}: HudActionBarProps) {
  const state = useGameState();
  const { core, runes, spells, utilities } = buildAbilityGroups(state);

  return (
    <section
      aria-label="Barra de ações táticas"
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 shadow-lg backdrop-blur md:p-4"
    >
      <div className="grid gap-3 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-end">
        <HudPaTracker
          pa={state?.player.pa ?? 0}
          maxPa={state?.player.maxPa ?? 4}
          previewCost={previewCost}
          hoveredCost={state?.hoveredCost ?? null}
          tilesPerPa={state?.movementTilesPerPa ?? 1}
        />

        <div className="min-w-0 space-y-2">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
              Ações, runas e magias
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[...core, ...runes, ...spells].map((ability) => (
                <HudAbilitySlot
                  key={ability.id}
                  ability={ability}
                  onPreviewChange={onPreviewChange}
                />
              ))}
            </div>
            {state?.activeAbilityId && (
              <p className="mt-1.5 text-[10px] text-indigo-300">
                Card aberto: invista PM na runa selecionada e clique no alvo.
              </p>
            )}
          </div>

          <div className="h-px w-full bg-slate-800" />

          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
              Ações rápidas
            </p>
            <div className="flex flex-wrap gap-1.5">
              {utilities.map((ability) => (
                <HudAbilitySlot
                  key={ability.id}
                  ability={ability}
                  onPreviewChange={onPreviewChange}
                  wide={ability.action.command === 'endTurn'}
                />
              ))}
            </div>
            <p className="mb-1 mt-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
              Manobras &amp; ações
            </p>
            <HudManobraQuickPanel />
          </div>
        </div>

        <p className="hidden text-[10px] leading-relaxed text-slate-600 xl:block xl:max-w-[12rem]">
          Atalhos: <span className="text-slate-400">1-3 ações</span>,{' '}
          <span className="text-slate-400">4+ runas/magias</span>,{' '}
          <span className="text-slate-400">Q/E utilitários</span>,{' '}
          <span className="text-slate-400">grupos abrem manobras</span>,{' '}
          <span className="text-slate-400">Esc fecha cards</span>,{' '}
          <span className="text-slate-400">Enter encerra</span>.
        </p>
      </div>
    </section>
  );
}
