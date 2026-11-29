import { describe, expect, it, vi } from 'vitest';

import { computeDamageFromMoS, getDiceSuccesses, hasDoubleSix, rollDice, rollDicePool } from '@/game/dice';

function mockCrypto(bytes: number[]) {
  let index = 0;
  const spy = vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((array) => {
    const target = array as Uint8Array;
    for (let i = 0; i < target.length; i += 1) {
      target[i] = bytes[index++ % bytes.length];
    }
    return target;
  });
  return spy;
}

describe('rollDice', () => {
  it('valida os parâmetros', () => {
    expect(() => rollDice(1)).toThrow(RangeError);
    expect(() => rollDice(2.5)).toThrow(RangeError);
    expect(() => rollDice(6, 0)).toThrow(RangeError);
    expect(() => rollDice(6, -1)).toThrow(RangeError);
    expect(() => rollDice(6, 1.2)).toThrow(RangeError);
  });

  it('gera a quantidade pedida de faces dentro do intervalo', () => {
    const results = rollDice(6, 9);
    expect(results).toHaveLength(9);
    expect(results.every((face) => Number.isInteger(face) && face >= 1 && face <= 6)).toBe(true);
  });

  it('rejeita bytes fora do último múltiplo para evitar viés de módulo', () => {
    // d4: limit = 252, então 252 é aceito (face 4) e 253-255 são descartados.
    const spy = mockCrypto([252, 252, 252, 252]);
    expect(rollDice(4, 4)).toEqual([1, 1, 1, 1]);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('conta 4, 5 e 6 como sucesso e soma +2 por dupla de 6', () => {
    expect(getDiceSuccesses([4, 5, 6, 2])).toBe(3);
    expect(getDiceSuccesses([6, 6, 3])).toBe(4);
    expect(getDiceSuccesses([4, 5, 6, 6])).toBe(6);
    expect(hasDoubleSix([6, 6, 3])).toBe(true);
    expect(rollDicePool({ baseDice: 3, difficulty: 4 }, () => 6).tier).toBe('CRITICAL');
    expect(computeDamageFromMoS(3, 'BASIC_ATTACK')).toBe(7);
  });

  it('mantém a média esperada em 10.000 rolagens de 7d6', () => {
    const rolls = 10000;
    let successes = 0;
    for (let i = 0; i < rolls; i += 1) {
      successes += rollDicePool({ baseDice: 7, difficulty: 0 }).successes;
    }
    const average = successes / rolls;
    // 3,5 sucessos base (4–6) + ~0,696 da dupla de 6.
    expect(average).toBeGreaterThan(4.0);
    expect(average).toBeLessThan(4.4);
  });
});
