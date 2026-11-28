'use client';

import { useGameState } from '@/state/gameStore';
import { TEXTURE_KEYS } from '@/game/assets';
import type { InitiativeEntry } from '@/types/combat';

import { HudTooltip } from './HudTooltip';

/** Miniaturas usadas como retrato quando não há PNG importado. */
const PORTRAIT_CLASSES: Record<string, string> = {
  [TEXTURE_KEYS.HERO]: 'from-sky-700 to-sky-950 text-sky-100',
  [TEXTURE_KEYS.CAPANGA]: 'from-rose-800 to-slate-950 text-rose-100',
  [TEXTURE_KEYS.ROOK]: 'from-blue-800 to-slate-950 text-blue-100',
  [TEXTURE_KEYS.ELITE]: 'from-red-900 to-slate-950 text-amber-100',
  [TEXTURE_KEYS.LENDARIO]: 'from-fuchsia-800 to-slate-950 text-fuchsia-100',
};

const KIND_LABELS: Record<InitiativeEntry['actor']['kind'], string> = {
  PLAYER: 'Jogador',
  MOOK: 'Capangas',
  ROOK: 'Padrões',
  ELITE: 'Elite',
  LENDARIO: 'Lendário',
};

/**
 * Faixa de iniciativa sobre o tabuleiro. Cada bloco agrupado tem uma carta;
 * o quadro ativo fica 20% maior e os demais ficam levemente transparentes.
 */
export function HudInitiativeStrip() {
  const state = useGameState();
  const entries = state?.initiative ?? [];
  const activeId = state?.activeInitiativeId ?? null;

  if (entries.length === 0) {
    return (
      <div className="pointer-events-none absolute right-2 top-2 z-20 rounded-lg border border-slate-700/70 bg-slate-950/70 px-2 py-1 text-[10px] text-slate-500">
        Iniciativa…
      </div>
    );
  }

  return (
    <div className="absolute right-2 top-2 z-20 max-w-[calc(100%-1rem)] rounded-xl border border-slate-700/70 bg-slate-950/75 p-1.5 shadow-xl backdrop-blur">
      <div className="mb-1 flex items-center justify-between gap-2 px-0.5">
        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
          Iniciativa
        </span>
        <span className="font-mono text-[9px] text-slate-500">
          A → 2 → … → K
        </span>
      </div>
      <div className="flex items-end gap-1.5 overflow-x-auto pb-0.5">
        {entries.map((entry, index) => {
          const active = entry.id === activeId;
          const size = active ? 34 : 28; // +21%, aproximadamente 20%.
          const portrait =
            PORTRAIT_CLASSES[entry.actor.spriteKey ?? ''] ??
            'from-slate-700 to-slate-950 text-slate-200';

          return (
            <HudTooltip
              key={entry.id}
              label={`${entry.card.label} — ${entry.actor.label}`}
              details={[
                `${KIND_LABELS[entry.actor.kind]} • ${entry.actor.entityIds.length} alvo(s)`,
                entry.card.joker
                  ? 'Joker: pode agir a qualquer momento e dá +1d6 no turno.'
                  : `Cartela ${entry.card.suit.toLowerCase()} • ordem: Ás → 2 → … → K.`,
              ]}
              footer={active ? 'Agindo agora' : `Posição ${index + 1} na ordem`}
            >
              <span
                tabIndex={0}
                aria-label={`${entry.actor.label}, carta ${entry.card.label}${active ? ', ativo' : ''}`}
                className="relative flex shrink-0 flex-col items-center gap-0.5 outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <span
                  className={`flex items-center justify-center rounded-md border bg-gradient-to-br ${portrait} ${
                    active
                      ? 'border-amber-300 ring-2 ring-amber-400/60'
                      : 'border-slate-700 opacity-75'
                  }`}
                  style={{ width: size, height: size, fontSize: size * 0.5 }}
                >
                  {entry.actor.icon ?? '◆'}
                </span>
                <span
                  className={`rounded px-1 font-mono text-[9px] font-bold leading-tight ${
                    active
                      ? 'bg-amber-300 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {entry.card.label}
                </span>
                {entry.card.joker && (
                  <span className="absolute -right-1 -top-1 rounded-full bg-fuchsia-500 px-1 text-[8px] font-bold text-white">
                    +1d6
                  </span>
                )}
              </span>
            </HudTooltip>
          );
        })}
      </div>
    </div>
  );
}
