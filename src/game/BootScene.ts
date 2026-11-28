import * as Phaser from 'phaser';

import { ensurePlaytestTextures, preloadExternalAssets } from '@/game/assets';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    preloadExternalAssets(this);
  }

  create() {
    ensurePlaytestTextures(this);
    this.scene.start('TacticalScene');
  }
}