import { describe, expect, it } from 'vitest';

import {
  MANOBRA_QUICK_GROUPS,
  faltaAlvoAgarrado,
  getManobrasDoGrupo,
  maxVersionRule,
  podeUsarRegraManobra,
} from '@/components/hud/manobrasView';
import { ACOES_MANOBRAS_COMBATE } from '@/data/actionsManobras';
import { getManeuverRule } from '@/game/combat/maneuvers';
import type { GameUIState } from '@/types/game';

describe('manobras nas ações rápidas', () => {
  it('mantém Descanso fora do combate, mas disponível em grupo próprio', () => {
    expect(ACOES_MANOBRAS_COMBATE.some((entry) => entry.categoria === 'Descanso')).toBe(false);
    expect(MANOBRA_QUICK_GROUPS.some((group) => group.categorias.includes('Descanso'))).toBe(true);
    expect(getManobrasDoGrupo('descanso').length).toBe(12);
  });

  it('expõe grupos de ofensivas, agarrão, reações e manobras defensivas', () => {
    const ids = MANOBRA_QUICK_GROUPS.map((group) => group.id);
    const labels = MANOBRA_QUICK_GROUPS.map((group) => group.label);

    expect(ids).toContain('ofensivas');
    expect(ids).toContain('agarrao');
    expect(ids).toContain('reacoes');
    expect(ids).toContain('defensivas');
    expect(labels).toContain('Manobras Defensivas');
    expect(getManobrasDoGrupo('ofensivas').length).toBeGreaterThan(0);
    expect(getManobrasDoGrupo('agarrao').length).toBeGreaterThan(0);
    expect(getManobrasDoGrupo('defensivas').length).toBe(7);
  });

  it('resolve a versão máxima apenas para manobras que a possuem', () => {
    const find = (id: string) =>
      ACOES_MANOBRAS_COMBATE.find((entry) => entry.id === id)!;

    for (const id of ['recuar', 'desvio', 'provocar']) {
      expect(maxVersionRule(find(id))?.id).toBe(`${id}-maximo`);
    }
    expect(maxVersionRule(find('esconder'))).toBeNull();
    expect(maxVersionRule(find('finta'))).toBeNull();
  });

  it('bloqueia manobras de agarrão sem alvo já agarrado', () => {
    const state = (grappled: boolean) =>
      ({
        phase: 'PLAYER_TURN',
        player: { pa: 6 },
        enemies: [{ defeated: false, grappledBy: grappled ? 'player' : null }],
      }) as unknown as GameUIState;

    const find = (id: string) =>
      ACOES_MANOBRAS_COMBATE.find((entry) => entry.id === id)!;
    const restringir = getManeuverRule('restringir')!;

    expect(faltaAlvoAgarrado(find('restringir'), state(false))).toBe(true);
    expect(podeUsarRegraManobra(restringir, state(false))).toBe(false);
    expect(faltaAlvoAgarrado(find('restringir'), state(true))).toBe(false);
    expect(podeUsarRegraManobra(restringir, state(true))).toBe(true);
    expect(faltaAlvoAgarrado(find('agarrar'), state(false))).toBe(false);
  });
});
