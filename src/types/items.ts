import type { CatalogItem } from '@/systems/items/ItemCatalogLoader';

/** Item mínimo para seleção em UI (compatível com CatalogItem). */
export type ItemDef = Pick<CatalogItem, 'id' | 'name' | 'category'>;

export interface EnemyLootEntry {
  id: string;
  itemId: string;
  quantity: number;
  dropChancePercent: number;
  stealable: boolean;
  pickpocketDifficulty: number;
  isEquipped: boolean;
}
