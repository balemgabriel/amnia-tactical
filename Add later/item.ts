import type { DamageType } from '@/game/combat/types';

export type ItemCategory =
  | 'ARMA'
  | 'ARMADURA'
  | 'CONSUMIVEL'
  | 'TESOURO'
  | 'RELICARIO';

export type ItemRarity = 'COMUM' | 'RARO' | 'EPICO' | 'LENDARIO';

export interface ItemStatsBonus {
  baseDamage?: number;
  damageType?: DamageType;
  range?: number;
  bonusAttackDice?: number;
  bonusDefenseDice?: number;
  grantResilience?: boolean;
  innateArmorBonus?: number;
  healPv?: number;
  restorePm?: number;
}

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  valueGold: number;
  description: string;
  stats: ItemStatsBonus;
}

export interface EnemyLootEntry {
  id: string;
  itemId: string;
  quantity: number;
  dropChancePercent: number; // 1 a 100
  stealable: boolean;        // Pode ser roubado com Pickpocket?
  pickpocketDifficulty: number; // Sucessos (MoS) exigidos para furtar
  isEquipped: boolean;       // Se true, aplica bônus em combate
}

export const DEFAULT_ITEM_POOL: ItemDef[] = [
  {
    id: 'item-adaga-ferrugem',
    name: 'Adaga Enferrujada',
    category: 'ARMA',
    rarity: 'COMUM',
    valueGold: 15,
    description: 'Lâmina leve usada por capangas.',
    stats: { baseDamage: 1, damageType: 'PERFURANTE', range: 1 },
  },
  {
    id: 'item-martelo-basalto',
    name: 'Malho de Basalto',
    category: 'ARMA',
    rarity: 'RARO',
    valueGold: 60,
    description: 'Arma pesada eficaz contra estruturas e golem.',
    stats: {
      baseDamage: 3,
      damageType: 'CONTUNDENTE',
      range: 1,
      bonusAttackDice: 1,
    },
  },
  {
    id: 'item-cota-cinzas',
    name: 'Cota das Cinzas',
    category: 'ARMADURA',
    rarity: 'RARO',
    valueGold: 85,
    description: 'Armadura forjada com cinza arcana.',
    stats: { bonusDefenseDice: 1, innateArmorBonus: 1 },
  },
  {
    id: 'item-frasco-mana',
    name: 'Frasco de Éter',
    category: 'CONSUMIVEL',
    rarity: 'COMUM',
    valueGold: 25,
    description: 'Restaura mana em combate.',
    stats: { restorePm: 4 },
  },
  {
    id: 'item-gema-sacrificio',
    name: 'Gema de Sacrifício',
    category: 'TESOURO',
    rarity: 'EPICO',
    valueGold: 150,
    description: 'Aceita como oferenda pela Runa de Sacrifício.',
    stats: {},
  },
];