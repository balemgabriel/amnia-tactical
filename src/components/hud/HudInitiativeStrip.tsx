'use client';

import { useGameState } from '@/state/gameStore';
import type { InitiativeActorKind } from '@/types/combat';

import { HudTooltip } from './HudTooltip';

const KIND_LABELS: Record<InitiativeActorKind, string> = {
  PLAYER: 'Jogador',
  ALLY: 'Aliado',
  MOOK: 'Capangas',
  ROOK: 'Padrões',
  ELITE: 'Elite',
  LENDARIO: 'Lendário',
};

/** Cor por participante: verde = jogador, azul = aliado, vermelho = inimigo. */
const KIND_STYLES: Record<InitiativeActorKind, string> = {
  PLAYER: 'border-emerald-400/60 bg-gradient-to-br from-emerald-500 to-emerald-950 text-emerald-50',
  ALLY: 'border-sky-400/60 bg-gradient-to-br from-sky-500 to-blue-950 text-blue-50',
  MOOK: 'border-rose-500/50 bg-gradient-to-br from-rose-600 to-red-950 text-rose-50',
  ROOK: 'border-rose-500/50 bg-gradient-to-br from-rose-600 to-red-950 text-rose-50',
  ELITE:
    'border-orange-500 bg-gradient-to-br from-red-600 to-red-950 text-rose-50 ring-2 ring-orange-500/80',
  LENDARIO:
    'border-orange-400 bg-gradient-to-br from-orange-400 via-pink-500 to-fuchsia-700 text-white ring-2 ring-orange-400/90',
};

/**
 * Faixa de iniciativa centralizada no topo do tabuleiro. Cada bloco agrupado
 * tem uma carta; o quadro ativo fica 20% maior e os demais mais transparentes.
 */
export function HudInitiativeStrip() {
  const state = useGameState();
  const entries = state?.initiative ?? [];
  const activeId = state?.activeInitiativeId ?? null;

  // Sem cartas distribuídas, nada é exibido — sem placeholder e sem scroll.
  if (entries.length === 0) return null;

  return (
    <div className="absolute left-1/2 top-[1vmin] z-20 -translate-x-1/2 hud-glass hud-glass-light px-[1vmin] py-[0.7vmin]">
      <div className="mb-[0.5vmin] text-center text-[length:var(--hud-xs)] font-bold uppercase tracking-[0.2em] text-slate-500">
        Iniciativa
      </div>
      <div className="flex items-end gap-[0.7vmin]">
        {entries.map((entry, index) => {
          const active = entry.id === activeId;
          // Tamanhos em vmin mantêm a mesma dimensão física qualquer que seja o zoom.
          const tileSize = active ? '4vmin' : '3.4vmin';
          const iconSize = active ? '1.6vmin' : '1.3vmin';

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
                className="relative flex shrink-0 flex-col items-center gap-[0.3vmin] outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <span
                  className={`flex items-center justify-center rounded-md border ${KIND_STYLES[entry.actor.kind]} ${
                    active
                      ? 'brightness-110 shadow-[0_0_0_2px_rgba(251,191,36,0.9)]'
                      : 'opacity-[0.65]'
                  }`}
                  style={{ width: tileSize, height: tileSize, fontSize: iconSize }}
                >
                  {entry.actor.icon ?? '◆'}
                </span>
                <span
                  className={`rounded px-[0.5vmin] font-mono text-[length:var(--hud-xs)] font-bold leading-tight ${
                    active
                      ? 'bg-amber-300 text-slate-950'
                      : 'bg-slate-900/70 text-slate-500'
                  }`}
                >
                  {entry.card.label}
                </span>
                {entry.card.joker && (
                  <span className="absolute -right-[0.5vmin] -top-[0.5vmin] rounded-full bg-fuchsia-500 px-[0.5vmin] text-[length:var(--hud-2xs)] font-bold text-white">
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
