import { ACOES_MANOBRAS } from '@/data/actionsManobras';
import { rollDicePool } from '@/game/dice';
import type { PlayerStats, RestBonuses } from '@/types/game';

/**
 * Regras de Descanso do Codex. Acontecem fora do combate e são pagas em PD,
 * nunca em PA; os bônus persistem até o próximo descanso.
 */
export interface RestRule {
  id: string;
  pdCost: number;
  apply: (stats: PlayerStats, bonuses: RestBonuses) => string;
}

const pdCostFromCatalog = (id: string, fallback: number): number => {
  const entry = ACOES_MANOBRAS.find((candidate) => candidate.id === id);
  const match = entry ? /(\d+)\s*PD/.exec(entry.custo) : null;
  return match ? Number(match[1]) : fallback;
};

const heal = (stats: PlayerStats, amount: number): number => {
  const restored = Math.min(amount, Math.max(0, stats.maxPv - stats.pv));
  stats.pv += restored;
  return restored;
};

export const REST_RULES: RestRule[] = [
  {
    id: 'descanso-estudar',
    pdCost: pdCostFromCatalog('descanso-estudar', 1),
    apply: (_stats, bonuses) => {
      bonuses.skillBonus = (bonuses.skillBonus ?? 0) + 1;
      return '+1 em uma perícia até o próximo descanso';
    },
  },
  {
    id: 'descanso-aquecimento',
    pdCost: pdCostFromCatalog('descanso-aquecimento', 1),
    apply: (_stats, bonuses) => {
      bonuses.physicalBonus = (bonuses.physicalBonus ?? 0) + 1;
      return '+1 em testes físicos';
    },
  },
  {
    id: 'descanso-descansar',
    pdCost: pdCostFromCatalog('descanso-descansar', 1),
    apply: (stats) => `recuperou ${heal(stats, 6)} PV`,
  },
  {
    id: 'descanso-meditacao',
    pdCost: pdCostFromCatalog('descanso-meditacao', 1),
    apply: (_stats, bonuses) => {
      bonuses.mentalDefenseBonus = (bonuses.mentalDefenseBonus ?? 0) + 5;
      return '+5 na defesa mental até o próximo descanso';
    },
  },
  {
    id: 'descanso-ritual',
    pdCost: pdCostFromCatalog('descanso-ritual', 1),
    apply: (_stats, bonuses) => {
      bonuses.occultAdvantage = true;
      return 'vantagem em ocultismo/religião';
    },
  },
  {
    id: 'descanso-curar',
    pdCost: pdCostFromCatalog('descanso-curar', 2),
    apply: (stats) => {
      const roll = rollDicePool({
        baseDice: stats.attribute,
        difficulty: 2,
      });
      const amount = 4 + 2 * Math.max(0, roll.mos);
      return `Medicina (${roll.successes} sucesso(s), DC 2): recuperou ${heal(stats, amount)} PV`;
    },
  },
  {
    id: 'descanso-afiar',
    pdCost: pdCostFromCatalog('descanso-afiar', 2),
    apply: (_stats, bonuses) => {
      bonuses.weaponDamageBonus = (bonuses.weaponDamageBonus ?? 0) + 1;
      return '+1 de dano base da arma corpo a corpo';
    },
  },
  {
    id: 'descanso-limpar',
    pdCost: pdCostFromCatalog('descanso-limpar', 2),
    apply: (_stats, bonuses) => {
      bonuses.weaponRollBonus = (bonuses.weaponRollBonus ?? 0) + 2;
      return '+2 na rolagem da arma';
    },
  },
  {
    id: 'descanso-refeicao',
    pdCost: pdCostFromCatalog('descanso-refeicao', 2),
    apply: (stats, bonuses) => {
      bonuses.stressReduced = true;
      bonuses.physicalBonus = (bonuses.physicalBonus ?? 0) + 1;
      stats.exhausted = false;
      return 'estresse reduzido e vantagem física por uma cena';
    },
  },
  {
    id: 'descanso-bebida',
    pdCost: pdCostFromCatalog('descanso-bebida', 2),
    apply: (stats, bonuses) => {
      bonuses.impetusHalfRecovered = true;
      const before = stats.impetus;
      stats.impetus = Math.min(stats.maxImpetus, stats.impetus + Math.ceil(stats.maxImpetus / 2));
      return `recuperou ${stats.impetus - before} Ímpeto`;
    },
  },
  {
    id: 'descanso-pesquisa',
    pdCost: pdCostFromCatalog('descanso-pesquisa', 2),
    apply: (_stats, bonuses) => {
      bonuses.knowledgeDice = (bonuses.knowledgeDice ?? 0) + 2;
      return '+2 dados em testes de conhecimento';
    },
  },
  {
    id: 'descanso-meditacao-limpa',
    pdCost: pdCostFromCatalog('descanso-meditacao-limpa', 2),
    apply: (stats, bonuses) => {
      const conditions = stats.conditions ?? [];
      const index = conditions.findIndex(
        (condition) =>
          /mácula|macula|medo|terror|delírio|confus/i.test(condition),
      );
      if (index < 0) return 'nenhuma condição mental ou Mácula para remover';
      const [removed] = conditions.splice(index, 1);
      bonuses.cleanedConditions = [...(bonuses.cleanedConditions ?? []), removed];
      stats.conditions = conditions;
      return `removeu ${removed}`;
    },
  },
];

export function getRestRule(id: string): RestRule | null {
  return REST_RULES.find((rule) => rule.id === id) ?? null;
}

export function getRestRuleIds(): string[] {
  return REST_RULES.map((rule) => rule.id);
}

/** Aplica a ação de Descanso; devolve null quando PD ou regra não exists. */
export function applyRestAction(
  stats: PlayerStats,
  id: string,
): { pdCost: number; description: string } | null {
  const rule = getRestRule(id);
  if (!rule || (stats.pd ?? 0) < rule.pdCost) return null;
  stats.pd = (stats.pd ?? 0) - rule.pdCost;
  const bonuses = (stats.restBonuses ??= {});
  return { pdCost: rule.pdCost, description: rule.apply(stats, bonuses) };
}
