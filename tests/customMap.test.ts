import { describe, expect, it } from 'vitest';

import {
  buildCustomMapBoard,
  clampMapSize,
  createMapCells,
  getEnemyDefinitionForTier,
  MAP_MAX_SIZE,
  MAP_MIN_SIZE,
  normalizeAmniaMap,
} from '@/game/customMap';
import type { AmniaMapData } from '@/types/map';

function mapPayload(overrides: Partial<AmniaMapData> = {}): AmniaMapData {
  return {
    version: 1,
    name: 'Teste',
    cols: 4,
    rows: 4,
    cells: createMapCells(4, 4),
    obstacles: [],
    features: [],
    ...overrides,
  };
}

describe('dimensões do mapa', () => {
  it('limita o grid entre 4 e 20 e arredonda valores', () => {
    expect(clampMapSize(1)).toBe(MAP_MIN_SIZE);
    expect(clampMapSize(7.6)).toBe(8);
    expect(clampMapSize(20)).toBe(20);
    expect(clampMapSize(50)).toBe(MAP_MAX_SIZE);
    expect(clampMapSize(Number.NaN)).toBe(MAP_MIN_SIZE);
  });

  it('cria o grid completo em ordem de linha com todos os tiles livres', () => {
    const cells = createMapCells(5, 4);
    expect(cells).toHaveLength(20);
    expect(cells[0]).toEqual({ col: 0, row: 0, type: 'FLOOR' });
    expect(cells[4]).toEqual({ col: 4, row: 0, type: 'FLOOR' });
    expect(cells[5]).toEqual({ col: 0, row: 1, type: 'FLOOR' });
    expect(cells.every((cell) => cell.type === 'FLOOR')).toBe(true);
  });
});

describe('normalizeAmniaMap', () => {
  it('recusa entradas que não são objetos', () => {
    expect(normalizeAmniaMap(null)).toBeNull();
    expect(normalizeAmniaMap('mapa')).toBeNull();
    expect(normalizeAmniaMap(42)).toBeNull();
  });

  it('preenche dimensões, nome e todos os tiles ausentes', () => {
    const normalized = normalizeAmniaMap({
      cols: 4,
      rows: 4,
      cells: [{ col: 1, row: 1, type: 'HAZARD' }],
    });

    expect(normalized?.name).toBe('Mapa sem nome');
    expect(normalized?.cells).toHaveLength(16);
    expect(
      normalized?.cells.find((cell) => cell.col === 1 && cell.row === 1)?.type,
    ).toBe('HAZARD');
    expect(
      normalized?.cells.find((cell) => cell.col === 0 && cell.row === 0)?.type,
    ).toBe('FLOOR');
  });

  it('converte células OBSTACLE do protótipo antigo em obstáculos sem altura', () => {
    const normalized = normalizeAmniaMap({
      name: '  Legado  ',
      cols: 4,
      rows: 4,
      cells: [
        { col: 2, row: 1, type: 'OBSTACLE' },
        { col: 1, row: 1, type: 'PLAYER_SPAWN' },
      ],
    });

    expect(normalized?.name).toBe('Legado');
    expect(normalized?.obstacles).toEqual([
      { col: 2, row: 1, height: 1, climbable: false },
    ]);
    expect(
      normalized?.cells.find((cell) => cell.col === 2 && cell.row === 1)?.type,
    ).toBe('FLOOR');
  });

  it('valida tiers de spawn e usa MOOK como padrão', () => {
    const normalized = normalizeAmniaMap({
      cols: 5,
      rows: 5,
      cells: [
        { col: 0, row: 0, type: 'ENEMY_SPAWN', enemyTier: 'ELITE' },
        { col: 1, row: 0, type: 'ENEMY_SPAWN', enemyTier: 'DRAGAO' },
        { col: 2, row: 0, type: 'ENEMY_SPAWN' },
      ],
    });

    const tiers = normalized?.cells
      .filter((cell) => cell.type === 'ENEMY_SPAWN')
      .map((cell) => cell.enemyTier);
    expect(tiers).toEqual(['ELITE', 'MOOK', 'MOOK']);
  });

  it('ignora células e estruturas fora do grid', () => {
    const normalized = normalizeAmniaMap({
      cols: 4,
      rows: 4,
      cells: [{ col: 9, row: 9, type: 'HAZARD' }],
      obstacles: [{ col: -1, row: 0, height: 2, climbable: true }],
      features: [{ col: 0, row: 4, kind: 'wall', material: 'pedra' }],
    });

    expect(normalized?.obstacles).toEqual([]);
    expect(normalized?.features).toEqual([]);
    expect(normalized?.cells.every((cell) => cell.type === 'FLOOR')).toBe(true);
  });

  it('valida kind/material e normaliza abertura das estruturas', () => {
    const normalized = normalizeAmniaMap({
      cols: 4,
      rows: 4,
      features: [
        { col: 0, row: 0, kind: 'wall', material: 'madeira', open: true, id: 'parede' },
        { col: 1, row: 0, kind: 'door', material: 'tijolos', open: true },
        { col: 2, row: 0, kind: 'window', material: 'pedra', open: false },
        { col: 3, row: 0, kind: 'portao', material: 'pedra' },
        { col: 3, row: 1, kind: 'door', material: 'diamante' },
      ],
    });

    expect(normalized?.features).toEqual([
      {
        id: 'parede',
        col: 0,
        row: 0,
        kind: 'wall',
        material: 'madeira',
        open: false,
      },
      {
        id: 'feature-1-0',
        col: 1,
        row: 0,
        kind: 'door',
        material: 'tijolos',
        open: true,
      },
      {
        id: 'feature-2-0',
        col: 2,
        row: 0,
        kind: 'window',
        material: 'pedra',
        open: false,
      },
    ]);
  });
});

