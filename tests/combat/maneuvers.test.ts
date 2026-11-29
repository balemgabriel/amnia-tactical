import { describe, expect, it } from 'vitest';

import { ACOES_MANOBRAS_COMBATE } from '@/data/actionsManobras';
import {
  getManeuverPaCost,
  getManeuverRule,
  getManeuverRuleIds,
} from '@/game/combat/maneuvers';

describe('manobras defensivas executáveis', () => {
  it('marca todas as manobras defensivas como implementadas', () => {
    const defensivas = ACOES_MANOBRAS_COMBATE.filter(
      (entry) => entry.categoria === 'Defensivas e utilitárias',
    );

    expect(defensivas.length).toBe(7);
    for (const entry of defensivas) {
      expect(entry.implementada).toBe(true);
      expect(getManeuverRule(entry.id)).not.toBeNull();
    }
  });

  it('custa 1 PA em cada manobra defensiva', () => {
    for (const id of [
      'recuar',
      'desvio',
      'esconder',
      'procurar',
      'finta',
      'intimidar',
      'provocar',
    ]) {
      expect(getManeuverPaCost(id)).toBe(1);
    }
  });

  it('define efeitos reais e alvo obrigatório quando necessário', () => {
    expect(getManeuverRule('recuar')?.effects).toContainEqual({ kind: 'immune' });
    expect(getManeuverRule('desvio')?.effects).toContainEqual({
      kind: 'defenseDice',
      amount: 1,
    });
    expect(getManeuverRule('esconder')?.effects).toContainEqual({
      kind: 'hidden',
      difficultyBonus: 2,
    });
    expect(getManeuverRule('procurar')?.effects).toContainEqual({ kind: 'revealSecret' });

    expect(getManeuverRule('finta')?.needsEnemy).toBe(true);
    expect(getManeuverRule('intimidar')?.needsEnemy).toBe(true);
    expect(getManeuverRule('provocar')?.needsEnemy).toBe(true);
  });

  it('mantém as ações básicas e supressão como comandos executáveis', () => {
    const ids = getManeuverRuleIds();
    expect(ids).toContain('tactical-mover');
    expect(ids).toContain('tactical-ataque-basico');
    expect(ids).toContain('tactical-ataque-complexo');
    expect(ids).toContain('tactical-supressao');
    expect(ids).toContain('analisar-criatura');
  });
});
