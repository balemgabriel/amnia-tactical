'use client';

import { useState } from 'react';

import { PhaserGame } from '@/components/PhaserGame';
import { getShopLoadout, shopStateFromSheet } from '@/game/equipmentShop';
import { withShopLoadout } from '@/game/loadoutWithShop';
import { useGameStore } from '@/state/gameStore';
import { useShop } from '@/state/shopStore';
import type { ImportedCharacterLoadout } from '@/types/characterImport';

import { HudRoot } from './HudRoot';
import { ImportCharacterPanel } from './ImportCharacterPanel';
import { MainMenu } from './MainMenu';

type Screen = 'menu' | 'arena' | 'training' | 'stealth';

/** Porta de entrada: menu primeiro; o Phaser só é montado na arena. */
export function AppShell() {
  const { clearCommands } = useGameStore();
  const shop = useShop();
  const [screen, setScreen] = useState<Screen>('menu');
  /** Ficha-base sem bônus da loja; nunca é mutada pelas compras. */
  const [baseLoadout, setBaseLoadout] = useState<ImportedCharacterLoadout | null>(null);
  const [initialLoadout, setInitialLoadout] = useState<ImportedCharacterLoadout | null>(null);

  const buildLoadout = (base: ImportedCharacterLoadout | null) =>
    withShopLoadout(base, getShopLoadout(shop.state));

  const importForShop = (loadout: ImportedCharacterLoadout) => {
    setBaseLoadout(loadout);
    shop.setFromSheet(loadout.zigs ?? 0, loadout.metadata.equipment);
  };

  if (screen === 'menu') {
    return (
      <MainMenu
        onPrepareArena={() => setBaseLoadout(null)}
        onStartCombat={() => {
          setInitialLoadout(buildLoadout(baseLoadout));
          setScreen('arena');
        }}
        onStartTraining={() => {
          setInitialLoadout(buildLoadout(baseLoadout));
          setScreen('training');
        }}
        onStartStealth={() => {
          setInitialLoadout(buildLoadout(baseLoadout));
          setScreen('stealth');
        }}
        onImport={importForShop}
      />
    );
  }

  return (
    <main className="flex h-screen flex-col overflow-hidden p-2 text-slate-100 md:p-3">
      <header className="relative z-30 shrink-0 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg tracking-wide text-amber-200 md:text-xl">
              {screen === 'training'
                ? 'Amnia Tactical — Área de Treino'
                : screen === 'stealth'
                  ? 'Amnia Tactical — Área de Testes de Furtividade'
                  : 'Amnia Tactical — Playtest Isométrico'}
            </h1>
            <p className="text-[11px] text-slate-400">
              {screen === 'training'
                ? 'Dummies inertes • revivem ao morrer • "Reiniciar treino" reconstrói a área'
                : screen === 'stealth'
                  ? 'Sentinelas inertes • cones e ruído • "Reiniciar treino" preserva a ficha'
                  : 'Phaser 3.80 • Grid 10x10 • Runas &amp; Mácula • PA &amp; Reações'}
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
        <ImportCharacterPanel
          onApply={(loadout) => {
            const importedShop = shopStateFromSheet(
              loadout.zigs ?? 0,
              loadout.metadata.equipment,
            );
            shop.setFromSheet(loadout.zigs ?? 0, loadout.metadata.equipment);
            setBaseLoadout(loadout);
            setInitialLoadout(withShopLoadout(loadout, getShopLoadout(importedShop)));
          }}
        />
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <HudRoot training={screen === 'training' || screen === 'stealth'}>
          <PhaserGame
            initialLoadout={initialLoadout}
            trainingMode={screen === 'training'}
            stealthMode={screen === 'stealth'}
          />
        </HudRoot>
      </div>
    </main>
  );
}
