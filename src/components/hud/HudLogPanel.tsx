'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

import { getDoubleSixBonus } from '@/game/dice';
import { useGameState } from '@/state/gameStore';
import type { CombatLogEntry } from '@/types/game';

const TONE_STYLES: Record<CombatLogEntry['tone'], { label: string; bubble: string }> = {
  info: { label: 'sistema', bubble: 'border-slate-700/60 bg-slate-900/60 text-slate-300' },
  player: { label: 'você', bubble: 'border-sky-500/40 bg-sky-500/10 text-sky-100' },
  enemy: { label: 'inimigo', bubble: 'border-rose-500/40 bg-rose-500/10 text-rose-100' },
  arcane: { label: 'arcano', bubble: 'border-purple-500/40 bg-purple-500/10 text-purple-100' },
  reaction: { label: 'reação', bubble: 'border-amber-500/40 bg-amber-500/10 text-amber-100' },
  error: { label: 'aviso', bubble: 'border-red-500/50 bg-red-500/10 text-red-200' },
};

type LogCorner = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';

const LOG_CORNER_KEY = 'amnia:hud-log-corner';

const CORNER_CLASSES: Record<LogCorner, string> = {
  'bottom-left': 'bottom-[26.5vmin] left-[1vmin]',
  'bottom-right': 'bottom-[26.5vmin] right-[1vmin]',
  'top-left': 'top-[1vmin] left-[1vmin]',
  'top-right': 'top-[1vmin] right-[1vmin]',
};

const CORNER_LABELS: Record<LogCorner, string> = {
  'bottom-left': 'inferior esquerdo',
  'bottom-right': 'inferior direito',
  'top-left': 'superior esquerdo',
  'top-right': 'superior direito',
};

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  rect: DOMRect;
  moved: boolean;
}

function isLogCorner(value: unknown): value is LogCorner {
  return typeof value === 'string' && value in CORNER_CLASSES;
}

function cornerFromCenter(rect: DOMRect, dx: number, dy: number): LogCorner {
  const centerX = rect.left + rect.width / 2 + dx;
  const centerY = rect.top + rect.height / 2 + dy;
  const vertical = centerY < window.innerHeight / 2 ? 'top' : 'bottom';
  const horizontal = centerX < window.innerWidth / 2 ? 'left' : 'right';
  return `${vertical}-${horizontal}` as LogCorner;
}

/**
 * Log transparente dentro do tabuleiro:
 * nada aparece até algo acontecer; um clique abre o histórico completo.
 * Arrastar o log (botão recolhido ou cabeçalho) solta-o no canto mais próximo.
 */
