import { describe, expect, it } from 'vitest';

import { MANOBRA_QUICK_GROUPS, getManobrasDoGrupo } from '@/components/hud/manobrasView';
import { ACOES_MANOBRAS_COMBATE } from '@/data/actionsManobras';

describe('manobras nas ações rápidas', () => {
  it('não inclui manobras de Descanso', () => {
    expect(ACOES_MANOBRAS_COMBATE.some((entry) => entry.categoria === 'Descanso')).toBe(false);
    expect(MANOBRA_QUICK_GROUPS.some((group) => group.categorias.includes('Descanso'))).toBe(false);
  });

  it('expõe grupos de ofensivas, agarrão e reações', () => {
    const ids = MANOBRA_QUICK_GROUPS.map((group) => group.id);

    expect(ids).toContain('ofensivas');
    expect(ids).toContain('agarrao');
    expect(ids).toContain('reacoes');
    expect(getManobrasDoGrupo('ofensivas').length).toBeGreaterThan(0);
    expect(getManobrasDoGrupo('agarrao').length).toBeGreaterThan(0);
  });
});
