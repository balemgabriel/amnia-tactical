'use client';

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import { getShopItem } from '@/data/shop';
import { getConsumables } from '@/game/equipmentShop';
import { useGameCommands, useGameState } from '@/state/gameStore';
import { useShop } from '@/state/shopStore';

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

type ResizeSide = 'left' | 'right';

interface ResizeState {
  pointerId: number;
  side: ResizeSide;
  startX: number;
  startWidth: number;
  maxWidth: number;
}

const ACTION_WIDTH_KEY = 'amnia:hud-action-width-vmin';
const MIN_ACTION_WIDTH_VMIN = 28;

/** Espaços de item da base: poções e consumíveis comprados na loja. */
const ITEM_SLOTS = 4;

function Divider() {
  return (
    <span
      aria-hidden="true"
      className="mx-[0.5vmin] hidden h-[5vmin] w-px shrink-0 self-center bg-gradient-to-b from-transparent via-brass to-transparent sm:block"
    />
  );
}

function viewportVmin() {
  return Math.min(window.innerWidth, window.innerHeight) / 100;
}

function clampWidth(value: number, max: number) {
  return Math.min(max, Math.max(MIN_ACTION_WIDTH_VMIN, value));
}

/**
 * Base fixa no rodapé da tela:
 * PA centralizados em cima; ações → magias/itens → manobras na mesma fileira;
 * "Encerrar turno" no canto inferior direito. O card da runa selecionada abre acima.
 * As alças laterais redimensionam a base em vmin, sem invadir o botão de turno.
 */