export function HudLogPanel() {
  const state = useGameState();
  const logs = state?.logs ?? [];
  const [open, setOpen] = useState(false);
  const [seenId, setSeenId] = useState<number | null>(null);
  const [corner, setCorner] = useState<LogCorner>('bottom-left');
  const [cornerLoaded, setCornerLoaded] = useState(false);
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  const latestId = logs.length > 0 ? logs[logs.length - 1].id : null;
  const seenIndex = logs.findIndex((entry) => entry.id === seenId);
  const unread =
    open || !latestId || latestId === seenId
      ? 0
      : seenIndex < 0
        ? logs.length
        : logs.length - seenIndex - 1;

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LOG_CORNER_KEY);
      if (isLogCorner(stored)) setCorner(stored);
    } catch {
      // Armazenamento indisponível: mantém o canto padrão.
    }
    setCornerLoaded(true);
  }, []);

  useEffect(() => {
    if (!cornerLoaded) return;
    try {
      window.localStorage.setItem(LOG_CORNER_KEY, corner);
    } catch {
      // Preferência não crítica: segue sem persistir.
    }
  }, [corner, cornerLoaded]);

  useEffect(() => {
    if (open && latestId) setSeenId(latestId);
  }, [open, latestId]);

  useEffect(() => {
    const element = scrollRef.current;
    if (open && element) element.scrollTop = element.scrollHeight;
  }, [open, logs.length]);

  function toggle() {
    if (!open && latestId) setSeenId(latestId);
    setOpen((current) => !current);
  }

  function startDrag(event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    // No cabeçalho expandido, o botão × continua sendo apenas fechar.
    if (target.closest('button') && event.currentTarget.tagName !== 'BUTTON') return;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      rect: event.currentTarget.getBoundingClientRect(),
      moved: false,
    };
    suppressClickRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ dx: 0, dy: 0 });
  }

  function moveDrag(event: ReactPointerEvent<HTMLElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.startX;
    const dy = event.clientY - current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) current.moved = true;
    if (current.moved) {
      event.preventDefault();
      setDrag({ dx, dy });
    }
  }

  function endDrag(event: ReactPointerEvent<HTMLElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (current.moved) {
      setCorner(
        cornerFromCenter(
          current.rect,
          event.clientX - current.startX,
          event.clientY - current.startY,
        ),
      );
      suppressClickRef.current = true;
    }
    dragRef.current = null;
    setDrag(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function cancelDrag(event: ReactPointerEvent<HTMLElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDrag(null);
    suppressClickRef.current = false;
  }

  function handleClick() {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    toggle();
  }

  const dragHandlers = {
    onPointerDown: startDrag,
    onPointerMove: moveDrag,
    onPointerUp: endDrag,
    onPointerCancel: cancelDrag,
  };
  const dragStyle = drag
    ? {
        transform: `translate3d(${drag.dx}px, ${drag.dy}px, 0)`,
        transition: 'none',
      }
    : undefined;
  const positionClass = CORNER_CLASSES[corner];
  const draggingClass = drag ? 'z-40 cursor-grabbing select-none' : 'cursor-grab';
  const dragHint = ` Arraste para mover para outro canto. Canto atual: ${CORNER_LABELS[corner]}.`;

  if (logs.length === 0) return null;

  if (!open) {
    return (
      <button
        type="button"
        {...dragHandlers}
        onClick={handleClick}
        aria-label={`Abrir log de combate (${unread} novo(s)).${dragHint}`}
        className={`absolute ${positionClass} ${draggingClass} z-30 flex touch-none items-center gap-[0.7vmin] hud-glass px-[1vmin] py-[0.4vmin] font-mono text-[length:var(--hud-sm)] text-slate-300 backdrop-blur-sm transition hover:bg-slate-950/70 ${
          unread > 0 ? 'animate-pulse border-slate-400/60' : ''
        }`}
        style={dragStyle}
      >
        <span aria-hidden="true">💬</span>
        {unread > 0 && (
          <span className="rounded-full bg-slate-200/90 px-1.5 text-[length:var(--hud-xs)] font-bold text-slate-900">
            {unread}
          </span>
        )}
        <span className="text-[length:var(--hud-xs)] uppercase tracking-wide text-slate-500">
          log
        </span>
      </button>
    );
  }

  return (
    <section
      aria-label="Log de combate"
      className={`absolute ${positionClass} z-30 flex max-h-[28vmin] w-[min(22rem,30vw,calc(100%-2vmin))] flex-col overflow-hidden hud-glass`}
      style={dragStyle}
    >
      <header
        {...dragHandlers}
        aria-label={`Arraste o log para outro canto. Canto atual: ${CORNER_LABELS[corner]}.`}
        className={`flex shrink-0 touch-none items-center justify-between border-b border-slate-700/50 px-2 py-1 ${draggingClass}`}
      >
        <span className="flex items-center gap-1.5 text-[length:var(--hud-xs)] font-bold uppercase tracking-widest text-slate-400">
          <span aria-hidden="true">💬</span> log de combate
        </span>
        <button
          type="button"
          onClick={toggle}
          aria-label="Fechar log"
          className="rounded px-1.5 text-[length:var(--hud-sm)] leading-none text-slate-500 hover:bg-slate-800/70 hover:text-slate-200"
        >
          ×
        </button>
      </header>

      <div ref={scrollRef} className="space-y-1 overflow-y-auto px-2 py-1.5">
        {logs.map((entry) => {
          const style = TONE_STYLES[entry.tone];
          return (
            <div
              key={entry.id}
              className={`rounded border px-1.5 py-1 ${style.bubble}`}
            >
              <p className="text-[length:var(--hud-2xs)] font-bold uppercase tracking-wide opacity-70">
                {style.label}
              </p>
              <p className="text-[length:var(--hud-sm)] leading-snug">{entry.message}</p>
              {entry.roll && (
                <p className="mt-0.5 font-mono text-[length:var(--hud-xs)] opacity-60">
                  [{entry.roll.rolls.join(', ')}] → {entry.roll.successes} sucs
                  {getDoubleSixBonus(entry.roll.rolls) > 0
                    ? ` (+${getDoubleSixBonus(entry.roll.rolls)} de 6 duplo)`
                    : ''}{' '}
                  • MoS {entry.roll.mos >= 0 ? `+${entry.roll.mos}` : entry.roll.mos}
                </p>
              )}
              {entry.macula && (
                <p className="mt-0.5 text-[length:var(--hud-xs)] text-purple-300">
                  Mácula: {entry.macula}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
