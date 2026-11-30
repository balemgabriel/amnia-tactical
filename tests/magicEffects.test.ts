import { describe, expect, it } from 'vitest';

import { RUNAS_DATABASE, type EfeitoMagia } from '@/data/runas';
import { EXAMPLE_ENEMIES } from '@/data/enemies';
import { createEnemyState } from '@/game/combat/enemies';
import {
  applyMagicEffects,
  getMagicLevelBonus,
  getMagicRangeTiles,
} from '@/game/magicEffects';
import type { DiceRollResult, EnemyStats, PlayerStats } from '@/types/game';

const player = (): PlayerStats => ({
  name: 'Conjurador',
  keyAttribute: 'inteligencia',
  saveDc: 2,
  pv: 10,
  maxPv: 20,
  pm: 8,
  maxPm: 8,
  pa: 4,
  maxPa: 6,
  arcaneHeat: 0,
  arcaneLimit: 7,
  overloaded: false,
  magicLocked: false,
  keyAttributeValue: 3,
  arcanismo: 2,
  impetus: 2,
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
  exhausted: false,
  forcaBuffDice: 0,
});

const enemy = (): EnemyStats => ({
  ...createEnemyState(EXAMPLE_ENEMIES[0]),
  pv: 5,
  maxPv: 5,
  pa: 2,
  maxPa: 2,
  difficulty: 2,
  attackDice: 4,
  burningTurns: 0,
  numbedPA: 0,
  rd: 0,
});

const roll = (mos: number, successes = 3): DiceRollResult => ({
  rolls: [],
  diceCount: 0,
  repeatPenalty: 0,
  exhaustedPenalty: 0,
  successes,
  difficulty: successes - mos,
  mos,
  tier: mos < 0 ? 'FAIL' : 'BASIC',
});

const cast = (
  effects: EfeitoMagia[],
  overrides: {
    player?: PlayerStats;
    target?: EnemyStats | null;
    effectiveLevel?: number;
    investedPm?: number;
    roll?: DiceRollResult | null;
    affectTarget?: boolean;
  } = {},
) =>
  applyMagicEffects(effects, {
    player: overrides.player ?? player(),
    target:
      overrides.target === undefined ? enemy() : overrides.target,
    effectiveLevel: overrides.effectiveLevel ?? 3,
    investedPm: overrides.investedPm ?? 0,
    roll: overrides.roll ?? null,
    affectTarget: overrides.affectTarget,
  });

