import type { EfeitoMagia, Runa } from '@/data/runas';
import type { DiceRollResult, EnemyStats, PlayerStats } from '@/types/game';

/**
 * Dispatcher dos efeitos publicados no catálogo de runas.
 *
 * A cena continua responsável por Phaser/grid (movimento, partículas, relógio),
 * mas nenhum efeito é mais reconhecido pelo nome da runa: todos passam por
 * `efeito.tipo`. A função é pura o suficiente para ser testada sem Phaser —
 * apenas muta os stats recebidos e devolve números para o pipeline de ataque.
 */
export interface MagicEffectContext {
  player: PlayerStats;
  target: EnemyStats | null;
  effectiveLevel: number;
  investedPm: number;
  roll?: DiceRollResult | null;
  /** Quando o alvo resistiu, efeitos próprios ainda valem, mas os dele não. */
  affectTarget?: boolean;
}

export interface MagicEffectOutcome {
  descriptions: string[];
  /** Dano extra da magia contra o alvo. */
  spellDamage: number;
  /** Transbordo de Limiar Arcano no alvo (em segmentos do relógio). */
  enemySegments: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const addBonusDie = (stats: PlayerStats, key: string, amount: number) => {
  const bonuses = (stats.runeBonusDice ??= {});
  bonuses[key] = (bonuses[key] ?? 0) + amount;
};

/** Agrupa os nomes de atributo das runas nos pools que o Tactical resolve. */
const attributeGroup = (atributo: string): string => {
  const value = atributo.toUpperCase();
  if (/FOR|ATAQUE|TESTE_FISICO|DESTREZA|DEX/.test(value)) return 'fisico';
  if (/DEFESA|RESISTENCIA|VON/.test(value)) return 'defesa';
  if (/MAGIA|INT|CAR|OCULT|RELIGIAO/.test(value)) return 'magia';
  return 'pericia';
};

/** Níveis extras concedidos por Modificador de Runa (Sacrifício/Potência). */
export function getMagicLevelBonus(runes: Runa[]): number {
  return runes.reduce(
    (sum, runa) =>
      sum +
      runa.efeitos.reduce(
        (partial, effect) =>
          effect.tipo === 'MODIFICADOR_RUNA'
            ? partial + (effect.deltaNivel ?? 0)
            : partial,
        0,
      ),
    0,
  );
}

/** Alcance em tiles: cada 2 metros do catálogo viram 1 tile; piso de 3. */
export function getMagicRangeTiles(runes: Runa[]): number {
  const metros = runes.reduce(
    (max, runa) =>
      runa.efeitos.reduce(
        (inner, effect) =>
          effect.tipo === 'ALCANCE' ? Math.max(inner, effect.distancia) : inner,
        max,
      ),
    0,
  );
  return clamp(Math.ceil(metros / 2), 3, 12);
}

const applyCondition = (
  nome: string,
  { player, effectiveLevel }: MagicEffectContext,
  target: EnemyStats | null,
): string => {
  if (!target) {
    player.conditions = [...(player.conditions ?? []), nome];
    return `condição no conjurador: ${nome}`;
  }

  target.conditions = [...(target.conditions ?? []), nome];
  if (/queimand|queimadura/i.test(nome)) {
    target.burningTurns = Math.max(
      target.burningTurns,
      1 + Math.floor(effectiveLevel / 2),
    );
  }
  if (/membros adormecidos|congelado|zero absoluto/i.test(nome)) {
    target.numbedPA = Math.max(target.numbedPA, effectiveLevel >= 4 ? 2 : 1);
    if (/congelado|zero absoluto/i.test(nome)) {
      target.grappledBy = 'rune:gelo';
      target.slowedPA = (target.slowedPA ?? 0) + 1;
    }
  }
  if (/medo|terror|delírio|confus|comando mental/i.test(nome)) {
    target.charmed = true;
    target.maneuverAttackPenalty = (target.maneuverAttackPenalty ?? 0) + 1;
  }
  if (/escorregadio/i.test(nome)) {
    target.slowedPA = (target.slowedPA ?? 0) + 1;
  }
  return `${target.name}: ${nome}`;
};

const applyMagicEffect = (
  effect: EfeitoMagia,
  context: MagicEffectContext,
  outcome: MagicEffectOutcome,
): string | null => {
  const { player, effectiveLevel, investedPm, roll } = context;
  const target = context.affectTarget === false ? null : context.target;

  switch (effect.tipo) {
    case 'DANO': {
      // Força/Potência são buffs de ataque, não um ataque contra o alvo.
      if (
        effect.escala === 'BONUS_ATAQUE_FISICO' ||
        effect.escala === 'BONUS_DANO'
      ) {
        player.runeAttackDamage = (player.runeAttackDamage ?? 0) + effect.valor;
        return `+${effect.valor} de dano físico (${effect.elemento ?? 'arcano'})`;
      }
      const extra =
        effect.valor +
        (effect.escala === 'NIVEL_RUNA_MAIS_MOS'
          ? Math.max(0, roll?.mos ?? 0)
          : 0);
      outcome.spellDamage += extra;
      return `+${extra} de dano ${effect.elemento?.toLocaleLowerCase('pt-BR') ?? 'arcano'}`;
    }

    case 'CURA': {
      const base =
        effect.escala === 'NIVEL_RUNA_MAIS_MOS'
          ? effectiveLevel + Math.max(0, roll?.mos ?? 0)
          : effect.valorBase;
      const healed = clamp(
        base + investedPm,
        0,
        Math.max(0, player.maxPv - player.pv),
      );
      player.pv += healed;
      return `Cura +${healed} PV`;
    }

    case 'BONUS_ATRIBUTO': {
      const group = attributeGroup(effect.atributo);
      switch (effect.unidade) {
        case 'DADOS':
          addBonusDie(player, group, effect.valor);
          return `+${effect.valor}d6 em ${effect.atributo}`;
        case 'SUCESSOS_AUTO':
          player.autoSuccesses = (player.autoSuccesses ?? 0) + effect.valor;
          return `+${effect.valor} sucesso(s) automático(s)`;
        case 'RE_ROLAGEM':
          player.freeRerolls = (player.freeRerolls ?? 0) + effect.valor;
          return `+${effect.valor} re-rolagem(ns) grátis`;
        case 'FIXO':
          if (group === 'fisico') player.attackBonus += effect.valor;
          else if (group === 'magia') player.magicBonus += effect.valor;
          else player.attribute += effect.valor;
          return `+${effect.valor} em ${effect.atributo}`;
      }
      return null;
    }

    case 'PENALIDADE': {
      if (effect.alvo === 'CONJURADOR') {
        switch (effect.unidade) {
          case 'PA':
            player.pa = Math.max(0, player.pa - effect.valor);
            return `-${effect.valor} PA`;
          case 'DADOS':
            addBonusDie(player, attributeGroup(effect.atributo), -effect.valor);
            return `-${effect.valor}d6 em ${effect.atributo}`;
          case 'FIXO':
            if (effect.atributo === 'LIMIAR_ARCANO') {
              player.arcaneHeat += effect.valor;
              return `Limiar Arcano +${effect.valor}`;
            }
            player.attribute = Math.max(0, player.attribute - effect.valor);
            return `-${effect.valor} em ${effect.atributo}`;
          case 'ESPACOS':
            player.reachBonus = Math.max(
              0,
              (player.reachBonus ?? 0) - effect.valor,
            );
            return `-${effect.valor} espaço(s) de alcance`;
        }
      }

      if (!target) return null;
      if (effect.atributo === 'LIMIAR_ARCANO') {
        outcome.enemySegments += 1;
        return `${target.name}: Limiar transbordado (+${effect.valor})`;
      }
      if (effect.atributo === 'MAGIA') {
        target.magicPenaltyDice = (target.magicPenaltyDice ?? 0) + effect.valor;
        return `${target.name}: -${effect.valor}d6 em magias`;
      }
      if (effect.unidade === 'DADOS') {
        target.maneuverAttackPenalty =
          (target.maneuverAttackPenalty ?? 0) + effect.valor;
        return `${target.name}: -${effect.valor}d6 em ataques`;
      }
      if (effect.unidade === 'PA' || effect.unidade === 'ESPACOS') {
        target.slowedPA = (target.slowedPA ?? 0) + effect.valor;
        return `${target.name}: -${effect.valor} PA/ESPAÇOS para mover`;
      }
      target.attackDice = Math.max(1, target.attackDice - effect.valor);
      return `${target.name}: -${effect.valor} dado(s) de ataque`;
    }

    case 'REDUCAO_DANO': {
      const resistances = (player.runeResistance ??= {});
      const key = effect.categoria || 'GERAL';
      resistances[key] = (resistances[key] ?? 0) + effect.valor;
      return `RD ${effect.valor} (${effect.categoria})`;
    }

    case 'SAVE_DC':
      player.saveDc += effect.valor;
      return `SAVE DC +${effect.valor} (${effect.atributo})`;

    case 'CONDICAO':
      // Um debuff resistido não "volta" para o conjurador.
      if (context.affectTarget === false && context.target) return null;
      return applyCondition(effect.nome, context, target);

    case 'AREA':
      return `Área de ${effect.raio} ${effect.unidade.toLocaleLowerCase('pt-BR')}`;

    case 'ALCANCE':
      return `Alcance de ${effect.distancia} ${effect.unidade.toLocaleLowerCase('pt-BR')}`;

    case 'MODIFICADOR_RUNA': {
      const parts: string[] = [];
      if (effect.deltaNivel) parts.push(`Nível ${effect.deltaNivel > 0 ? '+' : ''}${effect.deltaNivel}`);
      if (effect.deltaCusto) parts.push(`Custo ${effect.deltaCusto > 0 ? '+' : ''}${effect.deltaCusto}`);
      if (effect.deltaPA) parts.push(`PA ${effect.deltaPA > 0 ? '+' : ''}${effect.deltaPA}`);
      if (effect.deltaComplexidade) {
        parts.push(`Cx ${effect.deltaComplexidade > 0 ? '+' : ''}${effect.deltaComplexidade}`);
      }
      return `${effect.alvo}: ${parts.join(', ') || 'sem ajuste numerico'}`;
    }

    case 'CRIACAO_OBJETO': {
      if (effect.bonusDano) {
        player.conjuredWeaponDamage =
          (player.conjuredWeaponDamage ?? 0) + effect.bonusDano;
      } else if (/ARMA|ESPADA|ADAGA|LANCA|FACA/.test(effect.porte)) {
        player.conjuredWeaponDamage = Math.max(
          player.conjuredWeaponDamage ?? 0,
          Math.ceil(effectiveLevel / 2),
        );
      }
      if (effect.penalidadeDados) {
        addBonusDie(player, 'fisico', -effect.penalidadeDados);
      }
      return `Criou ${effect.porte.toLocaleLowerCase('pt-BR')}`;
    }

    case 'TRANSMUTACAO':
      return `Transmutou ${effect.propriedade.toLocaleLowerCase('pt-BR')}${
        effect.magnitude ? ` (${effect.magnitude})` : ''
      }`;

    case 'CUSTO_SACRIFICIO': {
      const parts: string[] = [];
      if (effect.pv) {
        player.pv = Math.max(1, player.pv - effect.pv);
        parts.push(`-${effect.pv} PV`);
      }
      if (effect.impeto) {
        player.impetus = Math.max(0, player.impetus - effect.impeto);
        parts.push(`-${effect.impeto} Ímpeto`);
      }
      if (effect.item) parts.push(effect.item);
      return `Sacrifício: ${parts.join(', ')}`;
    }

    case 'UTILIDADE':
      return `${effect.categoria.toLocaleLowerCase('pt-BR')}: ${effect.detalhe}`;
  }
};

/** Aplica todos os efeitos de uma conjuração e devolve dados para o pipeline. */
export function applyMagicEffects(
  effects: EfeitoMagia[],
  context: MagicEffectContext,
): MagicEffectOutcome {
  const outcome: MagicEffectOutcome = {
    descriptions: [],
    spellDamage: 0,
    enemySegments: 0,
  };

  for (const effect of effects) {
    const description = applyMagicEffect(effect, context, outcome);
    if (description) outcome.descriptions.push(description);
  }
  return outcome;
}
