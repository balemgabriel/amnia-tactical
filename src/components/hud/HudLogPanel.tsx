'use client';

import { useEffect, useRef, useState } from 'react';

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

/**
 * Log transparente dentro do tabuleiro:
 * nada aparece até algo acontecer; um clique abre o histórico completo.
 */
export function HudLogPanel() {
  const state = useGameState();
  const logs = state?.logs ?? [];
  const [open, setOpen] = useState(false);
  const [seenId, setSeenId] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const latestId = logs.length > 0 ? logs[logs.length - 1].id : null;
  const seenIndex = logs.findIndex((entry) => entry.id === seenId);
  const unread =
    open || !latestId || latestId === seenId
      ? 0
      : seenIndex < 0
        ? logs.length
        : logs.length - seenIndex - 1;

  useEffect(() => {
    if (open && latestId) setSeenId(latestId);
  }, [open, latestId]);

  useEffect(() => {
    const element = scrollRef.current;
    if (open && element) element.scrollTop = element.scrollHeight;
  }, [open, logs.length]);

  if (logs.length === 0) return null;

  function toggle() {
    if (!open && latestId) setSeenId(latestId);
    setOpen((current) => !current);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={`Abrir log de combate (${unread} novo(s))`}
        className={`absolute bottom-2 left-2 z-30 flex items-center gap-1.5 rounded-full border border-slate-600/40 bg-slate-950/40 px-2 py-1 font-mono text-[10px] text-slate-300 backdrop-blur-sm transition hover:bg-slate-950/70 ${
          unread > 0 ? 'animate-pulse border-slate-400/60' : ''
        }`}
      >
        <span aria-hidden="true">💬</span>
        {unread > 0 && (
          <span className="rounded-full bg-slate-200/90 px-1.5 text-[9px] font-bold text-slate-900">
            {unread}
          </span>
        )}
        <span className="text-[9px] uppercase tracking-wide text-slate-500">
          log
        </span>
      </button>
    );
  }

  return (
    <section
      aria-label="Log de combate"
      className="absolute bottom-2 left-2 z-30 flex max-h-[42%] w-[min(22rem,70%)] flex-col overflow-hidden rounded-lg border border-slate-600/40 bg-slate-950/55 shadow-xl backdrop-blur-sm"
    >
      <header className="flex shrink-0 items-center justify-between border-b border-slate-700/50 px-2 py-1">
        <span className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-slate-400">
          <span aria-hidden="true">💬</span> log de combate
        </span>
        <button
          type="button"
          onClick={toggle}
          aria-label="Fechar log"
          className="rounded px-1.5 text-xs leading-none text-slate-500 hover:bg-slate-800/70 hover:text-slate-200"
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
              <p className="text-[8px] font-bold uppercase tracking-wide opacity-70">
                {style.label}
              </p>
              <p className="text-[10px] leading-snug">{entry.message}</p>
              {entry.roll && (
                <p className="mt-0.5 font-mono text-[9px] opacity-60">
                  [{entry.roll.rolls.join(', ')}] → {entry.roll.successes} sucs • MoS{' '}
                  {entry.roll.mos >= 0 ? `+${entry.roll.mos}` : entry.roll.mos}
                </p>
              )}
              {entry.macula && (
                <p className="mt-0.5 text-[9px] text-purple-300">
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
