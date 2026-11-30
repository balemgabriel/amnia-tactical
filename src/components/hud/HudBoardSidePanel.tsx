'use client';

import { useState } from 'react';

import { useGameCommands, useGameState } from '@/state/gameStore';

import { HudEnemiesPanel } from './HudEnemiesPanel';
import { HudPartyPanel } from './HudPartyPanel';

/**
 * Painel de Grupo/Contatos sobre o tabuleiro, no canto direito.
 * O cabeçalho funciona como uma aba: um clique recolhe/expande o conteúdo.
 */
export function HudBoardSidePanel({ training = false }: { training?: boolean }) {
  const [expanded, setExpanded] = useState(true);
  const state = useGameState();
  const commands = useGameCommands();
  const activeEnemies = state?.enemies?.filter((enemy) => !enemy.defeated).length ?? 0;
  const resetLabel = training ? 'Reiniciar treino' : 'Reiniciar combate';

  return (
    <aside
      aria-label={training ? 'Grupo e dummies de treino' : 'Grupo e contatos'}
      className={`absolute right-[1vmin] top-[1vmin] z-30 flex max-h-[calc(100%-26vmin)] flex-col overflow-hidden hud-glass transition-[width] duration-200 ${
        expanded ? 'w-[min(18rem,20vw,calc(100%-2vmin))]' : 'w-[5vmin]'
      }`}
    >
      <div className="flex h-[4vmin] shrink-0 items-center border-b border-slate-700/50 pl-[1vmin] pr-[0.4vmin]">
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
          className="flex min-w-0 flex-1 items-center justify-between gap-[1vmin] self-stretch text-left outline-none transition hover:bg-slate-800/60 focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          {expanded ? (
            <>
              <span className="flex min-w-0 items-center gap-1.5 truncate text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-slate-300">
                <span aria-hidden="true">👥</span>
                Grupo &amp; contatos
                <span className="font-mono text-[length:var(--hud-xs)] font-normal text-slate-500">
                  {activeEnemies} {training ? 'dummy(s)' : 'ativo(s)'}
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
        <button
          type="button"
          aria-label={resetLabel}
          title={
            training
              ? 'Reiniciar treino (obstáculos e dummies voltam ao estado inicial)'
              : 'Reiniciar combate (mantém a ficha importada)'
          }
          onClick={(event) => {
            commands?.resetBattle();
            event.currentTarget.blur();
          }}
          className="ml-[0.3vmin] flex h-[2.8vmin] shrink-0 items-center gap-[0.3vmin] rounded-[3px] border border-slate-700/60 bg-slate-800/70 px-[0.6vmin] font-mono text-[length:var(--hud-xs)] text-slate-300 outline-none transition hover:border-amber-400/60 hover:text-amber-200 focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <span aria-hidden="true" className="text-[length:var(--hud-sm)]">
            ⟳
          </span>
          {expanded ? 'Reiniciar' : null}
        </button>
      </div>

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
