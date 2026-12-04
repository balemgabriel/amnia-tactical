import type Phaser from 'phaser';

/**
 * Mude para `true` quando colocar os PNGs do Kenney em `public/assets/`.
 * Com `false`, o jogo gera sprites pixel/isométricos em memória (funciona sem downloads).
 */
export const USE_EXTERNAL_ASSETS = false;

/** Estruturas usam um canvas mais alto para igualar a altura do personagem. */
export const STRUCTURE_TEXTURE_SIZE = { width: 64, height: 96 } as const;
/** Pontos do losango inferior da estrutura no canvas (back/side/front). */
export const STRUCTURE_BASE = { back: 58, side: 74, front: 90 } as const;
/** Altura útil da estrutura, equivalente à do token de personagem. */
export const STRUCTURE_HEIGHT_PX = 48;
/**
 * O piso tem origin em 0.4 do canvas e as pontas laterais do losango ficam
 * exatamente no centro isométrico. Alinhar a origem da estrutura à lateral da
 * base (e não à ponta frontal) encosta o losango inferior no chão.
 */
export const STRUCTURE_ORIGIN_Y =
  STRUCTURE_BASE.side / STRUCTURE_TEXTURE_SIZE.height;

export const TEXTURE_KEYS = {
  TILE_FLOOR: 'iso-tile-floor',
  TILE_FLOOR_ALT: 'iso-tile-floor-alt',
  TILE_PILLAR: 'iso-tile-pillar',
  WALL: 'iso-map-wall',
  DOOR_CLOSED: 'iso-map-door-closed',
  DOOR_OPEN: 'iso-map-door-open',
  WINDOW_CLOSED: 'iso-map-window-closed',
  WINDOW_OPEN: 'iso-map-window-open',
  COUNTER: 'iso-map-counter',
  CHEST_WOOD: 'iso-map-chest-wood',
  CHEST_IRON: 'iso-map-chest-iron',
  BARREL: 'iso-map-barrel',
  CRATE: 'iso-map-crate',
  STAIRCASE: 'iso-map-staircase',
  XRAY_REVEAL: 'iso-xray-reveal',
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
  if (!scene.textures.exists(TEXTURE_KEYS.WALL)) {
    createIsoWallTexture(scene, TEXTURE_KEYS.WALL, 'wall', false);
  }
  if (!scene.textures.exists(TEXTURE_KEYS.DOOR_CLOSED)) {
    createIsoWallTexture(scene, TEXTURE_KEYS.DOOR_CLOSED, 'door', false);
  }
  if (!scene.textures.exists(TEXTURE_KEYS.DOOR_OPEN)) {
    createIsoWallTexture(scene, TEXTURE_KEYS.DOOR_OPEN, 'door', true);
  }
  if (!scene.textures.exists(TEXTURE_KEYS.WINDOW_CLOSED)) {
    createIsoWallTexture(scene, TEXTURE_KEYS.WINDOW_CLOSED, 'window', false);
  }
  if (!scene.textures.exists(TEXTURE_KEYS.WINDOW_OPEN)) {
    createIsoWallTexture(scene, TEXTURE_KEYS.WINDOW_OPEN, 'window', true);
  }
  if (!scene.textures.exists(TEXTURE_KEYS.COUNTER)) {
    createIsoStructureTexture(scene, TEXTURE_KEYS.COUNTER, 'counter', 'madeira');
  }
  if (!scene.textures.exists(TEXTURE_KEYS.CHEST_WOOD)) {
    createIsoStructureTexture(scene, TEXTURE_KEYS.CHEST_WOOD, 'chest', 'madeira');
  }
  if (!scene.textures.exists(TEXTURE_KEYS.CHEST_IRON)) {
    createIsoStructureTexture(scene, TEXTURE_KEYS.CHEST_IRON, 'chest', 'ferro');
  }
  if (!scene.textures.exists(TEXTURE_KEYS.BARREL)) {
    createIsoStructureTexture(scene, TEXTURE_KEYS.BARREL, 'barrel', 'madeira');
  }
  if (!scene.textures.exists(TEXTURE_KEYS.CRATE)) {
    createIsoStructureTexture(scene, TEXTURE_KEYS.CRATE, 'crate', 'madeira');
  }
  if (!scene.textures.exists(TEXTURE_KEYS.STAIRCASE)) {
    createIsoStructureTexture(scene, TEXTURE_KEYS.STAIRCASE, 'staircase', 'pedra');
  }
  if (!scene.textures.exists(TEXTURE_KEYS.XRAY_REVEAL)) {
    createXrayRevealTexture(scene, TEXTURE_KEYS.XRAY_REVEAL);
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
 * Estrutura isométrica que ocupa o tile inteiro e tem a mesma altura do herói
 * (48 px do pé à cabeça). O losango inferior usa `STRUCTURE_BASE` e a tint
 * aplica o material. Porta é um vão: só a folha/moldura é desenhada.
 */
function createIsoWallTexture(
  scene: Phaser.Scene,
  key: string,
  kind: 'wall' | 'door' | 'window',
  open: boolean,
) {
  const [canvas, ctx] = createCanvas(
    STRUCTURE_TEXTURE_SIZE.width,
    STRUCTURE_TEXTURE_SIZE.height,
  );

  const base = STRUCTURE_BASE;
  const rise = STRUCTURE_HEIGHT_PX;
  const top = { back: base.back - rise, side: base.side - rise, front: base.front - rise };

  const topDiamond = () => {
    ctx.beginPath();
    ctx.moveTo(32, top.back);
    ctx.lineTo(64, top.side);
    ctx.lineTo(32, top.front);
    ctx.lineTo(0, top.side);
    ctx.closePath();
  };
  const leftFace = () => {
    ctx.beginPath();
    ctx.moveTo(0, top.side);
    ctx.lineTo(32, top.front);
    ctx.lineTo(32, base.front);
    ctx.lineTo(0, base.side);
    ctx.closePath();
  };
  const rightFace = () => {
    ctx.beginPath();
    ctx.moveTo(32, top.front);
    ctx.lineTo(64, top.side);
    ctx.lineTo(64, base.side);
    ctx.lineTo(32, base.front);
    ctx.closePath();
  };

  if (kind === 'door') {
    // Vão vazio: nada de parede ao redor, apenas a folha e a moldura.
    const panel = () => {
      ctx.beginPath();
      ctx.moveTo(14, top.front - 10);
      ctx.lineTo(34, top.front);
      ctx.lineTo(34, base.front);
      ctx.lineTo(14, base.front - 10);
      ctx.closePath();
    };
    panel();
    ctx.fillStyle = open ? '#0f172a' : '#cbd5e1';
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (open) {
      // Folha aberta para o lado; o vão continua transparente.
      ctx.beginPath();
      ctx.moveTo(34, top.front);
      ctx.lineTo(50, top.front - 8);
      ctx.lineTo(50, base.front - 8);
      ctx.lineTo(34, base.front);
      ctx.closePath();
      ctx.fillStyle = '#94a3b8';
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      for (const offset of [12, 26, 40]) {
        ctx.beginPath();
        ctx.moveTo(16, top.front + 5 + offset);
        ctx.lineTo(32, top.front + 13 + offset);
        ctx.stroke();
      }
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(29, base.front - 27, 3, 3);
    }

    scene.textures.addCanvas(key, canvas);
    return;
  }

  // Parede/janela: bloco sólido que preenche todo o losango do tile.
  ctx.fillStyle = '#94a3b8';
  leftFace();
  ctx.fill();

  ctx.fillStyle = '#475569';
  rightFace();
  ctx.fill();

  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  topDiamond();
  ctx.fill();
  ctx.stroke();

  // Juntas de alvenaria; a tint define madeira/tijolos/pedra.
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  for (const fraction of [0.2, 0.45, 0.7, 0.9]) {
    const offset = STRUCTURE_HEIGHT_PX * fraction;
    ctx.beginPath();
    ctx.moveTo(2, top.side + 1 + offset);
    ctx.lineTo(30, top.front - 1 + offset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(34, top.front - 1 + offset);
    ctx.lineTo(62, top.side + 1 + offset);
    ctx.stroke();
  }

  if (kind === 'window') {
    // A janela acompanha a face esquerda e o novo assentamento da estrutura:
    // o topo alinha com `top.front` e a base acompanha `base.front`.
    const faceSlope = (top.front - top.side) / 32;
    const windowTop = (x: number) => top.front + (x - 7) * faceSlope;
    ctx.fillStyle = open ? '#0f172a' : '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(7, windowTop(7));
    ctx.lineTo(27, windowTop(27));
    ctx.lineTo(27, windowTop(27) + 20);
    ctx.lineTo(7, windowTop(7) + 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(17, windowTop(17) + 5);
    ctx.lineTo(17, windowTop(17) + 25);
    ctx.moveTo(7, windowTop(7) + 10);
    ctx.lineTo(27, windowTop(27) + 10);
    ctx.stroke();
  }

  scene.textures.addCanvas(key, canvas);
}

/**
 * Estruturas interativas (balcão, baú, barril, caixote e escadaria).
 * Usa o mesmo assentamento isométrico das paredes; a tint da cena reforça o
 * material. O topo das estruturas baixas fica na metade da altura da janela.
 */
function createIsoStructureTexture(
  scene: Phaser.Scene,
  key: string,
  kind: 'counter' | 'chest' | 'barrel' | 'crate' | 'staircase',
  material: 'madeira' | 'ferro' | 'pedra',
) {
  const [canvas, ctx] = createCanvas(
    STRUCTURE_TEXTURE_SIZE.width,
    STRUCTURE_TEXTURE_SIZE.height,
  );

  const base = STRUCTURE_BASE;
  const isHalfHeight = kind === 'counter' || kind === 'chest';
  const rise = isHalfHeight ? STRUCTURE_HEIGHT_PX / 2 : STRUCTURE_HEIGHT_PX;
  const top = {
    back: base.back - rise,
    side: base.side - rise,
    front: base.front - rise,
  };

  const palette =
    material === 'ferro'
      ? { left: '#94a3b8', right: '#64748b', top: '#cbd5e1', line: '#e2e8f0' }
      : material === 'pedra'
        ? { left: '#64748b', right: '#475569', top: '#cbd5e1', line: '#e2e8f0' }
        : { left: '#b45309', right: '#92400e', top: '#d97706', line: '#fbbf24' };

  const drawBlock = (
    back: number,
    side: number,
    front: number,
    bottomSide: number,
    bottomFront: number,
    fillLeft: string,
    fillRight: string,
    fillTop: string,
  ) => {
    ctx.fillStyle = fillLeft;
    ctx.beginPath();
    ctx.moveTo(0, side);
    ctx.lineTo(32, front);
    ctx.lineTo(32, bottomFront);
    ctx.lineTo(0, bottomSide);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = fillRight;
    ctx.beginPath();
    ctx.moveTo(32, front);
    ctx.lineTo(64, side);
    ctx.lineTo(64, bottomSide);
    ctx.lineTo(32, bottomFront);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = fillTop;
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(32, back);
    ctx.lineTo(64, side);
    ctx.lineTo(32, front);
    ctx.lineTo(0, side);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  if (kind === 'staircase') {
    // Três degraus subindo da esquerda para a direita do tile.
    for (let step = 0; step < 3; step += 1) {
      const fraction = (step + 1) / 3;
      const stepRise = STRUCTURE_HEIGHT_PX * fraction;
      const stepBase = base.side - step * 10;
      drawBlock(
        base.back - stepRise,
        stepBase - stepRise,
        base.front - stepRise - step * 4,
        stepBase,
        base.front - step * 4,
        palette.left,
        palette.right,
        palette.top,
      );
    }
  } else if (kind === 'barrel') {
    const centerX = 32;
    const topY = top.front - 20;
    ctx.fillStyle = palette.left;
    ctx.beginPath();
    ctx.ellipse(centerX, topY, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.right;
    ctx.fillRect(10, topY, 44, base.front - topY - 6);
    ctx.beginPath();
    ctx.ellipse(centerX, base.front - 6, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 2;
    for (const offset of [10, 32]) {
      ctx.beginPath();
      ctx.ellipse(centerX, topY + offset, 22, 9, 0, 0, Math.PI);
      ctx.stroke();
    }
  } else if (kind === 'crate') {
    drawBlock(
      top.back,
      top.side,
      top.front,
      base.side,
      base.front,
      palette.left,
      palette.right,
      palette.top,
    );
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, top.side + 4);
    ctx.lineTo(32, top.front - 2);
    ctx.lineTo(58, top.side + 4);
    ctx.moveTo(6, base.side - 4);
    ctx.lineTo(32, base.front - 2);
    ctx.lineTo(58, base.side - 4);
    ctx.moveTo(32, top.front + 2);
    ctx.lineTo(32, base.front - 2);
    ctx.stroke();
  } else {
    drawBlock(
      top.back,
      top.side,
      top.front,
      base.side,
      base.front,
      palette.left,
      palette.right,
      palette.top,
    );
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 2;
    if (kind === 'chest') {
      ctx.beginPath();
      ctx.moveTo(2, top.side + 8);
      ctx.lineTo(30, top.front + 8);
      ctx.moveTo(34, top.front + 8);
      ctx.lineTo(62, top.side + 8);
      ctx.stroke();
      ctx.fillStyle = palette.line;
      ctx.fillRect(29, top.front + 8, 6, 9);
    } else {
      // Balcão: tampo levemente saliente e painéis frontais.
      ctx.beginPath();
      ctx.moveTo(2, top.side + 6);
      ctx.lineTo(30, top.front + 6);
      ctx.moveTo(34, top.front + 6);
      ctx.lineTo(62, top.side + 6);
      ctx.moveTo(16, top.front + 8);
      ctx.lineTo(16, base.front - 4);
      ctx.moveTo(48, top.side + 8);
      ctx.lineTo(48, base.side - 4);
      ctx.stroke();
    }
  }

  scene.textures.addCanvas(key, canvas);
}

/**
 * Halo radial usado para revelar o que está atrás de obstáculos próximos.
 * O centro é transparente e a borda tem queda suave (faded/blur).
 */
function createXrayRevealTexture(scene: Phaser.Scene, key: string) {
  const size = 128;
  const [canvas, ctx] = createCanvas(size, size);
  const center = size / 2;

  const halo = ctx.createRadialGradient(center, center, 14, center, center, 62);
  halo.addColorStop(0, 'rgba(125, 211, 252, 0)');
  halo.addColorStop(0.55, 'rgba(125, 211, 252, 0.04)');
  halo.addColorStop(0.78, 'rgba(125, 211, 252, 0.20)');
  halo.addColorStop(0.9, 'rgba(125, 211, 252, 0.09)');
  halo.addColorStop(1, 'rgba(125, 211, 252, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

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