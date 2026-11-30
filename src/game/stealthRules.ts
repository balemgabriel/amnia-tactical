import type { EnemyTier, GridPos } from '@/types/game';

/** Percepção fixa por tier, conforme a proposta em `Add later/stealth.txt`. */
export const STEALTH_PERCEPTION: Record<EnemyTier, number> = {
  MOOK: 2,
  ROOK: 3,
  ELITE: 4,
  LENDARIO: 5,
};

/** Cone (graus) e alcance em tiles por tier. */
export const STEALTH_VISION: Record<EnemyTier, { coneDegrees: number; rangeTiles: number }> = {
  MOOK: { coneDegrees: 90, rangeTiles: 6 },
  ROOK: { coneDegrees: 120, rangeTiles: 8 },
  ELITE: { coneDegrees: 180, rangeTiles: 10 },
  LENDARIO: { coneDegrees: 180, rangeTiles: 10 },
};

/**
 * Pool de furtividade: DES + nível da perícia + bônus de equipamento.
 * Nunca negativo: a ficha sem Furtividade permite rolar apenas os dados de DES.
 */
export function getStealthDice({
  destreza,
  furtividade = 0,
  equipmentFurtividade = 0,
}: {
  destreza: number;
  furtividade?: number;
  equipmentFurtividade?: number;
}): number {
  return Math.max(0, Math.floor(destreza) + Math.floor(furtividade) + Math.floor(equipmentFurtividade));
}

/** Ruído 0-3 propaga em círculo de 3 tiles por nível. */
export function noiseRadius(level: number): number {
  return Math.max(0, Math.min(3, Math.floor(level))) * 3;
}

export function hearsNoise(
  source: GridPos,
  listener: GridPos,
  level: number,
): boolean {
  const distance = Math.hypot(source.col - listener.col, source.row - listener.row);
  return distance <= noiseRadius(level);
}

/** Teste de ruído: percepção d6 contra DC 3 + nível de ruído. */
export function noiseDifficulty(level: number): number {
  return 3 + Math.max(0, Math.min(3, Math.floor(level)));
}

/** Verdadeiro quando o alvo está dentro do cone e do alcance da sentinela. */
export function isInVisionCone(
  origin: GridPos,
  facing: GridPos,
  target: GridPos,
  coneDegrees: number,
  rangeTiles: number,
): boolean {
  const forwardLength = Math.hypot(facing.col, facing.row);
  if (forwardLength === 0) return false;
  const deltaCol = target.col - origin.col;
  const deltaRow = target.row - origin.row;
  const distance = Math.hypot(deltaCol, deltaRow);
  if (distance === 0) return true;
  if (distance > rangeTiles) return false;
  const cosine =
    (deltaCol * facing.col + deltaRow * facing.row) / (distance * forwardLength);
  const halfAngle = (Math.min(360, Math.max(0, coneDegrees)) / 2) * (Math.PI / 180);
  return cosine >= Math.cos(halfAngle);
}

/** Ordem horária dos 8 vetores de facing (45° por passo). */
export const STEALTH_FACINGS: readonly GridPos[] = [
  { col: 0, row: -1 },
  { col: 1, row: -1 },
  { col: 1, row: 0 },
  { col: 1, row: 1 },
  { col: 0, row: 1 },
  { col: -1, row: 1 },
  { col: -1, row: 0 },
  { col: -1, row: -1 },
];

/** Gira o vetor de facing 45° no sentido horário (N → NE → L → SE ...). */
export function rotateFacing(facing: GridPos, steps = 1): GridPos {
  const normalized = {
    col: Math.sign(facing.col) as -1 | 0 | 1,
    row: Math.sign(facing.row) as -1 | 0 | 1,
  };
  const index = STEALTH_FACINGS.findIndex(
    (direction) => direction.col === normalized.col && direction.row === normalized.row,
  );
  const turns = ((steps % STEALTH_FACINGS.length) + STEALTH_FACINGS.length) % STEALTH_FACINGS.length;
  return { ...STEALTH_FACINGS[(Math.max(0, index) + turns) % STEALTH_FACINGS.length] };
}

export function facingLabel(facing: GridPos): string {
  if (facing.col === 0 && facing.row === -1) return 'N';
  if (facing.col === 1 && facing.row === -1) return 'NE';
  if (facing.col === 1 && facing.row === 0) return 'L';
  if (facing.col === 1 && facing.row === 1) return 'SE';
  if (facing.col === 0 && facing.row === 1) return 'S';
  if (facing.col === -1 && facing.row === 1) return 'SO';
  if (facing.col === -1 && facing.row === 0) return 'O';
  if (facing.col === -1 && facing.row === -1) return 'NO';
  return '—';
}

/** Sucesso = não detectado; MoS 3+ = invisível para aquela sentinela. */
export function stealthDetectionOutcome(successes: number, perception: number) {
  return {
    detected: successes < perception,
    invisible: successes - perception >= 3,
  };
}
