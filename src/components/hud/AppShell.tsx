'use client';

import { useState } from 'react';

import { PhaserGame } from '@/components/PhaserGame';
import { MapEditor } from '@/components/editor/MapEditor';
import { getShopLoadout, shopStateFromSheet } from '@/game/equipmentShop';
import { withShopLoadout } from '@/game/loadoutWithShop';
import { useGameStore } from '@/state/gameStore';
import { useShop } from '@/state/shopStore';
import type { ImportedCharacterLoadout } from '@/types/characterImport';
import type { AmniaMapData } from '@/types/map';

import { HudRoot } from './HudRoot';
import { ImportCharacterPanel } from './ImportCharacterPanel';
import { MainMenu } from './MainMenu';

type Screen = 'menu' | 'arena' | 'training' | 'stealth' | 'map-editor' | 'custom-map';

/** Porta de entrada: menu primeiro; o Phaser só é montado na arena. */
export function AppShell() {
  const { clearCommands } = useGameStore();
  const shop = useShop();
  const [screen, setScreen] = useState<Screen>('menu');
  /** Ficha-base sem bônus da loja; nunca é mutada pelas compras. */
  const [baseLoadout, setBaseLoadout] = useState<ImportedCharacterLoadout | null>(null);
  const [initialLoadout, setInitialLoadout] = useState<ImportedCharacterLoadout | null>(null);
  const [customMap, setCustomMap] = useState<AmniaMapData | null>(null);
  /** Editor de mapas é ferramenta de dev; em produção exige opt-in explícito. */
  const devToolsEnabled =
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PUBLIC_ENABLE_MAP_EDITOR === '1';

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
        onOpenMapEditor={() => setScreen('map-editor')}
        showDevTools={devToolsEnabled}
        onImport={importForShop}
      />
    );
  }

  if (screen === 'map-editor') {
    return (
      <main className="flex h-screen flex-col overflow-hidden p-2 text-slate-100 md:p-3">
        <header className="flex flex-wrap items-center justify-between gap-2 pb-2">
          <div>
            <h1 className="font-display text-lg tracking-wide text-amber-200 md:text-xl">
              Amnia Tactical — Editor de Mapas
            </h1>
            <p className="text-[11px] text-slate-400">
              Ferramenta de dev • pintar com o mouse • exportar/importar JSON • testar no grid
              isométrico
            </p>
          </div>
          <button
            type="button"
            onClick={() => setScreen('menu')}
            className="rounded-lg border border-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200"
          >
            ‹ Menu
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-auto pr-1">
          <MapEditor
            onPlayMap={(map) => {
              setCustomMap(map);
              setScreen('custom-map');
            }}
          />
        </div>
      </main>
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
                  : screen === 'custom-map'
                    ? `Amnia Tactical — Mapa: ${customMap?.name ?? 'Personalizado'}`
                    : 'Amnia Tactical — Playtest Isométrico'}
            </h1>
            <p className="text-[11px] text-slate-400">
              {screen === 'training'
                ? 'Dummies inertes • revivem ao morrer • "Reiniciar treino" reconstrói a área'
                : screen === 'stealth'
                  ? 'Sentinelas inertes • cones e ruído • "Reiniciar treino" preserva a ficha'
                  : screen === 'custom-map'
                    ? `Mapa do editor • ${customMap?.cols ?? 10}x${customMap?.rows ?? 10} • obstáculos, estruturas e spawns`
                    : 'Phaser 3.80 • Grid 10x10 • Runas &amp; Mácula • PA &amp; Reações'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <p className="hidden text-[11px] text-slate-500 lg:block">
              Botão direito abre ações • tooltips mostram custo
            </p>
            {screen === 'custom-map' && (
              <button
                type="button"
                onClick={() => setScreen('map-editor')}
                className="rounded-lg border border-sky-500/50 bg-sky-500/10 px-3 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/20"
              >
                ‹ Editor
              </button>
            )}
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
            customMap={screen === 'custom-map' ? customMap : null}
          />
        </HudRoot>
      </div>
    </main>
  );
}
