'use client';

import { PhaserGame } from '@/components/PhaserGame';
import { ImportCharacterPanel } from '@/components/hud/ImportCharacterPanel';
import { HudRoot } from '@/components/hud/HudRoot';
import { GameStoreProvider } from '@/state/gameStore';

export default function TacticalGamePage() {
  return (
    <GameStoreProvider>
      <main className="min-h-screen p-3 text-slate-100 md:p-5">
        <header className="mx-auto mb-3 flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-xl tracking-wide text-amber-200 md:text-2xl">
              Amnia Tactical — Playtest Isométrico
            </h1>
            <p className="text-[11px] text-slate-400">
              Phaser 3.80 • Grid 10x10 • Runas &amp; Mácula • PA &amp; Reações
            </p>
          </div>
          <p className="text-[11px] text-slate-500">
            Clique na grid para agir • tooltips mostram custo e efeito
          </p>
        </header>

        <ImportCharacterPanel />

        <HudRoot>
          <PhaserGame />
        </HudRoot>
      </main>
    </GameStoreProvider>
  );
}
