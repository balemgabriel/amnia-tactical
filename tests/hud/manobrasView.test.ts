import { describe, expect, it } from 'vitest';

import { MANOBRA_QUICK_GROUPS, getManobrasDoGrupo } from '@/components/hud/manobrasView';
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
});