describe('buildCustomMapBoard', () => {
  it('separa terreno, spawns, obstáculos e estruturas', () => {
    const map = mapPayload({
      cols: 6,
      rows: 5,
      cells: createMapCells(6, 5).map((cell) => {
        if (cell.col === 1 && cell.row === 1) return { ...cell, type: 'DIFFICULT' };
        if (cell.col === 2 && cell.row === 1) return { ...cell, type: 'HAZARD' };
        if (cell.col === 4 && cell.row === 4) return { ...cell, type: 'PLAYER_SPAWN' };
        if (cell.col === 0 && cell.row === 0) {
          return { ...cell, type: 'ENEMY_SPAWN', enemyTier: 'ROOK' };
        }
        return cell;
      }),
      obstacles: [{ col: 3, row: 3, height: 3, climbable: true }],
      features: [
        { id: 'janela', col: 5, row: 2, kind: 'window', material: 'pedra', open: true },
      ],
    });

    const board = buildCustomMapBoard(map);

    expect(board.cols).toBe(6);
    expect(board.rows).toBe(5);
    expect(board.playerSpawn).toEqual({ col: 4, row: 4 });
    expect(board.enemySpawns).toEqual([
      { pos: { col: 0, row: 0 }, tier: 'ROOK' },
    ]);
    expect(board.terrain.get('1,1')).toBe('DIFFICULT');
    expect(board.terrain.get('2,1')).toBe('HAZARD');
    expect(board.terrain.size).toBe(2);
    expect(board.obstacles).toEqual([
      { col: 3, row: 3, height: 3, climbable: true },
    ]);
    expect(board.features).toHaveLength(1);
    expect(board.features[0]).toMatchObject({
      id: 'janela',
      kind: 'window',
      material: 'pedra',
      open: true,
      maxHp: 7,
      rd: 3,
    });
  });

  it('usa um tile livre quando o spawn do jogador está ocupado', () => {
    const map = mapPayload({
      cols: 4,
      rows: 4,
      cells: createMapCells(4, 4).map((cell) =>
        cell.col === 0 && cell.row === 3
          ? { ...cell, type: 'PLAYER_SPAWN' }
          : cell,
      ),
      obstacles: [{ col: 0, row: 3, height: 1, climbable: false }],
    });

    const board = buildCustomMapBoard(map);

    expect(board.playerSpawn).toEqual({ col: 1, row: 3 });
  });

  it('remove inimigos que caem no spawn escolhido do jogador', () => {
    const map = mapPayload({
      cols: 4,
      rows: 4,
      cells: createMapCells(4, 4).map((cell) => {
        if (cell.col === 1 && cell.row === 3) return { ...cell, type: 'PLAYER_SPAWN' };
        if (cell.col === 1 && cell.row === 3) return { ...cell, type: 'ENEMY_SPAWN' };
        if (cell.col === 2 && cell.row === 2) return { ...cell, type: 'ENEMY_SPAWN' };
        return cell;
      }),
    });

    const board = buildCustomMapBoard(map);

    expect(board.enemySpawns).toEqual([
      { pos: { col: 2, row: 2 }, tier: 'MOOK' },
    ]);
  });

  it('usa apenas o primeiro spawn do jogador e cai em um tile livre sem spawn', () => {
    const cells = createMapCells(4, 4).map((cell) => {
      if (cell.col === 0 && cell.row === 3) {
        return { ...cell, type: 'PLAYER_SPAWN' as const };
      }
      if (cell.col === 1 && cell.row === 3) {
        return { ...cell, type: 'PLAYER_SPAWN' as const };
      }
      return cell;
    });
    const board = buildCustomMapBoard(mapPayload({ cells }));
    expect(board.playerSpawn).toEqual({ col: 0, row: 3 });

    const withoutSpawn = buildCustomMapBoard(
      mapPayload({ cells: createMapCells(4, 4) }),
    );
    expect(withoutSpawn.playerSpawn).toEqual({ col: 0, row: 3 });
  });
});

describe('getEnemyDefinitionForTier', () => {
  it('devolve uma definição de exemplo para cada tier', () => {
    for (const tier of ['MOOK', 'ROOK', 'ELITE', 'LENDARIO'] as const) {
      expect(getEnemyDefinitionForTier(tier).tier).toBe(tier);
    }
  });
});
