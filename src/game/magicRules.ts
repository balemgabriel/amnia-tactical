import type { Runa } from '@/data/runas';
import type { MagicKeyAttribute } from '@/types/game';

/**
 * Regras puras de conjuração do Codex Amnia v2.
 *
 * Nenhuma função depende de Phaser/React: a cena apenas consome os números
 * produzidos aqui e o HUD pode exibi-los sem reimplementar a regra.
 */

/** Cx da magia:runas distintas e círculos distintos, o maior dos dois eixos. */
export function spellComplexity(
  runes: Runa[],
  keyAttribute: MagicKeyAttribute | null,
): number {
  const runeCount = new Set(runes.map((rune) => rune.id)).size;
  const circleCount = new Set(runes.map((rune) => rune.circulo)).size;

  let complexity = 1;
  if (runeCount >= 5) complexity = 6;
  else if (runeCount === 4) complexity = 5;
  else if (runeCount === 3) complexity = 4;
  else if (runeCount === 2) complexity = 2;

  // Círculos só escalonam a partir de 3 runas: Fogo + Força (2 círculos) é Cx 2.
  if (runeCount >= 3) {
    if (circleCount >= 4) complexity = 6;
    else if (circleCount === 3) complexity = Math.max(complexity, 5);
    else if (circleCount === 2) complexity = Math.max(complexity, 4);
  }

  // Atributo-chave INT: reduz a complexidade em -1 (mínimo 1).
  if (keyAttribute === 'inteligencia') complexity -= 1;
  return Math.max(1, complexity);
}

/** SAVE DC = 1 + VON; Vontade como atributo-chave concede +1. */
export function spellSaveDc(
  vontade: number,
  keyAttribute: MagicKeyAttribute | null,
): number {
  return 1 + vontade + (keyAttribute === 'vontade' ? 1 : 0);
}

/** Buffs e cura não opposition: não há teste para conjurar em si mesmo. */
export function isSelfCast(runes: Runa[]): boolean {
  return (
    runes.length > 0 &&
    runes.every((rune) => rune.circulo === 'Reforço' || rune.nome === 'Cura')
  );
}

/** Uma magia impõe debuff quando condiciona/penaliza o alvo. */
export function appliesDebuff(runes: Runa[]): boolean {
  return runes.some((rune) =>
    rune.efeitos.some(
      (effect) =>
        effect.tipo === 'CONDICAO' ||
        effect.tipo === 'SAVE_DC' ||
        (effect.tipo === 'PENALIDADE' && effect.alvo === 'ALVO'),
    ),
  );
}

/**
 * Magia de projétil = ataque direto que causa dano e não é área nem
 * autoaplicável. É a única categoria de magia que sofre a penalidade de
 * distância por Precisão Efetiva; cura, reforço e efeitos de área ficam de fora.
 */
export function isProjectileSpell(runes: Runa[]): boolean {
  if (runes.length === 0 || isSelfCast(runes)) return false;
  if (runes.some((rune) => rune.efeitos.some((effect) => effect.tipo === 'AREA'))) {
    return false;
  }
  return runes.some((rune) =>
    rune.efeitos.some((effect) => effect.tipo === 'DANO'),
  );
}
