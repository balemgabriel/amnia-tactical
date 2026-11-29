'use client';

import { useEffect, useState, type ReactNode } from 'react';

import { useGameCommands, useGameState } from '@/state/gameStore';

import { activateHudAbility, buildAbilities } from './abilityCatalog';
import { HudActionBar } from './HudActionBar';
import { HudBoardSidePanel } from './HudBoardSidePanel';
import { HudContextMenu } from './HudContextMenu';
import { HudDiceRollOverlay } from './HudDiceRollOverlay';
import { HudInitiativeStrip } from './HudInitiativeStrip';
import { HudLogPanel } from './HudLogPanel';
import { HudReactionPrompt } from './HudReactionPrompt';
import { HudTopBar } from './HudTopBar';

interface HudRootProps {
  /** O tabuleiro Phaser entra como filho; o HUD não importa Phaser. */
  children: ReactNode;
}

/**
 * Compõe topo / tabuleiro / base / lateral.
 * Estado de hover e atalhos são locais da UI — nunca alteram regras de combate.
 */
export function HudRoot({ children }: HudRootProps) {
  const state = useGameState();
  const commands = useGameCommands();
  const [previewCost, setPreviewCost] = useState<number | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '')
      ) {
        return;
      }
      // Enquanto há um card de dados aberto, só a decisão do overlay vale:
      // R re-rola e Enter/Escape confirmam. Nenhuma outra ação é disparada.
      if (state?.diceRoll && commands) {
        if (
          event.key.toLowerCase() === 'r' &&
          state.diceRoll.decision
        ) {
          event.preventDefault();
          commands.rerollFailedDice();
          return;
        }
        if (event.key === 'Enter' || event.key === 'Escape') {
          event.preventDefault();
          commands.confirmDiceRoll();
          return;
        }
        return;
      }

      // Enter/Espaço em um botão focado já disparam o clique nativo.
      if (
        target instanceof HTMLButtonElement &&
        (event.key === 'Enter' || event.key === ' ')
      ) {
        return;
      }

      if (event.key === 'Escape' && state?.contextTarget && commands) {
        event.preventDefault();
        commands.closeContextMenu();
        return;
      }

      if (event.key === 'Escape' && state?.activeAbilityId && commands) {
        event.preventDefault();
        commands.clearAbility();
        return;
      }

      const ability = buildAbilities(state).find(
        (candidate) => candidate.shortcut.toLowerCase() === event.key.toLowerCase(),
      );
      if (!ability || !commands) return;

      event.preventDefault();
      activateHudAbility(ability, commands);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state, commands]);

  const isFinished = state?.phase === 'VICTORY' || state?.phase === 'DEFEAT';

  return (
    <>
      <div className="mx-auto w-full max-w-[1400px]">
        <div className="min-w-0 space-y-3">
          <HudTopBar />

          <div className="relative min-w-0">
            {children}
            <HudInitiativeStrip />
            <HudBoardSidePanel />
            {state?.contextTarget && (
              <HudContextMenu
                key={`${state.contextTarget.tile.col}:${state.contextTarget.tile.row}:${state.contextTarget.enemyId ?? ''}`}
              />
            )}
            <HudDiceRollOverlay />
            <HudLogPanel />
          </div>

          {isFinished && (
            <button
              type="button"
              onClick={() => commands?.resetBattle()}
              className="hud-seal w-full px-3 py-2 text-sm hover:brightness-110"
            >
              Reiniciar combate
            </button>
          )}

        </div>
      </div>

      {/* Base fixa no rodapé (PA, ações, magias, manobras, encerrar turno). */}
      <HudActionBar
        previewCost={previewCost}
        onPreviewChange={setPreviewCost}
      />
      {/* Reserva o espaço da base para o fim da página não ficar escondido. */}
      <div aria-hidden="true" className="h-56" />

      <HudReactionPrompt />
    </>
  );
}
