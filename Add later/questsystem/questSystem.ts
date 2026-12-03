import { GRID_SIZE } from '@/game/isoMath';
import { createEmptyGrid, findPath } from '@/game/pathfinding';
import type { EnemyTier } from '@/game/combat/types';
import type { ItemDef } from '@/types/items';
import type { AmniaMapData, CellType, MapCell } from '@/types/map';

export type QuestObjectiveType =
  | 'ELIMINAR_TODOS'
  | 'ELIMINAR_CHEFE'
  | 'SOBREVIVER_TURNOS'
  | 'COLETAR_RELIQUIA'
  | 'FURTAR_ITEM'; // Integra com Pickpocket

export interface QuestObjective {
  id: string;
  type: QuestObjectiveType;
  description: string;
  targetCount: number;
  targetTier?: EnemyTier;
  optional?: boolean;
}

export interface RoguelikeAffix {
  id: string;
  name: string;
  description: string;
  effectKey:
    | 'NEVOA_DENSA'
    | 'SOLO_INSTAVEL'
    | 'SOBRECARGA_AMBIENTAL'
    | 'REFORCO_INIMIGO';
}

export interface QuestReward {
  gold: number;
  xp: number;
  itemIds: string[];
  restorePvPercent?: number;
  restorePmPercent?: number;
}

export interface QuestDef {
  version: 1;
  id: string;
  title: string;
  description: string;
  isProcedural: boolean;
  seed?: number;
  floorLevel: number; // Andar da run (1, 2, 3, 4...)
  affix?: RoguelikeAffix;
  objectives: QuestObjective[];
  rewards: QuestReward;
  mapData: AmniaMapData;
}

export interface QuestProgressContext {
  currentTurn: number;
  enemiesRemaining: number;
  bossDefeated: boolean;
  relicCollected: boolean;
  itemsStolen: number;
}

export const ROGUELIKE_AFFIXES: RoguelikeAffix[] = [
  {
    id: 'affix-nevoa',
    name: 'Névoa das Cinzas',
    description: 'Ataques e magias acima de 2 tiles sofrem -1d6.',
    effectKey: 'NEVOA_DENSA',
  },
  {
    id: 'affix-instavel',
    name: 'Solo Vulcânico',
    description: 'Mais células de Perigo (HAZARD) espalhadas pela arena.',
    effectKey: 'SOLO_INSTAVEL',
  },
  {
    id: 'affix-sobrecarga',
    name: 'Eco Arcano',
    description: 'Limiar Arcano aumenta em +1 durante este andar.',
    effectKey: 'SOBRECARGA_AMBIENTAL',
  },
  {
    id: 'affix-horda',
    name: 'Patrulha Extra',
    description: 'Um Capanga (MOOK) adicional surge no encontro.',
    effectKey: 'REFORCO_INIMIGO',
  },
];

