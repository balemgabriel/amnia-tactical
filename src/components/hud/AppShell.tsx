'use client';

import { useState } from 'react';

import { PhaserGame } from '@/components/PhaserGame';
import { useGameStore } from '@/state/gameStore';
import type { ImportedCharacterLoadout } from '@/types/characterImport';

import { HudRoot } from './HudRoot';
import { ImportCharacterPanel } from './ImportCharacterPanel';
import { MainMenu } from './MainMenu';

type Screen = 'menu' | 'arena';

/** Porta de entrada: menu primeiro; o Phaser só é montado na arena. */
export function AppShell() {
  const { clearCommands } = useGameStore();
  const [screen, setScreen] = useState<Screen>('menu');
  const [initialLoadout, setInitialLoadout] = useState<ImportedCharacterLoadout | null>(null);

  if (screen === 'menu') {
    return (
      <MainMenu
        onEnterArena={() => {
          setInitialLoadout(null);
          setScreen('arena');
        }}
        onImportAndEnterArena={(loadout) => {
          setInitialLoadout(loadout);
          setScreen('arena');
        }}
      />
    );
  }

  return (
    <main className="flex h-screen flex-col overflow-hidden p-2 text-slate-100 md:p-3">
      <header className="relative z-30 shrink-0 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg tracking-wide text-amber-200 md:text-xl">
              Amnia Tactical — Playtest Isométrico
            </h1>
            <p className="text-[11px] text-slate-400">
              Phaser 3.80 • Grid 10x10 • Runas &amp; Mácula • PA &amp; Reações
            </p>
          </div>
          <div className="flex items-center gap-2">
            <p className="hidden text-[11px] text-slate-500 lg:block">
              Botão direito abre ações • tooltips mostram custo
            </p>
            <button
              type="button"
              onClick={() => {
                clearCommands();
                setScreen('menu');
              }}
              className="rounded-lg border border-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200"
            >
              ‹ Menu
            </button>
          </div>
        </div>
        <ImportCharacterPanel />
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <HudRoot>
          <PhaserGame initialLoadout={initialLoadout} />
        </HudRoot>
      </div>
    </main>
  );
}
