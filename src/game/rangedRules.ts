import { getShopItem } from '@/data/shop';
import type { ImportedEquipmentSummary } from '@/types/characterImport';

/**
 * Regras puras de ataques à distância do Codex Amnia v2.
 *
 * "Precisão Efetiva" é um nome novo de propósito: a perícia `precisao` da
 * ficha continua intacta e aqui ela é somada à Destreza para medir o alcance
 * sem penalidade. Nada neste módulo depende de Phaser ou de React.
 */

export type RangedAttackKind = 'ranged' | 'thrown';

/** Alcance em tiles quando a arma da loja não declara um alcance próprio. */
export const RANGED_ATTACK_RANGE_TILES: Record<RangedAttackKind, number> = {
  ranged: 6,
  thrown: 3,
};

/** Armas que a wiki descreve como de arremesso, mesmo categorizadas como melee. */
const THROWN_WEAPON_IDS = new Set(['machadinha']);
const RANGED_WEAPON_PATTERN =
  /arco|besta|zarabatana|estilingue|pistola|mosquete|fuzil|rifle|balista/i;
const THROWN_WEAPON_PATTERN = /arremess|machadinha/i;

function normalizeEquipmentId(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface EffectivePrecisionInput {
  /** Nível da perícia Precisão (já inclui bônus de equipamento, se houver). */
  precisionDice: number;
  /** Atributo Destreza da ficha. */
  destreza: number;
}

/** Precisão Efetiva = Precisão + DES, nunca negativa. */
export function effectivePrecisionDice({
  precisionDice,
  destreza,
}: EffectivePrecisionInput): number {
  return (
    Math.max(0, Math.floor(Number.isFinite(precisionDice) ? precisionDice : 0)) +
    Math.max(0, Math.floor(Number.isFinite(destreza) ? destreza : 0))
  );
}

/**
 * Cada 2 espaços além da Precisão Efetiva custam 1 dado. Dentro do alcance
 * efetivo (ou em distância inválida) não há penalidade.
 */
export function rangedPenaltyDice(distance: number, effectivePrecision: number): number {
  const effective = Math.max(0, Math.floor(Number.isFinite(distance) ? distance : 0));
  const precision = Math.max(
    0,
    Math.floor(Number.isFinite(effectivePrecision) ? effectivePrecision : 0),
  );
  return Math.floor(Math.max(0, effective - precision) / 2);
}

export interface EquippedRangedAttackInput {
  /** IDs equipados na loja (fonte prioritária, já normalizada pelo catálogo). */
  equippedIds?: string[];
  /** Equipamento vindo da ficha externa importada. */
  equipment?: Pick<ImportedEquipmentSummary, 'itemId' | 'name' | 'equipped'>[];
}

/**
 * Identifica se o ataque físico em curso é de arma à distância ou arremesso.
 * Corpo a corpo e manobras de agarrão não entram: a penalidade de alcance é
 * exclusiva dessas duas categorias (a terceira, projéteis mágicos, é
 * classificada em `magicRules.ts`).
 */
export function getEquippedRangedAttack({
  equippedIds = [],
  equipment = [],
}: EquippedRangedAttackInput): RangedAttackKind | null {
  let thrown = false;

  for (const id of equippedIds) {
    const item = getShopItem(id);
    if (!item) continue;
    if (item.category === 'ranged') return 'ranged';
    if (THROWN_WEAPON_IDS.has(id)) thrown = true;
  }

  for (const entry of equipment) {
    if (!entry.equipped) continue;
    const normalized = normalizeEquipmentId(entry.itemId);
    const item = getShopItem(normalized);
    if (item?.category === 'ranged') return 'ranged';
    if (THROWN_WEAPON_IDS.has(normalized)) thrown = true;
  }

  for (const entry of equipment) {
    if (!entry.equipped) continue;
    const text = `${entry.itemId} ${entry.name}`;
    if (RANGED_WEAPON_PATTERN.test(text)) return 'ranged';
    if (THROWN_WEAPON_PATTERN.test(text)) thrown = true;
  }

  return thrown ? 'thrown' : null;
}

/** Texto curto para o HUD/log, sem duplicar a regra em nenhum componente. */
export function describeRangedPenalty(
  effectivePrecision: number,
  distance: number,
): string {
  const penalty = rangedPenaltyDice(distance, effectivePrecision);
  return penalty > 0
    ? `${distance} espaços (Precisão Efetiva ${effectivePrecision}): -${penalty}d6`
    : `dentro da Precisão Efetiva ${effectivePrecision}`;
}
