import { describe, expect, it } from 'vitest';

import {
  STEALTH_PERCEPTION,
  STEALTH_VISION,
  facingLabel,
  getStealthDice,
  hearsNoise,
  isInVisionCone,
  noiseDifficulty,
  noiseRadius,
  rotateFacing,
  stealthDetectionOutcome,
} from '@/game/stealthRules';

describe('stealth — regras puras', () => {
  it('percepção e cones variam por tier', () => {
    expect(STEALTH_PERCEPTION).toEqual({ MOOK: 2, ROOK: 3, ELITE: 4, LENDARIO: 5 });
    expect(STEALTH_VISION.MOOK).toEqual({ coneDegrees: 90, rangeTiles: 6 });
    expect(STEALTH_VISION.ELITE.rangeTiles).toBeGreaterThan(STEALTH_VISION.MOOK.rangeTiles);
  });

  it('pool de furtividade soma DES, perícia e equipamento', () => {
    expect(getStealthDice({ destreza: 3, furtividade: 2 })).toBe(5);
    expect(
      getStealthDice({ destreza: 3, furtividade: 2, equipmentFurtividade: 1 }),
    ).toBe(6);
    expect(getStealthDice({ destreza: 1, furtividade: -2 })).toBe(0);
  });

  it('cone respeita direção e alcance', () => {
    const origin = { col: 4, row: 4 };
    const north = { col: 0, row: -1 };
    expect(isInVisionCone(origin, north, { col: 4, row: 2 }, 90, 6)).toBe(true);
    expect(isInVisionCone(origin, north, { col: 4, row: 6 }, 90, 6)).toBe(false);
    expect(isInVisionCone(origin, north, { col: 4, row: 0 }, 90, 3)).toBe(false);
    expect(isInVisionCone(origin, north, origin, 90, 6)).toBe(true);
  });

  it('ruído propaga em círculo e cobra DC 3 + nível', () => {
    expect(noiseRadius(0)).toBe(0);
    expect(noiseRadius(2)).toBe(6);
    expect(noiseRadius(9)).toBe(9);
    expect(noiseDifficulty(3)).toBe(6);
    expect(hearsNoise({ col: 2, row: 2 }, { col: 5, row: 2 }, 1)).toBe(true);
    expect(hearsNoise({ col: 2, row: 2 }, { col: 6, row: 2 }, 1)).toBe(false);
  });

  it('rotação de 45° e rótulo das direções', () => {
    expect(rotateFacing({ col: 0, row: -1 })).toEqual({ col: 1, row: -1 });
    expect(rotateFacing({ col: 0, row: -1 }, 2)).toEqual({ col: 1, row: 0 });
    expect(rotateFacing({ col: 0, row: -1 }, 8)).toEqual({ col: 0, row: -1 });
    expect(facingLabel({ col: 1, row: 0 })).toBe('L');
  });

  it('MoS 3+ deixa o personagem invisível; abaixo da DC ele é detectado', () => {
    expect(stealthDetectionOutcome(2, 3)).toEqual({ detected: true, invisible: false });
    expect(stealthDetectionOutcome(3, 3)).toEqual({ detected: false, invisible: false });
    expect(stealthDetectionOutcome(6, 3)).toEqual({ detected: false, invisible: true });
  });
});
