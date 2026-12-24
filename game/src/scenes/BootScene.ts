import * as Phaser from 'phaser';
import { FONT_FILES, INTRO_URLS, TITLE_URL, WALKER_FRAME } from '../assets.ts';
import { GameAudio } from '../audio/GameAudio.ts';
import { view } from '../core/layout.ts';
import { color } from '../data/index.ts';
import { createEffectAnims, loadEffects } from '../gfx/effects.ts';
import { composeHeroes, loadHeroLayers } from '../gfx/hero.ts';
import { createNature } from '../gfx/nature.ts';
import { createPlaceholders } from '../gfx/placeholders.ts';
import { createProps, loadWorld } from '../gfx/world.ts';
import { TITLE_TEXTURE } from './TitleScene.ts';
import { PixelText, wrapText } from '../ui/PixelText.ts';

/** Nạp font, hình rồi chuyển sang màn hình tiêu đề. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const width = 200;
    const left = (view.w - width) / 2;
    const y = Math.floor(view.h / 2);
    this.add.rectangle(left - 2, y - 2, width + 4, 12, color('ink_2')).setOrigin(0);
    const bar = this.add.rectangle(left, y, 1, 8, color('aura_2')).setOrigin(0);
    this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => {
      bar.setSize(Math.max(1, Math.round(width * value)), 8);
    });
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      console.error(`Không nạp được ${file.key}: ${file.src}`);
    });
    for (const font of FONT_FILES) this.load.font(font.family, font.url, 'truetype');
    loadHeroLayers(this.load);
    loadEffects(this.load);
    loadWorld(this.load);
    this.load.image('intro-street', INTRO_URLS.street);
    this.load.image('intro-truck', INTRO_URLS.truck);
    this.load.spritesheet('intro-walker', INTRO_URLS.walker, WALKER_FRAME);
    this.load.image(TITLE_TEXTURE, TITLE_URL);
    const audio = new GameAudio(this.game);
    audio.loadSfx();
    this.registry.set('audio', audio);
  }

  create(): void {
    if (this.load.totalFailed > 0) {
      const message = wrapText('Không tải đủ hình. Hãy kiểm tra mạng rồi tải lại trang.', 'label', view.w - 24);
      new PixelText(this, view.w / 2, view.h / 2 + 44, message, {
        color: 'danger_3',
        align: 'center',
      });
      return;
    }
    createPlaceholders(this.textures);
    createProps(this.textures);
    createNature(this.textures);
    composeHeroes(this.textures);
    createEffectAnims(this.anims);
    this.scene.start('Title');
  }
}
