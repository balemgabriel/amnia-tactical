'use client';

import { AppShell } from '@/components/hud/AppShell';
import { GameStoreProvider } from '@/state/gameStore';
import { ShopProvider } from '@/state/shopStore';

export default function TacticalGamePage() {
  return (
    <GameStoreProvider>
      <ShopProvider>
        <AppShell />
      </ShopProvider>
    </GameStoreProvider>
  );
}
