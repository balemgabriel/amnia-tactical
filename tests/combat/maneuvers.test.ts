import { describe, expect, it } from 'vitest';

import { ACOES_MANOBRAS, ACOES_MANOBRAS_COMBATE } from '@/data/actionsManobras';
import { EXAMPLE_ENEMIES } from '@/data/enemies';
import { createEnemyState } from '@/game/combat/enemies';
import {
  getManeuverPaCost,
  getManeuverRule,
  getManeuverRuleIds,
  maneuverSaveApplies,
} from '@/game/combat/maneuvers';
import {
  applyManeuverStatus,
  applyManeuverStatuses,
  clearTurnStatuses,
  getManeuverUsesThisTurn,
  recordManeuverUse,
} from '@/game/combat/statusEffects';
import { getRestRuleIds } from '@/game/rest';
import type { DiceRollResult, EnemyStats, PlayerStats } from '@/types/game';

const player = (): PlayerStats => ({
  name: 'Teste',
  keyAttribute: null,
  saveDc: 2,
  pv: 10,
  maxPv: 20,
  pm: 5,
  maxPm: 5,
  pa: 6,
  maxPa: 6,
  arcaneHeat: 0,
  arcaneLimit: 7,
  overloaded: false,
  magicLocked: false,
  keyAttributeValue: 0,
  arcanismo: 0,
  impetus: 2,
  maxImpetus: 5,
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
  pd: 6,
  maxPd: 6,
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

const roll = (mos: number, successes = 2): DiceRollResult => ({
  rolls: [],
  diceCount: 0,
  repeatPenalty: 0,
  exhaustedPenalty: 0,
  successes,
  difficulty: successes - mos,
  mos,
  tier: mos < 0 ? 'FAIL' : 'BASIC',
});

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
    expect(getManeuverRule('recuar')?.effects).toContainEqual({
      kind: 'opportunityDefense',
      amount: 1,
    });
    expect(getManeuverRule('desvio')?.effects).toContainEqual({
      kind: 'dodge',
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

  it('usa perícia + atributo nos testes sociais', () => {
    const finta = getManeuverRule('finta');
    expect(finta?.test).toMatchObject({
      dice: 'skill',
      skillId: 'subterfugio',
      attribute: 'carisma',
    });
    expect(getManeuverRule('intimidar')?.test).toMatchObject({
      dice: 'skill',
      skillId: 'intimidacao',
      attribute: 'forca',
    });
    expect(getManeuverRule('provocar')?.test).toMatchObject({
      dice: 'skill',
      skillId: 'intimidacao',
      attribute: 'carisma',
    });
  });

  it('oferece versões máximas por +1 PA para recuar, desvio e provocar', () => {
    for (const id of ['recuar', 'desvio', 'provocar']) {
      const rule = getManeuverRule(id)!;
      expect(rule.maxVersionId).toBe(`${id}-maximo`);
      const maxRule = getManeuverRule(rule.maxVersionId!)!;
      expect(maxRule.paCost).toBe(rule.paCost + 1);
    }

    expect(getManeuverRule('recuar-maximo')?.effects).toContainEqual({
      kind: 'opportunityImmunity',
    });
    expect(getManeuverRule('desvio-maximo')?.effects).toContainEqual({
      kind: 'dodgeAll',
      amount: 1,
    });
    expect(getManeuverRule('provocar-maximo')?.effects).toContainEqual({
      kind: 'provoke',
      turns: 2,
    });
  });

  it('mantém as ações básicas e supressão como comandos executáveis', () => {
    const ids = getManeuverRuleIds();
    expect(ids).toContain('tactical-mover');
    expect(ids).toContain('tactical-ataque-basico');
    expect(ids).toContain('tactical-supressao');
    expect(ids).toContain('analisar-criatura');
  });
});

describe('manobras de save', () => {
  const SAVE_IDS = ['expor', 'atingir-tendoes', 'impedir', 'derrubar'];

  it('marca as quatro manobras de save com alvo obrigatório', () => {
    for (const id of SAVE_IDS) {
      const rule = getManeuverRule(id);
      expect(rule?.save).toBe(true);
      expect(rule?.needsEnemy).toBe(true);
      expect(rule?.test).toBeUndefined();
    }
  });

  it('não marca as demais manobras como save', () => {
    for (const id of ['finta', 'desarmar', 'agarrar', 'ataque-pesado']) {
      expect(getManeuverRule(id)?.save).not.toBe(true);
    }
  });

  it('só aplica o efeito quando o alvo falha no SAVE (MoS negativo)', () => {
    const rule = getManeuverRule('expor')!;
    expect(maneuverSaveApplies(rule, null)).toBe(false);
    expect(maneuverSaveApplies(rule, roll(0))).toBe(false);
    expect(maneuverSaveApplies(rule, roll(-1))).toBe(true);
  });

  it('manobras sem save seguem o fluxo normal independentemente do save', () => {
    const rule = getManeuverRule('finta')!;
    expect(maneuverSaveApplies(rule, roll(-3))).toBe(true);
    expect(rule.save).not.toBe(true);
  });
});

describe('cobertura das manobras do catálogo', () => {
  it('marca todas as entradas publicadas como implementadas', () => {
    expect(ACOES_MANOBRAS.length).toBe(57);
    for (const entry of ACOES_MANOBRAS) {
      expect(entry.implementada).toBe(true);
    }
  });

  it('dá regra executável a toda manobra de combate fora das reações', () => {
    // Reação é resolvida pelo prompt; Movimento (Codex) usa o comando MOVE.
    const foraDasRegras = new Set(['tactical-reacao', 'movimento-codex']);
    const pendentes = ACOES_MANOBRAS_COMBATE.filter(
      (entry) =>
        entry.categoria !== 'Reações' &&
        !foraDasRegras.has(entry.id) &&
        !getManeuverRule(entry.id),
    );

    expect(pendentes.map((entry) => entry.id)).toEqual([]);

    const ids = getManeuverRuleIds();
    expect(new Set(ids).size).toBe(ids.length);
    expect(getManeuverPaCost('inexistente')).toBeNull();
  });

  it('mantém as 7 reações resolvidas pelo prompt de reação', () => {
    const reacoes = ACOES_MANOBRAS_COMBATE.filter(
      (entry) => entry.categoria === 'Reações',
    );
    expect(reacoes.map((entry) => entry.id)).toEqual([
      'aparar',
      'ataque-oportunidade',
      'contra-ataque',
      'pivo',
      'duelo-magia',
      'proteger',
      'levantar-escudo',
    ]);
  });

  it('oferece uma regra de Descanso para cada entrada em PD', () => {
    const descanso = ACOES_MANOBRAS.filter(
      (entry) => entry.categoria === 'Descanso',
    );
    expect(descanso.length).toBe(12);
    expect(getRestRuleIds()).toEqual(descanso.map((entry) => entry.id));
  });
});

describe('efeitos de estado das manobras', () => {
  it('aplica exposto, lento, prostrado e desequilibrado no alvo', () => {
    const alvo = enemy();
    const heroi = player();
    const context = { player: heroi, target: alvo };

    expect(applyManeuverStatus({ kind: 'expose', amount: 1 }, context)).toContain(
      '+1d6',
    );
    expect(applyManeuverStatus({ kind: 'slowPA', amount: 1 }, context)).toContain(
      '+1 PA',
    );
    expect(applyManeuverStatus({ kind: 'prone' }, context)).toContain('prostrado');
    expect(applyManeuverStatus({ kind: 'stagger' }, context)).toContain(
      'desequilibrado',
    );

    expect(alvo.exposedDice).toBe(1);
    expect(alvo.slowedPA).toBe(1);
    expect(alvo.prone).toBe(true);
    expect(alvo.staggered).toBe(true);
    expect(alvo.maneuverAttackPenalty).toBe(2);
  });

  it('aplica agarrão, restrição, encanto e desarme', () => {
    const alvo = enemy();
    const context = { player: player(), target: alvo };

    applyManeuverStatus({ kind: 'grapple' }, context);
    expect(alvo.grappledBy).toBe('player');

    expect(applyManeuverStatus({ kind: 'escape' }, context)).toContain('solto');
    expect(alvo.grappledBy).toBeNull();

    applyManeuverStatus({ kind: 'restrain' }, context);
    expect(alvo.restrained).toBe(true);
    // -1d6 de ataque e exposto +1d6 são derivados de `restrained`, sem duplicar.
    expect(alvo.exposedDice ?? 0).toBe(0);
    expect(alvo.maneuverAttackPenalty ?? 0).toBe(0);

    applyManeuverStatus({ kind: 'charm' }, context);
    applyManeuverStatus({ kind: 'disarm' }, context);
    expect(alvo.charmed).toBe(true);
    expect(alvo.disarmed).toBe(true);

    applyManeuverStatus({ kind: 'trample' }, context);
    expect(alvo.prone).toBe(true);
    expect(alvo.grappledBy).toBe('player');
  });

  it('acumula bônus de ataque e limita Mirar a 2 dados', () => {    const heroi = player();
    const context = { player: heroi, target: null };

    applyManeuverStatus({ kind: 'heavyDamage', amount: 1 }, context);
    applyManeuverStatus({ kind: 'reach', tiles: 1, damagePenalty: 1 }, context);
    applyManeuverStatus({ kind: 'charge' }, context);
    applyManeuverStatus({ kind: 'sweep' }, context);
    applyManeuverStatuses(
      [{ kind: 'aim', amount: 1 }, { kind: 'aim', amount: 1 }, { kind: 'aim', amount: 1 }],
      context,
    );

    expect(heroi.heavyAttackDamage).toBe(1);
    expect(heroi.reachBonus).toBe(1);
    expect(heroi.nextAttackDamagePenalty).toBe(1);
    expect(heroi.chargeAttackDice).toBe(1);
    expect(heroi.chargeDefensePenalty).toBe(1);
    expect(heroi.sweepActive).toBe(true);
    expect(heroi.aimDice).toBe(2);
  });

  it('consome as duas ações menores gratuitas antes de cobrar 1 PA', () => {
    const heroi = player();
    heroi.minorActionsLeft = 2;
    const context = { player: heroi, target: null };

    expect(applyManeuverStatus({ kind: 'minorAction' }, context)).toContain('restam 1');
    expect(applyManeuverStatus({ kind: 'minorAction' }, context)).toContain('restam 0');
    expect(heroi.pa).toBe(6);
    expect(applyManeuverStatus({ kind: 'minorAction' }, context)).toContain('-1 PA');
    expect(heroi.pa).toBe(5);
  });

  it('aplica efeitos condicionais somente com MoS suficiente', () => {
    const heroi = player();
    const fraco = enemy();
    const forte = enemy();
    const efeitos = [
      {
        kind: 'ifMos' as const,
        minMos: 4,
        effects: [{ kind: 'charm' as const }],
      },
    ];

    expect(applyManeuverStatuses(efeitos, { player: heroi, target: fraco, roll: roll(3) })).toEqual(
      [],
    );
    expect(fraco.charmed).not.toBe(true);
    expect(
      applyManeuverStatuses(efeitos, { player: heroi, target: forte, roll: roll(4) }),
    ).toEqual([expect.stringContaining('encantado')]);
    expect(forte.charmed).toBe(true);
  });

  it('cura com Medicina e limpa ferimentos sem tocar em PV máximo', () => {
    const heroi = player();
    heroi.pv = 8;
    heroi.conditions = ['Sangramento', 'Medo'];
    heroi.exhausted = true;

    expect(
      applyManeuverStatus({ kind: 'medicine' }, { player: heroi, target: null }),
    ).toContain('+4 PV');
    expect(heroi.pv).toBe(12);
    expect(heroi.conditions).toEqual(['Medo']);
    expect(heroi.exhausted).toBe(false);
  });

  it('aplica defesas de Recuar/Desvio e condições sociais no alvo', () => {
    const heroi = player();
    const alvo = enemy();

    expect(
      applyManeuverStatus(
        { kind: 'opportunityDefense', amount: 1 },
        { player: heroi, target: null },
      ),
    ).toContain('oportunidade');
    expect(heroi.opportunityDefenseDice).toBe(1);

    applyManeuverStatus({ kind: 'opportunityImmunity' }, { player: heroi, target: null });
    expect(heroi.opportunityImmune).toBe(true);

    expect(
      applyManeuverStatus({ kind: 'dodge', amount: 1 }, { player: heroi, target: null }),
    ).toContain('próximo ataque');
    expect(heroi.dodgeNextAttackPenalty).toBe(1);

    applyManeuverStatus({ kind: 'dodgeAll', amount: 1 }, { player: heroi, target: null });
    expect(heroi.dodgeAllAttacksPenalty).toBe(1);

    expect(
      applyManeuverStatus({ kind: 'intimidate' }, { player: heroi, target: alvo }),
    ).toContain('intimidado');
    expect(alvo.intimidated).toBe(true);

    expect(
      applyManeuverStatus({ kind: 'provoke', turns: 2 }, { player: heroi, target: alvo }),
    ).toContain('2 turno');
    expect(alvo.provokedByPlayer).toBe(true);
    expect(alvo.provokeTurns).toBe(2);
  });

  it('limita Estender a 1 uso e Mirar a 2 usos por turno', () => {
    expect(getManeuverRule('estender')?.maxUsesPerTurn).toBe(1);
    expect(getManeuverRule('mirar')?.maxUsesPerTurn).toBe(2);
    expect(getManeuverRule('ataque-pesado')?.maxUsesPerTurn).toBeUndefined();
    expect(getManeuverRule('varrer')?.maxUsesPerTurn).toBeUndefined();

    const heroi = player();
    recordManeuverUse(heroi, 'estender');
    recordManeuverUse(heroi, 'mirar');
    recordManeuverUse(heroi, 'mirar');
    expect(getManeuverUsesThisTurn(heroi, 'estender')).toBe(1);
    expect(getManeuverUsesThisTurn(heroi, 'mirar')).toBe(2);
    expect(getManeuverUsesThisTurn(heroi, 'ataque-pesado')).toBe(0);

    clearTurnStatuses(heroi, []);
    expect(getManeuverUsesThisTurn(heroi, 'estender')).toBe(0);
    expect(getManeuverUsesThisTurn(heroi, 'mirar')).toBe(0);
  });

  it('limpa apenas os efeitos de turno', () => {
    const heroi = player();
    heroi.aimDice = 2;
    heroi.preparedManeuverId = 'tactical-ataque-basico';
    heroi.pd = 4;
    heroi.restBonuses = { weaponDamageBonus: 1 };
    const alvo = enemy();
    alvo.prone = true;
    alvo.exposedDice = 2;
    alvo.maneuverAttackPenalty = 1;

    clearTurnStatuses(heroi, [{ stats: alvo }]);

    expect(heroi.aimDice).toBe(0);
    expect(heroi.preparedManeuverId).toBeNull();
    expect(heroi.minorActionsLeft).toBe(2);
    expect(heroi.pd).toBe(4);
    expect(heroi.restBonuses).toEqual({ weaponDamageBonus: 1 });
    expect(alvo.prone).toBe(false);
    expect(alvo.exposedDice).toBe(0);
    expect(alvo.maneuverAttackPenalty).toBe(0);
  });

  it('mantém o agarrão do jogador entre turnos, mas expira congelamento', () => {
    const heroi = player();
    const agarrado = enemy();
    agarrado.grappledBy = 'player';
    agarrado.restrained = true;
    const congelado = enemy();
    congelado.grappledBy = 'rune:gelo';

    clearTurnStatuses(heroi, [
      { stats: agarrado },
      { stats: congelado },
    ]);

    expect(agarrado.grappledBy).toBe('player');
    expect(agarrado.restrained).toBe(true);
    expect(congelado.grappledBy).toBeNull();
  });

  it('exige alvo já agarrado nas manobras de agarrão', () => {
    for (const id of ['restringir', 'colidir', 'arremessar', 'escudo-humano']) {
      expect(getManeuverRule(id)?.requiresGrappled).toBe(true);
    }
    expect(getManeuverRule('agarrar')?.requiresGrappled).toBeUndefined();
    expect(getManeuverRule('escapar')?.requiresGrappled).toBeUndefined();
  });

  it('remove defesas no início do turno e reduz a duração de Provocar', () => {    const heroi = player();
    heroi.opportunityDefenseDice = 1;
    heroi.opportunityImmune = true;
    heroi.dodgeNextAttackPenalty = 1;
    heroi.dodgeAllAttacksPenalty = 1;
    const alvo = enemy();
    alvo.intimidated = true;
    alvo.provokedByPlayer = true;
    alvo.provokeTurns = 2;

    clearTurnStatuses(heroi, [{ stats: alvo }]);

    expect(heroi.opportunityDefenseDice).toBe(0);
    expect(heroi.opportunityImmune).toBe(false);
    expect(heroi.dodgeNextAttackPenalty).toBe(0);
    expect(heroi.dodgeAllAttacksPenalty).toBe(0);
    expect(alvo.intimidated).toBe(false);
    expect(alvo.provokeTurns).toBe(1);
    expect(alvo.provokedByPlayer).toBe(true);

    clearTurnStatuses(heroi, [{ stats: alvo }]);
    expect(alvo.provokeTurns).toBe(0);
    expect(alvo.provokedByPlayer).toBe(false);
  });
});
