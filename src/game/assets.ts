import type Phaser from 'phaser';

/**
 * Mude para `true` quando colocar os PNGs do Kenney em `public/assets/`.
 * Com `false`, o jogo gera sprites pixel/isométricos em memória (funciona sem downloads).
 */
export const USE_EXTERNAL_ASSETS = false;

export const TEXTURE_KEYS = {
  TILE_FLOOR: 'iso-tile-floor',
  TILE_FLOOR_ALT: 'iso-tile-floor-alt',
  TILE_PILLAR: 'iso-tile-pillar',
  HERO: 'unit-hero',
  ALLY: 'unit-ally',
  CAPANGA: 'unit-capanga',
  ROOK: 'unit-rook',
  ELITE: 'unit-elite',
  LENDARIO: 'unit-lendario',
} as const;

export function preloadExternalAssets(scene: Phaser.Scene) {
  if (!USE_EXTERNAL_ASSETS) return;

  scene.load.image(TEXTURE_KEYS.TILE_FLOOR, '/assets/tiles/floor.png');
  scene.load.image(TEXTURE_KEYS.TILE_FLOOR_ALT, '/assets/tiles/floor-alt.png');
  scene.load.image(TEXTURE_KEYS.TILE_PILLAR, '/assets/tiles/pillar.png');
  scene.load.image(TEXTURE_KEYS.HERO, '/assets/sprites/hero.png');
  scene.load.image(TEXTURE_KEYS.ALLY, '/assets/sprites/hero.png');
  scene.load.image(TEXTURE_KEYS.CAPANGA, '/assets/sprites/capanga.png');
  scene.load.image(TEXTURE_KEYS.ROOK, '/assets/sprites/rook.png');
  scene.load.image(TEXTURE_KEYS.ELITE, '/assets/sprites/elite.png');
  scene.load.image(TEXTURE_KEYS.LENDARIO, '/assets/sprites/lendario.png');
}

