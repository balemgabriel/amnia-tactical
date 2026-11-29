'use client';

import { AppShell } from '@/components/hud/AppShell';
import { GameStoreProvider } from '@/state/gameStore';

export default function TacticalGamePage() {
  return (
    <GameStoreProvider>
      <AppShell />
    </GameStoreProvider>
  );
}
