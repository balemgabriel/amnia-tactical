import { EXAMPLE_ENEMIES } from '@/data/enemies';
import { createMapFeature } from '@/game/mapFeatures';
import type { EnemyDefinition, EnemyTier } from '@/types/combat';
import type {
  GridPos,
  MapFeature,
  MapFeatureKind,
  StructureItemStack,
  WallMaterial,
} from '@/types/game';
import type {
  AmniaMapData,
  CellType,
  MapCell,
  MapObstacle,
  MapStructure,
} from '@/types/map';

export const MAP_MIN_SIZE = 4;
export const MAP_MAX_SIZE = 20;

export type TerrainType = Extract<CellType, 'DIFFICULT' | 'HAZARD'>;

const CELL_TYPES: readonly CellType[] = [
  'FLOOR',
  'DIFFICULT',
  'HAZARD',
  'PLAYER_SPAWN',
  'ENEMY_SPAWN',
];

const ENEMY_TIERS: readonly EnemyTier[] = ['MOOK', 'ROOK', 'ELITE', 'LENDARIO'];
const FEATURE_KINDS: readonly MapFeatureKind[] = [
  'wall',
  'door',
  'window',
  'counter',
  'chest',
  'barrel',
  'crate',
  'staircase',
];
const WALL_MATERIALS: readonly WallMaterial[] = [
  'madeira',
  'tijolos',
  'pedra',
  'ferro',
];

/** Mantém o grid dentro do intervalo que o tabuleiro e o editor suportam. */
export function clampMapSize(value: number): number {
  if (!Number.isFinite(value)) return MAP_MIN_SIZE;
  return Math.min(MAP_MAX_SIZE, Math.max(MAP_MIN_SIZE, Math.round(value)));
}

export function createMapCells(cols: number, rows: number): MapCell[] {
  const safeCols = clampMapSize(cols);
  const safeRows = clampMapSize(rows);
  const cells: MapCell[] = [];
  for (let row = 0; row < safeRows; row += 1) {
    for (let col = 0; col < safeCols; col += 1) {
      cells.push({ col, row, type: 'FLOOR' });
    }
  }
  return cells;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCellType(value: unknown): value is CellType {
  return typeof value === 'string' && CELL_TYPES.includes(value as CellType);
}

function isEnemyTier(value: unknown): value is EnemyTier {
  return typeof value === 'string' && ENEMY_TIERS.includes(value as EnemyTier);
}

function isFeatureKind(value: unknown): value is MapFeatureKind {
  return typeof value === 'string' && FEATURE_KINDS.includes(value as MapFeatureKind);
}

function isWallMaterial(value: unknown): value is WallMaterial {
  return typeof value === 'string' && WALL_MATERIALS.includes(value as WallMaterial);
}

function asInt(value: unknown): number | null {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.round(number);
}

function clampHeight(value: unknown): number {
  const height = asInt(value) ?? 1;
  return Math.min(3, Math.max(1, height));
}

function parseItems(value: unknown): StructureItemStack[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items: StructureItemStack[] = [];
  for (const raw of value) {
    if (!isRecord(raw) || typeof raw.itemId !== 'string' || !raw.itemId) continue;
    const quantity = asInt(raw.quantity);
    if (quantity === null || quantity <= 0) continue;
    items.push({ itemId: raw.itemId, quantity });
  }
  return items;
}

/**
 * Valida e completa um JSON de mapa. Aceita o formato antigo do protótipo
 * (células `OBSTACLE` sem altura) e devolve sempre um grid completo.
 */
export function normalizeAmniaMap(input: unknown): AmniaMapData | null {
  if (!isRecord(input)) return null;

  const cols = clampMapSize(asInt(input.cols) ?? 10);
  const rows = clampMapSize(asInt(input.rows) ?? 10);
  const name =
    typeof input.name === 'string' && input.name.trim().length > 0
      ? input.name.trim().slice(0, 80)
      : 'Mapa sem nome';

  const cellsByKey = new Map<string, MapCell>();
  const legacyObstacles = new Map<string, MapObstacle>();

  if (Array.isArray(input.cells)) {
    for (const raw of input.cells) {
      if (!isRecord(raw)) continue;
      const col = asInt(raw.col);
      const row = asInt(raw.row);
      if (col === null || row === null) continue;
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;

      const key = `${col},${row}`;
      if (raw.type === 'OBSTACLE') {
        legacyObstacles.set(key, { col, row, height: 1, climbable: false });
        cellsByKey.set(key, { col, row, type: 'FLOOR' });
        continue;
      }
      if (!isCellType(raw.type)) continue;

      const enemyTier =
        raw.type === 'ENEMY_SPAWN' && isEnemyTier(raw.enemyTier)
          ? raw.enemyTier
          : raw.type === 'ENEMY_SPAWN'
            ? 'MOOK'
            : undefined;
      cellsByKey.set(key, { col, row, type: raw.type, enemyTier });
    }
  }

  const obstaclesByKey = new Map<string, MapObstacle>(legacyObstacles);
  if (Array.isArray(input.obstacles)) {
    for (const raw of input.obstacles) {
      if (!isRecord(raw)) continue;
      const col = asInt(raw.col);
      const row = asInt(raw.row);
      if (col === null || row === null) continue;
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
      obstaclesByKey.set(`${col},${row}`, {
        col,
        row,
        height: clampHeight(raw.height),
        climbable: raw.climbable === true,
      });
    }
  }

  const featuresByKey = new Map<string, MapStructure>();
  if (Array.isArray(input.features)) {
    for (const raw of input.features) {
      if (!isRecord(raw)) continue;
      const col = asInt(raw.col);
      const row = asInt(raw.row);
      if (col === null || row === null) continue;
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
      if (!isFeatureKind(raw.kind) || !isWallMaterial(raw.material)) continue;
      const key = `${col},${row}`;
      const items = parseItems(raw.items);
      featuresByKey.set(key, {
        id:
          typeof raw.id === 'string' && raw.id.length > 0
            ? raw.id
            : `feature-${col}-${row}`,
        col,
        row,
        kind: raw.kind,
        material: raw.material,
        open: raw.kind !== 'wall' && raw.open === true,
        ...(raw.height !== undefined ? { height: clampHeight(raw.height) } : {}),
        ...(raw.resilience !== undefined
          ? { resilience: Math.max(0, asInt(raw.resilience) ?? 0) }
          : {}),
        ...(raw.capacity !== undefined
          ? { capacity: Math.max(0, asInt(raw.capacity) ?? 0) }
          : {}),
        ...(items ? { items } : {}),
      });
    }
  }

  const cells: MapCell[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      cells.push(
        cellsByKey.get(`${col},${row}`) ?? { col, row, type: 'FLOOR' },
      );
    }
  }

  return {
    version: 1,
    name,
    cols,
    rows,
    cells,
    obstacles: [...obstaclesByKey.values()],
    features: [...featuresByKey.values()],
  };
}