export function ensurePlaytestTextures(scene: Phaser.Scene) {
  if (!scene.textures.exists(TEXTURE_KEYS.TILE_FLOOR)) {
    createIsoTileTexture(scene, TEXTURE_KEYS.TILE_FLOOR, '#263449', '#334663', '#162030');
  }
  if (!scene.textures.exists(TEXTURE_KEYS.TILE_FLOOR_ALT)) {
    createIsoTileTexture(scene, TEXTURE_KEYS.TILE_FLOOR_ALT, '#1e293b', '#2b3b54', '#0f172a');
  }
  if (!scene.textures.exists(TEXTURE_KEYS.TILE_PILLAR)) {
    createIsoPillarTexture(scene, TEXTURE_KEYS.TILE_PILLAR);
  }
  if (!scene.textures.exists(TEXTURE_KEYS.HERO)) {
    createCharacterTexture(scene, TEXTURE_KEYS.HERO, {
      cloak: '#0284c7',
      trim: '#38bdf8',
      head: '#fde68a',
      weapon: '#c084fc',
      isElite: false,
    });
  }
  if (!scene.textures.exists(TEXTURE_KEYS.ALLY)) {
    createCharacterTexture(scene, TEXTURE_KEYS.ALLY, {
      cloak: '#166534',
      trim: '#4ade80',
      head: '#fde68a',
      weapon: '#a7f3d0',
      isElite: false,
    });
  }
  if (!scene.textures.exists(TEXTURE_KEYS.CAPANGA)) {
    createCharacterTexture(scene, TEXTURE_KEYS.CAPANGA, {
      cloak: '#9f1239',
      trim: '#fb7185',
      head: '#cbd5e1',
      weapon: '#94a3b8',
      isElite: false,
    });
  }
  if (!scene.textures.exists(TEXTURE_KEYS.ROOK)) {
    createCharacterTexture(scene, TEXTURE_KEYS.ROOK, {
      cloak: '#1e3a5f',
      trim: '#60a5fa',
      head: '#e2e8f0',
      weapon: '#94a3b8',
      isElite: false,
    });
  }
  if (!scene.textures.exists(TEXTURE_KEYS.ELITE)) {
    createCharacterTexture(scene, TEXTURE_KEYS.ELITE, {
      cloak: '#4c0519',
      trim: '#facc15',
      head: '#e11d48',
      weapon: '#f8fafc',
      isElite: true,
    });
  }
  if (!scene.textures.exists(TEXTURE_KEYS.LENDARIO)) {
    createCharacterTexture(scene, TEXTURE_KEYS.LENDARIO, {
      cloak: '#3b0764',
      trim: '#e879f9',
      head: '#f5d0fe',
      weapon: '#f0abfc',
      isElite: true,
    });
  }
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/**
 * Tile isométrico 64x40 com borda 3D de 8px.
 * Centro do losango superior fica em (32, 16) -> origin (0.5, 0.4).
 */
function createIsoTileTexture(
  scene: Phaser.Scene,
  key: string,
  topColor: string,
  strokeColor: string,
  sideColor: string,
) {
  const [canvas, ctx] = createCanvas(64, 40);

  // Face lateral esquerda
  ctx.fillStyle = sideColor;
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.lineTo(32, 32);
  ctx.lineTo(32, 40);
  ctx.lineTo(0, 24);
  ctx.closePath();
  ctx.fill();

  // Face lateral direita (mais escura)
  ctx.fillStyle = '#090e1a';
  ctx.beginPath();
  ctx.moveTo(32, 32);
  ctx.lineTo(64, 16);
  ctx.lineTo(64, 24);
  ctx.lineTo(32, 40);
  ctx.closePath();
  ctx.fill();

  // Topo em losango 64x32
  ctx.fillStyle = topColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(64, 16);
  ctx.lineTo(32, 32);
  ctx.lineTo(0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  scene.textures.addCanvas(key, canvas);
}

/**
 * Pilar de pedra isométrico 64x64 (base centrada em (32, 48) -> origin (0.5, 0.75)).
 */
function createIsoPillarTexture(scene: Phaser.Scene, key: string) {
  const [canvas, ctx] = createCanvas(64, 64);

  // Face esquerda
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(8, 20);
  ctx.lineTo(32, 32);
  ctx.lineTo(32, 60);
  ctx.lineTo(8, 48);
  ctx.closePath();
  ctx.fill();

  // Face direita
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(32, 32);
  ctx.lineTo(56, 20);
  ctx.lineTo(56, 48);
  ctx.lineTo(32, 60);
  ctx.closePath();
  ctx.fill();

  // Topo do pilar
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(32, 8);
  ctx.lineTo(56, 20);
  ctx.lineTo(32, 32);
  ctx.lineTo(8, 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  scene.textures.addCanvas(key, canvas);
}

/**
 * Token de personagem 48x64 (pés/sombra em (24, 52) -> origin (0.5, 0.8125)).
 */
function createCharacterTexture(
  scene: Phaser.Scene,
  key: string,
  palette: {
    cloak: string;
    trim: string;
    head: string;
    weapon: string;
    isElite: boolean;
  },
) {
  const [canvas, ctx] = createCanvas(48, 64);

  // Sombra no chão
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(24, 53, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Manto / Armadura
  ctx.fillStyle = palette.cloak;
  ctx.strokeStyle = palette.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, 22);
  ctx.lineTo(35, 48);
  ctx.lineTo(13, 48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cabeça / Elmo
  ctx.fillStyle = palette.head;
  ctx.beginPath();
  ctx.arc(24, 17, palette.isElite ? 9 : 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.trim;
  ctx.stroke();

  // Chifres/Coroa se for Elite
  if (palette.isElite) {
    ctx.fillStyle = palette.trim;
    ctx.beginPath();
    ctx.moveTo(15, 14);
    ctx.lineTo(12, 4);
    ctx.lineTo(19, 10);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(33, 14);
    ctx.lineTo(36, 4);
    ctx.lineTo(29, 10);
    ctx.fill();
  }

  // Cajado ou Espada lateral
  ctx.strokeStyle = palette.weapon;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(36, 48);
  ctx.lineTo(38, 12);
  ctx.stroke();

  ctx.fillStyle = palette.trim;
  ctx.beginPath();
  ctx.arc(38, 11, 3.5, 0, Math.PI * 2);
  ctx.fill();

  scene.textures.addCanvas(key, canvas);
}