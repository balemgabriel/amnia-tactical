'use client';

import { useGameState } from '@/state/gameStore';
import type { CombatLogEntry } from '@/types/game';

const TONE_CLASSES: Record<CombatLogEntry['tone'], string> = {
  info: 'border-slate-800 text-slate-300',
  player: 'border-sky-500/30 text-sky-200',
  enemy: 'border-rose-500/30 text-rose-200',
  arcane: 'border-purple-500/30 text-purple-200',
  reaction: 'border-amber-500/30 text-amber-200',
  error: 'border-red-500/40 text-red-300',
};

/** Log compacto na lateral; não rouba espaço do centro da tela. */
export function HudLogPanel() {
  const state = useGameState();
  const logs = state?.logs ?? [];

  return (
    <details
      open
      className="rounded-xl border border-slate-800 bg-slate-900/80 shadow-lg backdrop-blur"
    >
      <summary className="cursor-pointer list-none px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
        Registro de combate
        <span className="ml-2 font-mono text-[10px] normal-case text-slate-600">
          {logs.length}
        </span>
      </summary>
      <div className="max-h-56 space-y-1.5 overflow-y-auto px-3 pb-3">
        {logs.length === 0 && (
          <p className="text-[11px] text-slate-600">Aguardando ações…</p>
        )}
        {logs.map((entry) => (
          <div
            key={entry.id}
            className={`rounded border bg-slate-950/70 p-2 ${TONE_CLASSES[entry.tone]}`}
          >
            <p className="text-[11px] leading-snug">{entry.message}</p>
            {entry.roll && (
              <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                [{entry.roll.rolls.join(', ')}] → {entry.roll.successes} sucs • MoS{' '}
                {entry.roll.mos >= 0 ? `+${entry.roll.mos}` : entry.roll.mos}
              </p>
            )}
            {entry.macula && (
              <p className="mt-0.5 text-[10px] text-purple-400">
                Mácula: {entry.macula}
              </p>
            )}
          </div>
        ))}
      </div>
    </details>
  );
}
