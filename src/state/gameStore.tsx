'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { GameCommands, GameUIState } from '@/types/game';

interface GameStoreValue {
  /** Snapshot imutável enviado por TacticalScene. */
  state: GameUIState | null;
  /** Comandos registrados pela ponte Phaser; null até o jogo inicializar. */
  commands: GameCommands | null;
  publishState: (state: GameUIState) => void;
  registerCommands: (commands: GameCommands) => void;
  clearCommands: () => void;
}

const GameStoreContext = createContext<GameStoreValue | null>(null);

/**
 * Store minimalista apenas para desacoplar React de Phaser.
 * Regras de combate continuam 100% em TacticalScene; aqui só trafegam snapshots e comandos.
 */
export function GameStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameUIState | null>(null);
  const [commands, setCommands] = useState<GameCommands | null>(null);

  const publishState = useCallback((nextState: GameUIState) => {
    setState(nextState);
  }, []);

  const registerCommands = useCallback((nextCommands: GameCommands) => {
    setCommands(nextCommands);
  }, []);

  const clearCommands = useCallback(() => {
    setCommands(null);
  }, []);

  const value = useMemo<GameStoreValue>(
    () => ({
      state,
      commands,
      publishState,
      registerCommands,
      clearCommands,
    }),
    [state, commands, publishState, registerCommands, clearCommands],
  );

  return (
    <GameStoreContext.Provider value={value}>
      {children}
    </GameStoreContext.Provider>
  );
}

export function useGameStore(): GameStoreValue {
  const store = useContext(GameStoreContext);
  if (!store) {
    throw new Error('useGameStore precisa estar dentro de <GameStoreProvider>.');
  }
  return store;
}

export function useGameState(): GameUIState | null {
  return useGameStore().state;
}

export function useGameCommands(): GameCommands | null {
  return useGameStore().commands;
}
