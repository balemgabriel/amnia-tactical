import { createEnemyState } from '@/game/combat/enemies';
import { TEXTURE_KEYS } from '@/game/assets';
import type { CombatEnemyState, EnemyDefinition } from '@/types/combat';

/** Inimigos de exemplo, um por tier, prontos para testes ou para a cena. */
export const EXAMPLE_ENEMIES: EnemyDefinition[] = [
  {
    id: 'capanga-sombrio',
    name: 'Capanga Sombrio',
    tier: 'MOOK',
    spriteKey: TEXTURE_KEYS.CAPANGA,
  },
  {
    id: 'sentinela-rook',
    name: 'Sentinela Rook',
    tier: 'ROOK',
    maxClockSegments: 5,
    spriteKey: TEXTURE_KEYS.ROOK,
  },
  {
    id: 'cavaleiro-elite',
    name: 'Cavaleiro Elite',
    tier: 'ELITE',
    maxClockSegments: 8,
    dicePool: 7,
    flags: {
      resilience: true,
      weakPoints: { head: 1 },
    },
    spriteKey: TEXTURE_KEYS.ELITE,
  },
  {
    id: 'tirano-lendario',
    name: 'Tirano Lendário',
    tier: 'LENDARIO',
    maxClockSegments: 14,
    dicePool: 9,
    flags: {
      resilience: true,
      innateArmor: 2,
      weakPoints: { head: 2, wings: 1, tail: 1 },
      soulShield: true,
      bluntWeakness: true,
    },
    spriteKey: TEXTURE_KEYS.LENDARIO,
  },
];

export function getExampleEnemy(id: string): EnemyDefinition | undefined {
  return EXAMPLE_ENEMIES.find((enemy) => enemy.id === id);
}

export function createExampleEnemyState(id: string): CombatEnemyState {
  const definition = getExampleEnemy(id);
  if (!definition) throw new Error(`Inimigo de exemplo não encontrado: ${id}`);
  return createEnemyState(definition);
}