export function HudActionBar({
  previewCost,
  onPreviewChange,
}: HudActionBarProps) {
  const state = useGameState();
  const commands = useGameCommands();
  const shop = useShop();
  const { core, runes, spells, utilities } = buildAbilityGroups(state);
  const quickUtilities = utilities.filter((ability) => ability.action.command !== 'endTurn');
  const magicBar = [...runes, ...spells];
  const itemSlots = getConsumables(shop.state).slice(0, ITEM_SLOTS);

  function consumeItem(itemId: string) {
    if (!commands || state?.phase !== 'PLAYER_TURN') return;
    commands.useMinorAction(`item:${itemId}`);
    shop.use(itemId);
  }

  const [widthVmin, setWidthVmin] = useState<number | null>(null);
  const [widthLoaded, setWidthLoaded] = useState(false);
  const [resizing, setResizing] = useState<ResizeSide | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const resizeRef = useRef<ResizeState | null>(null);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(ACTION_WIDTH_KEY);
      const parsed = stored === null ? Number.NaN : Number(stored);
      if (Number.isFinite(parsed) && parsed >= MIN_ACTION_WIDTH_VMIN) {
        setWidthVmin(parsed);
      }
    } catch {
      // Armazenamento indisponível: mantém a largura padrão do CSS.
    }
    setWidthLoaded(true);
  }, []);

  useEffect(() => {
    if (!widthLoaded || widthVmin === null) return;
    try {
      window.localStorage.setItem(ACTION_WIDTH_KEY, String(widthVmin));
    } catch {
      // Preferência não crítica: segue sem persistir.
    }
  }, [widthVmin, widthLoaded]);

  function availableWidthVmin() {
    const parentWidth = wrapperRef.current?.parentElement?.getBoundingClientRect().width;
    return Math.max(
      MIN_ACTION_WIDTH_VMIN,
      (parentWidth ?? window.innerWidth) / viewportVmin(),
    );
  }

  function currentWidthVmin() {
    if (widthVmin !== null) return widthVmin;
    const measured = barRef.current?.getBoundingClientRect().width ?? 0;
    return measured > 0 ? measured / viewportVmin() : MIN_ACTION_WIDTH_VMIN;
  }

  function startResize(event: ReactPointerEvent<HTMLButtonElement>, side: ResizeSide) {
    if (event.button !== 0) return;
    const startWidth = currentWidthVmin();
    resizeRef.current = {
      pointerId: event.pointerId,
      side,
      startX: event.clientX,
      startWidth,
      maxWidth: Math.max(startWidth, availableWidthVmin()),
    };
    setWidthVmin(startWidth);
    setWidthLoaded(true);
    setResizing(side);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveResize(event: ReactPointerEvent<HTMLButtonElement>) {
    const current = resizeRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const deltaPx = event.clientX - current.startX;
    const direction = current.side === 'right' ? 1 : -1;
    event.preventDefault();
    setWidthVmin(
      clampWidth(
        current.startWidth + (direction * deltaPx) / viewportVmin(),
        current.maxWidth,
      ),
    );
  }

  function endResize(event: ReactPointerEvent<HTMLButtonElement>) {
    const current = resizeRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    resizeRef.current = null;
    setResizing(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function cancelResize(event: ReactPointerEvent<HTMLButtonElement>) {
    const current = resizeRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    resizeRef.current = null;
    setResizing(null);
  }

  function handleResizeKeyDown(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    side: ResizeSide,
  ) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const grows = side === 'left' ? event.key === 'ArrowLeft' : event.key === 'ArrowRight';
    const next = clampWidth(
      currentWidthVmin() + (grows ? 1 : -1),
      availableWidthVmin(),
    );
    setWidthVmin(next);
    setWidthLoaded(true);
  }

  function renderResizeHandle(side: ResizeSide) {
    const isLeft = side === 'left';
    return (
      <button
        type="button"
        aria-label={`Redimensionar barra de ações pela lateral ${isLeft ? 'esquerda' : 'direita'}`}
        title="Arraste para redimensionar · setas do teclado"
        onPointerDown={(event) => startResize(event, side)}
        onPointerMove={moveResize}
        onPointerUp={endResize}
        onPointerCancel={cancelResize}
        onKeyDown={(event) => handleResizeKeyDown(event, side)}
        className={`pointer-events-auto absolute top-1/2 z-10 flex h-[7vmin] w-[1.6vmin] -translate-y-1/2 touch-none cursor-ew-resize items-center justify-center rounded border bg-slate-950/80 text-[length:var(--hud-xs)] text-slate-500 backdrop-blur-sm outline-none transition hover:border-amber-400/60 hover:text-amber-200 focus-visible:ring-2 focus-visible:ring-amber-300 ${
          isLeft ? '-left-[0.8vmin]' : '-right-[0.8vmin]'
        } ${resizing === side ? 'border-amber-400 text-amber-200' : 'border-slate-700/60'}`}
      >
        <span aria-hidden="true">⋮</span>
      </button>
    );
  }

  // Sem largura salva, mantém exatamente o limite responsivo anterior.
  const widthLimitClass = widthVmin === null ? 'max-w-[min(44rem,37vw)]' : '';

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-[1vmin] px-[1vmin] pb-[1vmin]">
      <div
        ref={wrapperRef}
        className="flex min-w-0 w-full flex-col items-center gap-[1vmin]"
        style={
          widthVmin === null
            ? undefined
            : {
                width: `${widthVmin}vmin`,
                maxWidth: '100%',
                transition: resizing ? 'none' : undefined,
              }
        }
      >
        <div className={`pointer-events-none w-full ${widthLimitClass}`}>
          <HudRuneCard />
        </div>

        <section
          ref={barRef}
          aria-label="Barra de ações táticas"
          className={`hud-panel pointer-events-auto relative w-full ${widthLimitClass} px-[1.2vmin] pb-[1.1vmin] pt-[0.8vmin]`}
        >
          {renderResizeHandle('left')}

          <div className="mb-[1vmin] flex justify-center">
            <HudPaTracker
              pa={state?.player.pa ?? 0}
              maxPa={state?.player.maxPa ?? 4}
              previewCost={previewCost}
              hoveredCost={state?.hoveredCost ?? null}
              tilesPerPa={state?.movementTilesPerPa ?? 1}
            />
          </div>

          <div className="flex items-center justify-center gap-x-[1vmin]">
            <div role="group" aria-label="Ações" className="flex flex-wrap items-center justify-center gap-[0.7vmin]">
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
              className="grid grid-flow-col grid-rows-2 gap-[0.7vmin]"
            >
              {magicBar.map((ability) => (
                <HudAbilitySlot
                  key={ability.id}
                  ability={ability}
                  onPreviewChange={onPreviewChange}
                  compact
                />
              ))}
              {itemSlots.map(({ itemId, quantity }) => {
                const item = getShopItem(itemId);
                const label = item?.name ?? itemId;
                const tip = item?.description ?? 'Consumível da loja';
                return (
                  <button
                    key={itemId}
                    type="button"
                    title={`${label} (x${quantity}) — ${tip}`}
                    aria-label={`Usar ${label}, ${quantity} restantes`}
                    onClick={() => consumeItem(itemId)}
                    className="hud-slot relative flex h-[5.2vmin] w-[5.2vmin] flex-col items-center justify-center text-center outline-none transition hover:brightness-125 focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <span aria-hidden="true" className="text-[length:var(--hud-sm)] leading-none">
                      🧪
                    </span>
                    <span className="text-[length:var(--hud-xs)] leading-none text-amber-200">
                      x{quantity}
                    </span>
                  </button>
                );
              })}
              {Array.from({ length: Math.max(0, ITEM_SLOTS - itemSlots.length) }).map(
                (_, index) => (
                  <span
                    key={`item-empty-${index}`}
                    aria-hidden="true"
                    className="hud-slot-empty h-[5.2vmin] w-[5.2vmin]"
                  />
                ),
              )}
            </div>

            <Divider />

            <HudActionsManobrasPanel />
          </div>

          <p className="mt-[1vmin] hidden text-center text-[length:var(--hud-sm)] leading-relaxed text-slate-500 md:block">
            1-2 ações • 3 habilidade da classe • 4+ runas/magias • Q supressão • Enter encerra turno
          </p>

          {renderResizeHandle('right')}
        </section>
      </div>

      {/* Canto inferior direito da área jogável, fora da barra central. */}
      <div className="pointer-events-auto">
        <HudEndTurnButton />
      </div>
    </div>
  );
}
