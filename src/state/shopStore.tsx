'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  buyShopItem,
  consumeShopItem,
  createShopState,
  equipShopItem,
  loadShopState,
  saveShopState,
  shopStateFromSheet,
  unequipShopItem,
} from '@/game/equipmentShop';
import type { ShopQuality, ShopResult, ShopState } from '@/types/shop';

interface SheetEquipmentLike {
  itemId: string;
  quality: string;
  quantity: number;
  equipped: boolean;
}

interface ShopStoreValue {
  state: ShopState;
  buy: (itemId: string, quality?: ShopQuality) => ShopResult;
  equip: (itemId: string) => ShopResult;
  unequip: (itemId: string) => ShopResult;
  use: (itemId: string) => ShopResult;
  /** Importação da ficha substitui carteira e itens pelos da ficha. */
  setFromSheet: (zigs: number, equipment: SheetEquipmentLike[]) => void;
  reset: () => void;
}

const ShopStoreContext = createContext<ShopStoreValue | null>(null);

/** Estado da loja fora do combate; as regras de compra ficam em `equipmentShop`. */
export function ShopProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ShopState>(() => createShopState());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setState(loadShopState());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) saveShopState(state);
  }, [loaded, state]);

  const buy = useCallback(
    (itemId: string, quality: ShopQuality = 'comum') => {
      const result = buyShopItem(state, itemId, quality);
      if (result.ok) setState(result.state);
      return result;
    },
    [state],
  );

  const equip = useCallback(
    (itemId: string) => {
      const result = equipShopItem(state, itemId);
      if (result.ok) setState(result.state);
      return result;
    },
    [state],
  );

  const unequip = useCallback(
    (itemId: string) => {
      const result = unequipShopItem(state, itemId);
      if (result.ok) setState(result.state);
      return result;
    },
    [state],
  );

  const use = useCallback(
    (itemId: string) => {
      const result = consumeShopItem(state, itemId);
      if (result.ok) setState(result.state);
      return result;
    },
    [state],
  );

  const setFromSheet = useCallback((zigs: number, equipment: SheetEquipmentLike[]) => {
    setState(shopStateFromSheet(zigs, equipment));
  }, []);

  const reset = useCallback(() => setState(createShopState()), []);

  const value = useMemo<ShopStoreValue>(
    () => ({ state, buy, equip, unequip, use, setFromSheet, reset }),
    [state, buy, equip, unequip, use, setFromSheet, reset],
  );

  return (
    <ShopStoreContext.Provider value={value}>{children}</ShopStoreContext.Provider>
  );
}

export function useShop(): ShopStoreValue {
  const store = useContext(ShopStoreContext);
  if (!store) {
    throw new Error('useShop precisa estar dentro de <ShopProvider>.');
  }
  return store;
}