describe('dispatcher de efeitos mágicos', () => {
  it('reconhece os 14 tipos publicados no catálogo', () => {
    const tipos = new Set(
      RUNAS_DATABASE.flatMap((runa) => runa.efeitos.map((efeito) => efeito.tipo)),
    );

    expect([...tipos].sort()).toEqual(
      [
        'ALCANCE',
        'AREA',
        'BONUS_ATRIBUTO',
        'CONDICAO',
        'CRIACAO_OBJETO',
        'CURA',
        'CUSTO_SACRIFICIO',
        'DANO',
        'MODIFICADOR_RUNA',
        'PENALIDADE',
        'REDUCAO_DANO',
        'SAVE_DC',
        'TRANSMUTACAO',
        'UTILIDADE',
      ].sort(),
    );
  });

  it('resolve todos os efeitos do catálogo sem lançar', () => {
    const heroi = player();
    const alvo = enemy();
    const effects = RUNAS_DATABASE.flatMap((runa) => runa.efeitos);
    const outcome = cast(effects, {
      player: heroi,
      target: alvo,
      effectiveLevel: 7,
    });

    expect(outcome.descriptions.length).toBeGreaterThan(0);
    expect(heroi.pv).toBeGreaterThanOrEqual(1);
  });

  it('separou dano de ataque de dano no alvo', () => {
    const heroi = player();
    const outcome = cast(
      [
        { tipo: 'DANO', valor: 1, elemento: 'FISICO', escala: 'BONUS_ATAQUE_FISICO' },
        { tipo: 'DANO', valor: 3, elemento: 'FOGO', escala: 'NIVEL_RUNA' },
      ],
      { player: heroi },
    );

    expect(heroi.runeAttackDamage).toBe(1);
    expect(outcome.spellDamage).toBe(3);
  });

  it('cura com nível da runa, PM investido e MoS, sem estourar PV', () => {
    const heroi = player();
    const outcome = cast(
      [{ tipo: 'CURA', valorBase: 3, escala: 'NIVEL_RUNA_MAIS_MOS' }],
      { player: heroi, effectiveLevel: 3, investedPm: 2, roll: roll(2) },
    );

    expect(outcome.descriptions).toContain('Cura +7 PV');
    expect(heroi.pv).toBe(17);

    heroi.pv = 19;
    cast([{ tipo: 'CURA', valorBase: 3 }], {
      player: heroi,
      effectiveLevel: 3,
      investedPm: 0,
    });
    expect(heroi.pv).toBe(20);
  });

  it('concede dados, sucessos, re-rolagens e valores fixos por atributo', () => {
    const heroi = player();
    cast(
      [
        { tipo: 'BONUS_ATRIBUTO', atributo: 'FOR', valor: 2, unidade: 'DADOS' },
        { tipo: 'BONUS_ATRIBUTO', atributo: 'DEFESA', valor: 1, unidade: 'DADOS' },
        { tipo: 'BONUS_ATRIBUTO', atributo: 'MAGIA', valor: 1, unidade: 'DADOS' },
        { tipo: 'BONUS_ATRIBUTO', atributo: 'TESTE', valor: 1, unidade: 'SUCESSOS_AUTO' },
        { tipo: 'BONUS_ATRIBUTO', atributo: 'FOR', valor: 2, unidade: 'RE_ROLAGEM' },
        { tipo: 'BONUS_ATRIBUTO', atributo: 'FOR', valor: 1, unidade: 'FIXO' },
      ],
      { player: heroi },
    );

    expect(heroi.runeBonusDice).toEqual({ fisico: 2, defesa: 1, magia: 1 });
    expect(heroi.autoSuccesses).toBe(1);
    expect(heroi.freeRerolls).toBe(2);
    expect(heroi.attackBonus).toBe(1);
  });

  it('aplica penalidades no conjurador e no alvo', () => {
    const heroi = player();
    const alvo = enemy();
    const outcome = cast(
      [
        { tipo: 'PENALIDADE', alvo: 'CONJURADOR', atributo: 'PA', valor: 1, unidade: 'PA' },
        { tipo: 'PENALIDADE', alvo: 'CONJURADOR', atributo: 'FOR', valor: 1, unidade: 'DADOS' },
        { tipo: 'PENALIDADE', alvo: 'ALVO', atributo: 'MAGIA', valor: 1, unidade: 'DADOS' },
        { tipo: 'PENALIDADE', alvo: 'ALVO', atributo: 'LIMIAR_ARCANO', valor: 6, unidade: 'FIXO' },
      ],
      { player: heroi, target: alvo },
    );

    expect(heroi.pa).toBe(3);
    expect(heroi.runeBonusDice?.fisico).toBe(-1);
    expect(alvo.magicPenaltyDice).toBe(1);
    expect(outcome.enemySegments).toBe(1);
  });

  it('concede RD e aumenta o SAVE DC', () => {
    const heroi = player();
    cast(
      [
        { tipo: 'REDUCAO_DANO', valor: 2, categoria: 'ELEMENTAL_OU_FISICA' },
        { tipo: 'SAVE_DC', atributo: 'MAGIA', valor: 1 },
      ],
      { player: heroi },
    );

    expect(heroi.runeResistance).toEqual({ ELEMENTAL_OU_FISICA: 2 });
    expect(heroi.saveDc).toBe(3);
  });

  it('modela condições elementais e mentais no alvo', () => {
    const heroi = player();
    const alvo = enemy();
    cast(
      [
        { tipo: 'CONDICAO', nome: 'Queimando' },
        { tipo: 'CONDICAO', nome: 'Membros Adormecidos' },
        { tipo: 'CONDICAO', nome: 'Congelado' },
        { tipo: 'CONDICAO', nome: 'Medo' },
      ],
      { player: heroi, target: alvo, effectiveLevel: 4 },
    );

    expect(alvo.conditions).toContain('Congelado');
    expect(alvo.burningTurns).toBe(3);
    expect(alvo.numbedPA).toBe(2);
    expect(alvo.grappledBy).toBe('rune:gelo');
    expect(alvo.slowedPA).toBe(1);
    expect(alvo.charmed).toBe(true);
  });

  it('não afeta o alvo quando ele resistiu', () => {
    const heroi = player();
    const alvo = enemy();
    cast([{ tipo: 'CONDICAO', nome: 'Queimando' }], {
      player: heroi,
      target: alvo,
      affectTarget: false,
    });

    expect(alvo.burningTurns).toBe(0);
    expect(alvo.conditions).toBeUndefined();
    expect(heroi.conditions).toBeUndefined();
  });

  it('exibe área/alcance e usa ALCANCE para estender o alcance em tiles', () => {
    const runas = RUNAS_DATABASE.filter((runa) => runa.id.startsWith('projecao_focal_n'));
    const outcome = cast(runas[0].efeitos);

    expect(outcome.descriptions.some((texto) => texto.startsWith('Área de'))).toBe(true);
    expect(outcome.descriptions.some((texto) => texto.startsWith('Alcance de'))).toBe(true);
    expect(getMagicRangeTiles([runas[0]])).toBeGreaterThanOrEqual(3);
    expect(getMagicRangeTiles([runas[1]])).toBeGreaterThan(
      getMagicRangeTiles([runas[0]]),
    );
  });

  it('aplica nível extra de Modificador de Runa e descreve o ajuste', () => {
    const runa = RUNAS_DATABASE.find((entry) => entry.id === 'reforco_sacrificio_n4')!;
    const outcome = cast(runa.efeitos);

    expect(getMagicLevelBonus([runa])).toBe(1);
    expect(outcome.descriptions.some((texto) => texto.includes('Nível +1'))).toBe(true);
  });

  it('cria arma, transmuta propriedade e cobra sacrifício', () => {
    const heroi = player();
    const outcome = cast(
      [
        { tipo: 'CRIACAO_OBJETO', porte: 'ESPADA_DE_GELO', penalidadeDados: 1 },
        { tipo: 'TRANSMUTACAO', propriedade: 'ROCHA_EM_MAGMA' },
        { tipo: 'CUSTO_SACRIFICIO', pv: 2, impeto: 1, item: 'Moedas de ouro' },
        {
          tipo: 'UTILIDADE',
          categoria: 'IGNICAO',
          detalhe: 'Acende tochas',
        },
      ],
      { player: heroi, effectiveLevel: 4 },
    );

    expect(heroi.conjuredWeaponDamage).toBe(2);
    expect(heroi.runeBonusDice?.fisico).toBe(-1);
    expect(heroi.pv).toBe(8);
    expect(heroi.impetus).toBe(1);
    expect(outcome.descriptions.some((texto) => texto.includes('rocha_em_magma'))).toBe(
      true,
    );
    expect(outcome.descriptions.some((texto) => texto.includes('Acende tochas'))).toBe(
      true,
    );
  });
});
