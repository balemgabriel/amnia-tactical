import { describe, expect, it } from 'vitest';

import { createMapFeature } from '@/game/mapFeatures';
import {
  WINDOW_HEIGHT,
  canClimbOrVault,
  createStructureContainer,
  damageStructure,
  grappleStructure,
  normalizeStructureMaterial,
  repositionStructure,
  resolveElevationStep,
  standOnStructure,
  structureStats,
  throwStructure,
  transferItem,
  type StructureActor,
} from '@/game/structures';
import type { MapFeature, MapFeatureKind, WallMaterial } from '@/types/game';

function structure(
  kind: MapFeatureKind,
  material: WallMaterial = 'madeira',
  overrides: Partial<MapFeature> = {},
): MapFeature {
  return {
    ...createMapFeature({ id: `${kind}-${material}`, kind, material, col: 2, row: 2 }),
    ...overrides,
  };
}

const actor = (overrides: Partial<StructureActor> = {}): StructureActor => ({
  col: 1,
  row: 2,
  elevation: 0,
  forca: 2,
  carryingStructureId: null,
  ...overrides,
});

describe('altura e propriedades das estruturas', () => {
  it('balcão e baú têm metade da altura da janela', () => {
    expect(WINDOW_HEIGHT).toBe(2);
    const half = WINDOW_HEIGHT / 2;
    expect(structureStats('counter', 'madeira').height).toBe(half);
    expect(structureStats('chest', 'madeira').height).toBe(half);
    expect(structureStats('chest', 'ferro').height).toBe(half);
    expect(structureStats('barrel', 'madeira').height).toBe(1);
    expect(structureStats('crate', 'madeira').height).toBe(1);
    expect(structureStats('staircase', 'pedra').height).toBe(1);
  });

  it('balcão aceita qualquer material; baú só madeira/ferro; barril e caixote são madeira', () => {
    for (const material of ['madeira', 'tijolos', 'pedra', 'ferro'] as const) {
      expect(normalizeStructureMaterial('counter', material)).toBe(material);
    }
    expect(normalizeStructureMaterial('chest', 'pedra')).toBe('madeira');
    expect(normalizeStructureMaterial('chest', 'ferro')).toBe('ferro');
    expect(normalizeStructureMaterial('barrel', 'pedra')).toBe('madeira');
    expect(normalizeStructureMaterial('crate', 'ferro')).toBe('madeira');
  });

  it('baú de madeira tem 6 slots/PV 6 com resiliência; ferro tem 8 slots, PV 12, RD 8 e resiliência 8', () => {
    const wood = structureStats('chest', 'madeira');
    expect(wood.capacity).toBe(6);
    expect(wood.hp).toBe(6);
    expect(wood.resilience).toBe(1);

    const iron = structureStats('chest', 'ferro');
    expect(iron.capacity).toBe(8);
    expect(iron.hp).toBe(12);
    expect(iron.rd).toBe(8);
    expect(iron.resilience).toBe(8);

    expect(structure('barrel', 'pedra').material).toBe('madeira');
    expect(structureStats('barrel', 'madeira').capacity).toBe(4);
  });

  it('balcão, baú, caixote e escadaria são ocupáveis; barril não', () => {
    const entity = { col: 1, row: 1 };
    expect(standOnStructure(entity, structure('counter'))).toBe(true);
    expect(standOnStructure(entity, structure('chest'))).toBe(true);
    expect(standOnStructure(entity, structure('crate'))).toBe(true);
    expect(standOnStructure(entity, structure('staircase'))).toBe(true);
    expect(standOnStructure(entity, structure('barrel'))).toBe(false);
    expect(standOnStructure(entity, structure('wall'))).toBe(false);
  });

  it('balcão, baú e caixote podem ser pulados/escalados como uma janela', () => {
    const entity = { col: 1, row: 1 };
    expect(canClimbOrVault(entity, structure('counter'))).toBe(true);
    expect(canClimbOrVault(entity, structure('chest'))).toBe(true);
    expect(canClimbOrVault(entity, structure('crate'))).toBe(true);
    expect(canClimbOrVault(entity, structure('barrel'))).toBe(false);
    expect(canClimbOrVault(entity, structure('staircase'))).toBe(false);
    expect(canClimbOrVault(entity, structure('wall'))).toBe(false);
  });
});

describe('dano, resiliência e drops', () => {
  it('aplica RD subtrativa e depois resiliência (÷2, mínimo 1)', () => {
    const chest = structure('chest', 'madeira');
    const first = damageStructure(chest, 5);
    expect(first.damageApplied).toBe(3);
    expect(first.structure.hp).toBe(3);
    expect(first.destroyed).toBe(false);

    const second = damageStructure(first.structure, 5);
    expect(second.damageApplied).toBe(3);
    expect(second.structure.hp).toBe(0);
    expect(second.destroyed).toBe(true);
  });

  it('baú de ferro tem RD 8 e resiliência 8', () => {
    const iron = structure('chest', 'ferro');
    const outcome = damageStructure(iron, 10);
    expect(outcome.damageApplied).toBe(1);
    expect(outcome.structure.hp).toBe(11);

    const absorbed = damageStructure(iron, 8);
    expect(absorbed.damageApplied).toBe(0);
    expect(absorbed.structure.hp).toBe(12);
  });

  it('barril dropa os itens guardados ao ser destruído', () => {
    const barrel = structure('barrel', 'madeira', {
      items: [
        { itemId: 'racao', quantity: 2 },
        { itemId: 'corda', quantity: 1 },
      ],
    });
    const outcome = damageStructure(barrel, 9);
    expect(outcome.destroyed).toBe(true);
    expect(outcome.droppedItems).toEqual([
      { itemId: 'racao', quantity: 2 },
      { itemId: 'corda', quantity: 1 },
    ]);

    // Não dropa duas vezes.
    const again = damageStructure(outcome.structure, 9);
    expect(again.droppedItems).toEqual([]);
  });

  it('estrutura sem vida não sofre dano nem ressuscita', () => {
    const destroyed = structure('crate', 'madeira', { hp: 0, destroyed: true });
    const outcome = damageStructure(destroyed, 99);
    expect(outcome.damageApplied).toBe(0);
    expect(outcome.structure.hp).toBe(0);
  });
});

