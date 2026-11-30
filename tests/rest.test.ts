import { describe, expect, it } from 'vitest';

import { ACOES_MANOBRAS } from '@/data/actionsManobras';
import { applyRestAction, getRestRule, getRestRuleIds } from '@/game/rest';
import type { PlayerStats } from '@/types/game';

const player = (): PlayerStats => ({
  name: 'Descanso',
  keyAttribute: null,
  saveDc: 2,
  pv: 10,
  maxPv: 20,
  pm: 5,
  maxPm: 5,
  pa: 4,
  maxPa: 6,
  arcaneHeat: 0,
  arcaneLimit: 7,
  overloaded: false,
  magicLocked: false,
  keyAttributeValue: 0,
  arcanismo: 0,
  impetus: 1,
  maxImpetus: 6,
  attribute: 3,
  destreza: 2,
  attackBonus: 0,
  magicBonus: 0,
  combatSkillId: 'briga',
  combatSkillNome: 'Briga',
  combatAttributeDice: 3,
  combatSkillDice: 2,
  combatSpecializationDice: 0,
  defenseDice: 2,
  exhausted: true,
  forcaBuffDice: 0,
  pd: 6,
  maxPd: 6,
  conditions: ['Medo', 'Mácula: Eco Fractal'],
});

describe('Descanso em PD', () => {
  it('cobre as 12 ações publicadas com custo lido do catálogo', () => {
    const catalogo = ACOES_MANOBRAS.filter(
      (entry) => entry.categoria === 'Descanso',
    );

    expect(getRestRuleIds()).toEqual(catalogo.map((entry) => entry.id));
    for (const entry of catalogo) {
      const custo = Number(/^(\d+)\s*PD/.exec(entry.custo)?.[1]);
      expect(getRestRule(entry.id)?.pdCost).toBe(custo);
    }
  });

  it('cobra PD, nunca PA, e acumula bônus de arma', () => {
    const heroi = player();
    const afiar = applyRestAction(heroi, 'descanso-afiar');
    const limpar = applyRestAction(heroi, 'descanso-limpar');

    expect(afiar?.pdCost).toBe(2);
    expect(limpar?.pdCost).toBe(2);
    expect(heroi.pd).toBe(2);
    expect(heroi.pa).toBe(4);
    expect(heroi.restBonuses?.weaponDamageBonus).toBe(1);
    expect(heroi.restBonuses?.weaponRollBonus).toBe(2);
  });

  it('recusa ação sem PD suficiente sem alterar o estado', () => {
    const heroi = player();
    heroi.pd = 1;

    expect(applyRestAction(heroi, 'descanso-afiar')).toBeNull();
    expect(applyRestAction(heroi, 'inexistente')).toBeNull();
    expect(heroi.pd).toBe(1);
    expect(heroi.restBonuses).toBeUndefined();
  });

  it('recupera PV sem ultrapassar o máximo', () => {
    const heroi = player();
    heroi.pv = 18;

    const resultado = applyRestAction(heroi, 'descanso-descansar');

    expect(resultado?.description).toContain('recuperou 2 PV');
    expect(heroi.pv).toBe(20);
    expect(heroi.pd).toBe(5);
  });

  it('recupera metade do Ímpeto e reduz estresse', () => {
    const heroi = player();

    expect(applyRestAction(heroi, 'descanso-bebida')?.description).toContain(
      'recuperou 3 Ímpeto',
    );
    expect(heroi.impetus).toBe(4);
    expect(heroi.restBonuses?.impetusHalfRecovered).toBe(true);

    applyRestAction(heroi, 'descanso-refeicao');
    expect(heroi.exhausted).toBe(false);
    expect(heroi.restBonuses?.stressReduced).toBe(true);
  });

  it('remove uma condição mental/Mácula e registra a limpeza', () => {
    const heroi = player();

    expect(applyRestAction(heroi, 'descanso-meditacao-limpa')?.description).toContain(
      'removeu Medo',
    );
    expect(heroi.conditions).toEqual(['Mácula: Eco Fractal']);
    expect(heroi.restBonuses?.cleanedConditions).toEqual(['Medo']);
  });

  it('concede defesa mental e vantagem oculta persistentes', () => {
    const heroi = player();

    applyRestAction(heroi, 'descanso-meditacao');
    applyRestAction(heroi, 'descanso-ritual');
    applyRestAction(heroi, 'descanso-pesquisa');

    expect(heroi.pd).toBe(2);
    expect(heroi.restBonuses?.mentalDefenseBonus).toBe(5);
    expect(heroi.restBonuses?.occultAdvantage).toBe(true);
    expect(heroi.restBonuses?.knowledgeDice).toBe(2);
  });

  it('cura ferimentos com teste de Medicina', () => {
    const heroi = player();

    const resultado = applyRestAction(heroi, 'descanso-curar');

    expect(resultado?.description).toMatch(/Medicina \(\d+ sucesso\(s\), DC 2\): recuperou \d+ PV/);
    expect(heroi.pv).toBeGreaterThanOrEqual(14);
    expect(heroi.pd).toBe(4);
  });
});
