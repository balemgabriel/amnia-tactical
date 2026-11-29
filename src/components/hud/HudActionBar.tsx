'use client';

import { useGameState } from '@/state/gameStore';

import { buildAbilityGroups } from './abilityCatalog';
import { HudAbilitySlot } from './HudAbilitySlot';
import { HudActionsManobrasPanel } from './HudActionsManobrasPanel';
import { HudEndTurnButton } from './HudEndTurnButton';
import { HudPaTracker } from './HudPaTracker';
import { HudRuneCard } from './HudRuneCard';

interface HudActionBarProps {
  previewCost: number | null;
  onPreviewChange: (paCost: number | null) => void;
}

/** Espaços de item (ainda sem função no combate): só moldura, como nos RPGs de referência. */
const ITEM_SLOTS = 4;

function Divider() {
  return (
    <span
      aria-hidden="true"
      className="mx-1 hidden h-14 w-px shrink-0 self-center bg-gradient-to-b from-transparent via-brass to-transparent sm:block"
    />
  );
}

/**
 * Base fixa no rodapé da tela:
 * PA centralizados em cima; ações → magias/itens → manobras na mesma fileira;
 * "Encerrar turno" no canto inferior direito. O card da runa selecionada abre acima.
 */
export function HudActionBar({
  previewCost,
  onPreviewChange,
}: HudActionBarProps) {
  const state = useGameState();
  const { core, runes, spells, utilities } = buildAbilityGroups(state);
  const quickUtilities = utilities.filter((ability) => ability.action.command !== 'endTurn');
  const magicBar = [...runes, ...spells];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 px-3 pb-3">
      <div className="pointer-events-auto w-[min(44rem,100%)]">
        <HudRuneCard />
      </div>

      <section
        aria-label="Barra de ações táticas"
        className="hud-panel pointer-events-auto max-w-full px-4 pb-3 pt-2.5"
      >
        <div className="mb-2 flex justify-center">
          <HudPaTracker
            pa={state?.player.pa ?? 0}
            maxPa={state?.player.maxPa ?? 4}
            previewCost={previewCost}
            hoveredCost={state?.hoveredCost ?? null}
            tilesPerPa={state?.movementTilesPerPa ?? 1}
          />
        </div>

        <div className="flex items-center justify-center gap-x-2">
          <div role="group" aria-label="Ações" className="flex flex-wrap items-center justify-center gap-1.5">
            {core.map((ability) => (
              <HudAbilitySlot
                key={ability.id}
                ability={ability}
                onPreviewChange={onPreviewChange}
              />
            ))}
            {quickUtilities.map((ability) => (
              <HudAbilitySlot
                key={ability.id}
                ability={ability}
                onPreviewChange={onPreviewChange}
              />
            ))}
          </div>

          <Divider />

          <div
            role="group"
            aria-label="Magias e itens"
            className="grid grid-flow-col grid-rows-2 gap-1.5"
          >
            {magicBar.map((ability) => (
              <HudAbilitySlot
                key={ability.id}
                ability={ability}
                onPreviewChange={onPreviewChange}
                compact
              />
            ))}
            {Array.from({ length: ITEM_SLOTS }).map((_, index) => (
              <span
                key={`item-${index}`}
                aria-hidden="true"
                className="hud-slot-empty h-12 w-12"
              />
            ))}
          </div>

          <Divider />

          <HudActionsManobrasPanel />
        </div>

        <p className="mt-2 hidden text-center text-[10px] leading-relaxed text-slate-500 md:block">
          1-2 ações • 3 habilidade da classe • 4+ runas/magias • Q supressão • Enter encerra turno
        </p>
      </section>

      <div className="pointer-events-auto lg:fixed lg:bottom-3 lg:right-3">
        <HudEndTurnButton />
      </div>
    </div>
  );
}
