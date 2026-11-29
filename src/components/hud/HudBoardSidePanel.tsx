'use client';

import { useState } from 'react';

import { useGameState } from '@/state/gameStore';

import { HudEnemiesPanel } from './HudEnemiesPanel';
import { HudPartyPanel } from './HudPartyPanel';

/**
 * Painel de Grupo/Contatos sobre o tabuleiro, no canto direito.
 * O cabeçalho funciona como uma aba: um clique recolhe/expande o conteúdo.
 */
export function HudBoardSidePanel() {
  const [expanded, setExpanded] = useState(true);
  const state = useGameState();
  const activeEnemies = state?.enemies?.filter((enemy) => !enemy.defeated).length ?? 0;

  return (
    <aside
      aria-label="Grupo e contatos"
      className={`absolute right-[1vmin] top-[1vmin] z-30 flex max-h-[calc(100%-26vmin)] flex-col overflow-hidden hud-glass transition-[width] duration-200 ${
        expanded ? 'w-[min(18rem,20vw,calc(100%-2vmin))]' : 'w-[5vmin]'
      }`}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="hud-board-side-content"
        aria-label={expanded ? 'Recolher grupo e contatos' : 'Expandir grupo e contatos'}
        onClick={(event) => {
          setExpanded((current) => !current);
          // Mantém o atalho Enter livre para “Encerrar Turno”.
          event.currentTarget.blur();
        }}
        className="flex h-[4vmin] shrink-0 items-center justify-between gap-[1vmin] border-b border-slate-700/50 px-[1vmin] text-left outline-none transition hover:bg-slate-800/60 focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        {expanded ? (
          <>
            <span className="flex min-w-0 items-center gap-1.5 truncate text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-slate-300">
              <span aria-hidden="true">👥</span>
              Grupo &amp; contatos
              <span className="font-mono text-[length:var(--hud-xs)] font-normal text-slate-500">
                {activeEnemies} ativo(s)
              </span>
            </span>
            <span aria-hidden="true" className="text-[length:var(--hud-sm)] text-slate-400">
              ▾
            </span>
          </>
        ) : (
          <span aria-hidden="true" className="mx-auto text-[length:var(--hud-sm)]">
            👥
          </span>
        )}
      </button>

      <div
        id="hud-board-side-content"
        hidden={!expanded}
        className="space-y-2 overflow-y-auto p-2"
      >
        <HudPartyPanel />
        <HudEnemiesPanel />
      </div>
    </aside>
  );
}
