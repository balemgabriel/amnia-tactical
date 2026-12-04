import { describe, expect, it } from 'vitest';

import {
  blocksMovement,
  blocksSight,
  createMapFeature,
  damageMapFeature,
  hasLineOfSight,
  lineTilesBetween,
  toggleMapFeature,
  WALL_MATERIAL_STATS,
  windowCrossing,
} from '@/game/mapFeatures';

const wall = (kind: 'wall' | 'door' | 'window', open = false) =>
  createMapFeature({ id: `${kind}-1`, kind, material: 'madeira', col: 3, row: 3, open });

describe('paredes destrutíveis', () => {
  it('cada material tem PV e RD próprios', () => {
    expect(WALL_MATERIAL_STATS).toEqual({
      madeira: { pv: 5, rd: 1 },
      tijolos: { pv: 6, rd: 2 },
      pedra: { pv: 7, rd: 3 },
      ferro: { pv: 12, rd: 4 },
    });
    for (const material of ['madeira', 'tijolos', 'pedra', 'ferro'] as const) {
      const feature = createMapFeature({ id: material, kind: 'wall', material, col: 0, row: 0 });
      expect(feature.hp).toBe(WALL_MATERIAL_STATS[material].pv);
      expect(feature.rd).toBe(WALL_MATERIAL_STATS[material].rd);
    }
  });

  it('RD é subtrativa e a parede quebra ao chegar a 0 PV', () => {
    const first = damageMapFeature(wall('wall'), 3);
    expect(first.damageApplied).toBe(2);
    expect(first.feature.hp).toBe(3);
    expect(first.destroyed).toBe(false);

    const second = damageMapFeature(first.feature, 1);
    expect(second.damageApplied).toBe(0);
    expect(second.feature.hp).toBe(3);

    const last = damageMapFeature(first.feature, 4);
    expect(last.damageApplied).toBe(3);
    expect(last.feature.hp).toBe(0);
    expect(last.destroyed).toBe(true);
    expect(blocksMovement(last.feature)).toBe(false);
    expect(blocksSight(last.feature)).toBe(false);
  });

  it('abre/fecha apenas portas e janelas', () => {
    expect(toggleMapFeature(wall('wall')).open).toBe(false);
    expect(toggleMapFeature(wall('door')).open).toBe(true);
    expect(toggleMapFeature(wall('door', true)).open).toBe(false);
    expect(toggleMapFeature(wall('window')).open).toBe(true);
  });

  it('porta aberta deixa passar; janela aberta continua exigindo escalada', () => {
    const closedDoor = wall('door');
    const openDoor = toggleMapFeature(closedDoor);
    expect(blocksMovement(closedDoor)).toBe(true);
    expect(blocksMovement(openDoor)).toBe(false);

    const closedWindow = wall('window');
    const openWindow = toggleMapFeature(closedWindow);
    expect(blocksMovement(openWindow)).toBe(true);
    expect(blocksSight(closedWindow)).toBe(true);
    expect(blocksSight(openWindow)).toBe(false);
  });
});

describe('linha de visão', () => {
  it('interpola os tiles da linha, incluindo os cantos de passos diagonais', () => {
    expect(lineTilesBetween({ col: 0, row: 0 }, { col: 3, row: 0 })).toEqual([
      { col: 0, row: 0 },
      { col: 1, row: 0 },
      { col: 2, row: 0 },
      { col: 3, row: 0 },
    ]);
    const diagonal = lineTilesBetween({ col: 0, row: 0 }, { col: 2, row: 2 });
    expect(diagonal).toContainEqual({ col: 1, row: 0 });
    expect(diagonal).toContainEqual({ col: 0, row: 1 });
    expect(diagonal).toContainEqual({ col: 1, row: 1 });
    expect(diagonal.at(-1)).toEqual({ col: 2, row: 2 });
  });

  it('parede e porta/janela fechadas bloqueiam; abertas restauram a visão', () => {
    const from = { col: 0, row: 3 };
    const to = { col: 6, row: 3 };
    const blocker = { ...wall('wall'), col: 3, row: 3 };

    expect(hasLineOfSight(from, to, [blocker])).toBe(false);
    expect(hasLineOfSight(from, to, [damageMapFeature(blocker, 99).feature])).toBe(true);

    const door = { ...wall('door'), col: 3, row: 3 };
    expect(hasLineOfSight(from, to, [door])).toBe(false);
    expect(hasLineOfSight(from, to, [toggleMapFeature(door)])).toBe(true);

    const windowFeature = { ...wall('window'), col: 3, row: 3 };
    expect(hasLineOfSight(from, to, [windowFeature])).toBe(false);
    expect(hasLineOfSight(from, to, [toggleMapFeature(windowFeature)])).toBe(true);
  });

  it('ignora estruturas na origem e no destino', () => {
    const startFeature = { ...wall('wall'), col: 0, row: 3 };
    const endFeature = { ...wall('wall'), col: 6, row: 3 };
    expect(
      hasLineOfSight({ col: 0, row: 3 }, { col: 6, row: 3 }, [startFeature, endFeature]),
    ).toBe(true);
  });
});

describe('travessia de janela', () => {
  it('só atravessa janela aberta com adjacência ortogonal', () => {
    const openWindow = toggleMapFeature({ ...wall('window'), col: 4, row: 4 });
    expect(windowCrossing(openWindow, { col: 3, row: 4 })).toEqual({ col: 5, row: 4 });
    expect(windowCrossing(openWindow, { col: 4, row: 5 })).toEqual({ col: 4, row: 3 });
    expect(windowCrossing(openWindow, { col: 3, row: 3 })).toBeNull();
    expect(windowCrossing(wall('window'), { col: 3, row: 4 })).toBeNull();
  });

  it('não sai do tabuleiro', () => {
    const openWindow = toggleMapFeature({ ...wall('window'), col: 0, row: 0 });
    expect(windowCrossing(openWindow, { col: 1, row: 0 })).toBeNull();
  });
});