/** Definição de exemplo correspondente ao tier pintado no editor. */
export function getEnemyDefinitionForTier(tier: EnemyTier): EnemyDefinition {
  return EXAMPLE_ENEMIES.find((enemy) => enemy.tier === tier) ?? EXAMPLE_ENEMIES[0];
}

export interface CustomMapBoard {
  cols: number;
  rows: number;
  playerSpawn: GridPos;
  enemySpawns: Array<{ pos: GridPos; tier: EnemyTier }>;
  obstacles: MapObstacle[];
  features: MapFeature[];
  terrain: Map<string, TerrainType>;
  cells: MapCell[];
}

/**
 * Converte o JSON editável no estado que a cena usa: obstacles, features,
 * spawns e terreno. Também protege o tabuleiro de spawns sobre estruturas.
 */
export function buildCustomMapBoard(map: AmniaMapData): CustomMapBoard {
  const safe = normalizeAmniaMap(map) ?? {
    version: 1 as const,
    name: 'Mapa sem nome',
    cols: MAP_MIN_SIZE,
    rows: MAP_MIN_SIZE,
    cells: createMapCells(MAP_MIN_SIZE, MAP_MIN_SIZE),
    obstacles: [],
    features: [],
  };

  const obstacles = safe.obstacles ?? [];
  const features = safe.features ?? [];
  const occupiedKeys = new Set<string>([
    ...obstacles.map((obstacle) => `${obstacle.col},${obstacle.row}`),
    ...features.map((feature) => `${feature.col},${feature.row}`),
  ]);

  const terrain = new Map<string, TerrainType>();
  for (const cell of safe.cells) {
    if (cell.type === 'DIFFICULT' || cell.type === 'HAZARD') {
      terrain.set(`${cell.col},${cell.row}`, cell.type);
    }
  }

  const spawnCells = safe.cells.filter(
    (cell) => cell.type === 'PLAYER_SPAWN' || cell.type === 'ENEMY_SPAWN',
  );

  const playerSpawnCell = spawnCells.find(
    (cell) => cell.type === 'PLAYER_SPAWN' && !occupiedKeys.has(`${cell.col},${cell.row}`),
  );

  const enemySpawns = spawnCells
    .filter(
      (cell) => cell.type === 'ENEMY_SPAWN' && !occupiedKeys.has(`${cell.col},${cell.row}`),
    )
    .map((cell) => ({
      pos: { col: cell.col, row: cell.row },
      tier: cell.enemyTier ?? 'MOOK',
    }));

  const playerSpawn =
    playerSpawnCell !== undefined
      ? { col: playerSpawnCell.col, row: playerSpawnCell.row }
      : findFallbackSpawn(safe.cols, safe.rows, occupiedKeys);

  return {
    cols: safe.cols,
    rows: safe.rows,
    playerSpawn,
    enemySpawns: enemySpawns.filter(
      (spawn) =>
        spawn.pos.col !== playerSpawn.col || spawn.pos.row !== playerSpawn.row,
    ),
    obstacles,
    features: features.map((feature) => createMapFeature(feature)),
    terrain,
    cells: safe.cells,
  };
}

function findFallbackSpawn(
  cols: number,
  rows: number,
  occupiedKeys: ReadonlySet<string>,
): GridPos {
  for (let row = rows - 1; row >= 0; row -= 1) {
    for (let col = 0; col < cols; col += 1) {
      if (!occupiedKeys.has(`${col},${row}`)) return { col, row };
    }
  }
  return { col: 0, row: 0 };
}
