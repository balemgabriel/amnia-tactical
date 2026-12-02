import { describe, expect, it } from 'vitest';

import { MANOBRA_QUICK_GROUPS, getManobrasDoGrupo, maxVersionRule } from '@/components/hud/manobrasView';
import { ACOES_MANOBRAS_COMBATE } from '@/data/actionsManobras';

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
});