describe('inventário de contêineres', () => {
  it('transfere itens empilhando e respeitando os slots', () => {
    const from = createStructureContainer(6, [
      { itemId: 'racao', quantity: 3 },
      { itemId: 'corda', quantity: 1 },
    ]);
    const to = createStructureContainer(2, [{ itemId: 'racao', quantity: 1 }]);

    const result = transferItem(from, to, 'racao', 2);
    expect(result.ok).toBe(true);
    expect(result.transferred).toBe(2);
    expect(result.from.items).toEqual([
      { itemId: 'racao', quantity: 1 },
      { itemId: 'corda', quantity: 1 },
    ]);
    expect(result.to.items).toEqual([{ itemId: 'racao', quantity: 3 }]);

    const full = transferItem(result.from, result.to, 'corda', 1);
    expect(full.ok).toBe(true);
    expect(full.to.items).toHaveLength(2);

    // Destino com todos os slots ocupados por outro item (não empilha).
    const other = createStructureContainer(1, [{ itemId: 'pedra', quantity: 1 }]);
    const blocked = transferItem(result.from, other, 'corda', 1);
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe('Contêiner cheio.');
    expect(blocked.to.items).toEqual([{ itemId: 'pedra', quantity: 1 }]);
  });

  it('recusa item inexistente e quantidade inválida', () => {
    const container = createStructureContainer(4);
    expect(transferItem(container, container, 'nada', 1).ok).toBe(false);
    expect(
      transferItem(
        createStructureContainer(4, [{ itemId: 'racao', quantity: 1 }]),
        container,
        'racao',
        0,
      ).ok,
    ).toBe(false);
  });
});

describe('agarrar, reposicionar e arremessar caixote', () => {
  it('só agarra caixote adjacente e com as mãos livres', () => {
    const crate = structure('crate');
    expect(grappleStructure(actor(), crate)).toBe(true);
    expect(grappleStructure(actor({ col: 0, row: 0 }), crate)).toBe(false);
    expect(
      grappleStructure(actor({ carryingStructureId: 'outro' }), crate),
    ).toBe(false);
  });

  it('reposiciona o caixote agarrado apenas para um tile livre', () => {
    const crate = structure('crate');
    const carrying = actor({ carryingStructureId: crate.id });
    expect(
      repositionStructure(carrying, crate, { col: 3, row: 3 }),
    ).toBe(true);
    expect(
      repositionStructure(carrying, crate, { col: 2, row: 2 }),
    ).toBe(false);
    expect(
      repositionStructure(carrying, crate, { col: 3, row: 3, blocked: true }),
    ).toBe(false);
    expect(
      repositionStructure(actor(), crate, { col: 3, row: 3 }),
    ).toBe(false);
  });

  it('arremessa dentro do alcance e aplica dano no alvo e no caixote', () => {
    const crate = structure('crate');
    const carrying = actor({ carryingStructureId: crate.id, forca: 2 });
    const hit = throwStructure(carrying, crate, {
      col: 5,
      row: 2,
      hasEnemy: true,
    });
    expect(hit.ok).toBe(true);
    expect(hit.maxDistance).toBe(3);
    expect(hit.distance).toBe(3);
    expect(hit.crateDamage).toBe(3);
    expect(hit.targetDamage).toBe(3);

    const miss = throwStructure(carrying, crate, { col: 6, row: 2 });
    expect(miss.ok).toBe(false);
    expect(miss.reason).toContain('alcança');
  });

  it('não arremessa sem agarrar, para o próprio tile ou sem linha de visão', () => {
    const crate = structure('crate');
    expect(throwStructure(actor(), crate, { col: 3, row: 2 }).ok).toBe(false);
    const carrying = actor({ carryingStructureId: crate.id });
    expect(throwStructure(carrying, crate, { col: 2, row: 2 }).ok).toBe(false);
    expect(
      throwStructure(carrying, crate, { col: 3, row: 2, hasLineOfSight: false }).ok,
    ).toBe(false);
  });
});

describe('escadaria', () => {
  it('sobe e desce naturalmente sem ação extra', () => {
    const stair = { col: 2, row: 2, structure: { kind: 'staircase' as const, destroyed: false } };
    const floor = { col: 2, row: 3, elevation: 0 };

    const up = resolveElevationStep(actor(), floor, stair);
    expect(up.automatic).toBe(true);
    expect(up.to).toBe(WINDOW_HEIGHT / 2);
    expect(up.paCost).toBe(0);

    const down = resolveElevationStep(actor({ elevation: WINDOW_HEIGHT / 2 }), stair, floor);
    expect(down.automatic).toBe(true);
    expect(down.from).toBe(WINDOW_HEIGHT / 2);
    expect(down.to).toBe(0);
    expect(down.paCost).toBe(0);
  });

  it('mantém o custo normal fora da escadaria', () => {
    const floor = { col: 0, row: 0, elevation: 0 };
    const platform = { col: 1, row: 0, elevation: 2 };
    const step = resolveElevationStep(actor(), floor, platform);
    expect(step.automatic).toBe(false);
    expect(step.to).toBe(2);
    expect(step.paCost).toBe(1);
  });
});