/** PRNG determinístico (Mulberry32) para repetir a mesma run pela Seed */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickOne<T>(arr: T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

/**
 * Gera uma Quest + Mapa procedural estilo Roguelike garantindo caminho válido (BFS).
 */
export function generateRoguelikeQuest(params: {
  floorLevel: number;
  seed?: number;
  cols?: number;
  rows?: number;
  itemPool: ItemDef[];
}): QuestDef {
  const seed = params.seed ?? Math.floor(Math.random() * 999999);
  const rand = createSeededRandom(seed);
  const cols = params.cols ?? GRID_SIZE;
  const rows = params.rows ?? GRID_SIZE;
  const floor = Math.max(1, params.floorLevel);

  const affix = pickOne(ROGUELIKE_AFFIXES, rand);

  // Define composição de inimigos por andar
  const enemyTiers: EnemyTier[] =
    floor === 1
      ? ['MOOK', 'MOOK', 'ROOK']
      : floor === 2
        ? ['MOOK', 'ROOK', 'ROOK']
        : floor === 3
          ? ['MOOK', 'MOOK', 'ELITE']
          : ['MOOK', 'ROOK', 'LENDARIO'];

  if (affix.effectKey === 'REFORCO_INIMIGO') {
    enemyTiers.push('MOOK');
  }

  // Gera spawns válidos
  const playerSpawn = { col: 1, row: rows - 2 };
  const enemySpawns: { col: number; row: number; tier: EnemyTier }[] = [];
  const usedKeys = new Set<string>([`${playerSpawn.col},${playerSpawn.row}`]);

  for (const tier of enemyTiers) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const col = Math.floor(cols / 2) + Math.floor(rand() * Math.ceil(cols / 2));
      const row = Math.floor(rand() * Math.max(2, Math.floor(rows * 0.65)));
      const key = `${col},${row}`;
      if (!usedKeys.has(key) && col < cols && row < rows) {
        usedKeys.add(key);
        enemySpawns.push({ col, row, tier });
        break;
      }
    }
  }

  // Gera obstáculos garantindo via BFS que TODOS os inimigos são alcançáveis
  const blocked = createEmptyGrid();
  const obstacleCount = Math.floor((cols * rows) * 0.12);

  for (let i = 0; i < obstacleCount; i++) {
    const col = Math.floor(rand() * cols);
    const row = Math.floor(rand() * rows);
    const key = `${col},${row}`;
    if (usedKeys.has(key) || blocked[row]?.[col]) continue;

    blocked[row][col] = true;
    const allReachable = enemySpawns.every(
      (e) =>
        findPath(playerSpawn, { col: e.col, row: e.row }, {
          blocked,
          occupiedKeys: new Set(),
        }) !== null,
    );

    if (!allReachable) {
      blocked[row][col] = false; // Desfaz se bloquear a passagem!
    }
  }

  // Monta as células do mapa
  const hazardChance = affix.effectKey === 'SOLO_INSTAVEL' ? 0.14 : 0.05;
  const cells: MapCell[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (col === playerSpawn.col && row === playerSpawn.row) {
        cells.push({ col, row, type: 'PLAYER_SPAWN' });
        continue;
      }

      const spawn = enemySpawns.find((e) => e.col === col && e.row === row);
      if (spawn) {
        cells.push({ col, row, type: 'ENEMY_SPAWN', enemyTier: spawn.tier });
        continue;
      }

      if (blocked[row]?.[col]) {
        cells.push({ col, row, type: 'OBSTACLE' });
        continue;
      }

      const roll = rand();
      const type: CellType =
        roll < hazardChance
          ? 'HAZARD'
          : roll < hazardChance + 0.08
            ? 'DIFFICULT'
            : 'FLOOR';

      cells.push({ col, row, type });
    }
  }

  const hasBoss = enemyTiers.includes('ELITE') || enemyTiers.includes('LENDARIO');
  const mainObjective: QuestObjective = hasBoss
    ? {
        id: 'obj-main',
        type: 'ELIMINAR_CHEFE',
        description: `Derrote o ${enemyTiers.includes('LENDARIO') ? 'Lendário' : 'Elite'} da câmara.`,
        targetCount: 1,
        targetTier: enemyTiers.includes('LENDARIO') ? 'LENDARIO' : 'ELITE',
      }
    : {
        id: 'obj-main',
        type: 'ELIMINAR_TODOS',
        description: 'Elimine todos os inimigos da câmara.',
        targetCount: enemySpawns.length,
      };

  const bonusObjective: QuestObjective = {
    id: 'obj-bonus',
    type: 'FURTAR_ITEM',
    description: 'Bônus: Furtar ao menos 1 item antes de finalizar.',
    targetCount: 1,
    optional: true,
  };

  const rewardItem =
    params.itemPool.length > 0 ? [pickOne(params.itemPool, rand).id] : [];

  const titleThemes = [
    'Cripta das Runas Partidas',
    'Salão do Eco Sombrio',
    'Forja Abandonada de Amnia',
    'Câmara do Véu',
  ];

  return {
    version: 1,
    id: `quest-rogue-${seed}`,
    title: `Andar ${floor}: ${pickOne(titleThemes, rand)}`,
    description: `Encontro procedural (Seed #${seed}). Condição da sala: ${affix.name}.`,
    isProcedural: true,
    seed,
    floorLevel: floor,
    affix,
    objectives: [mainObjective, bonusObjective],
    rewards: {
      gold: 30 * floor,
      xp: 50 * floor,
      itemIds: rewardItem,
      restorePvPercent: 25,
      restorePmPercent: 50,
    },
    mapData: {
      version: 1,
      name: `Andar ${floor} (#${seed})`,
      cols,
      rows,
      cells,
    },
  };
}

/** Verifica em tempo real no combate se a quest foi concluída */
export function evaluateQuestCompletion(
  quest: QuestDef,
  ctx: QuestProgressContext,
): { completed: boolean; bonusCompleted: boolean } {
  const required = quest.objectives.filter((o) => !o.optional);
  const optional = quest.objectives.filter((o) => o.optional);

  const isMet = (obj: QuestObjective): boolean => {
    switch (obj.type) {
      case 'ELIMINAR_TODOS':
        return ctx.enemiesRemaining === 0;
      case 'ELIMINAR_CHEFE':
        return ctx.bossDefeated;
      case 'SOBREVIVER_TURNOS':
        return ctx.currentTurn >= obj.targetCount;
      case 'COLETAR_RELIQUIA':
        return ctx.relicCollected;
      case 'FURTAR_ITEM':
        return ctx.itemsStolen >= obj.targetCount;
    }
  };

  return {
    completed: required.length > 0 && required.every(isMet),
    bonusCompleted: optional.length > 0 && optional.every(isMet),
  };
}