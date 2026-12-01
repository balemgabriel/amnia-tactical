import type { CirculoRuna } from '@/data/runas';

/**
 * Cores dos círculos de runa. Os valores são os definidos para o HUD:
 * uma cor por círculo, sem gradientes ou brilhos adicionais.
 */
export const RUNE_CIRCLE_RGB: Record<CirculoRuna, string> = {
  Reforço: '154 23 23',
  Elemento: '182 70 29',
  Alteração: '23 93 154',
  Multiplicação: '208 146 23',
  Projeção: '40 70 32',
  Ilusão: '121 47 145',
  Miscelâneas: '78 78 86',
};

/** Versão clara da mesma cor para texto legível sobre o ébano do HUD. */
export const RUNE_CIRCLE_TEXT: Record<CirculoRuna, string> = {
  Reforço: '#e39a98',
  Elemento: '#e5a279',
  Alteração: '#8dbbe3',
  Multiplicação: '#e8c176',
  Projeção: '#9dc18d',
  Ilusão: '#c79ad9',
  Miscelâneas: '#b6b6be',
};

export type RuneCircleTone =
  | 'circle-reforco'
  | 'circle-elemento'
  | 'circle-alteracao'
  | 'circle-multiplicacao'
  | 'circle-projecao'
  | 'circle-ilusao'
  | 'circle-miscelaneas';

export const RUNE_CIRCLE_TONE: Record<CirculoRuna, RuneCircleTone> = {
  Reforço: 'circle-reforco',
  Elemento: 'circle-elemento',
  Alteração: 'circle-alteracao',
  Multiplicação: 'circle-multiplicacao',
  Projeção: 'circle-projecao',
  Ilusão: 'circle-ilusao',
  Miscelâneas: 'circle-miscelaneas',
};

export function runeCircleTone(circulo: CirculoRuna): RuneCircleTone {
  return RUNE_CIRCLE_TONE[circulo] ?? 'circle-miscelaneas';
}

/** Cor numérica do círculo para efeitos do Phaser (esfera de conjuração). */
export function runeCircleColorNumber(circulo: CirculoRuna): number {
  const [r = 168, g = 85, b = 247] = (RUNE_CIRCLE_RGB[circulo] ?? '168 85 247')
    .split(' ')
    .map(Number);
  return ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff);
}
