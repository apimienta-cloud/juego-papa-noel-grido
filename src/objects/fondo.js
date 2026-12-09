import Phaser from 'phaser';
import { HEX } from '../config/brand.js';
import { VISTA } from '../config/config.js';

/**
 * Cielo nocturno de verano con ciudad y suelo.
 *
 * Lo usan todas las pantallas que no son la partida (menú, tutorial,
 * mochilas, misiones, opciones, fin de partida). Está acá y no repetido en
 * cada escena para que un cambio de paleta se vea en todas de una sola vez.
 *
 * @param {Phaser.Scene} scene
 * @param {{estrellas?:number, guirnalda?:boolean, piso?:boolean}} [op]
 */
export function fondoNocturno(scene, op = {}) {
  const w = scene.scale.width;
  const h = scene.scale.height;
  const estrellas = op.estrellas ?? 50;

  const cielo = scene.add.graphics().setDepth(0);
  cielo.fillGradientStyle(HEX.nocheProfunda, HEX.nocheProfunda, HEX.azul, HEX.azulClaro, 1);
  cielo.fillRect(0, 0, w, h);

  for (let i = 0; i < estrellas; i++) {
    scene.add
      .image(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h * 0.75), 'tex-estrella')
      .setScale(Phaser.Math.FloatBetween(0.5, 1.5))
      .setAlpha(Phaser.Math.FloatBetween(0.25, 0.9))
      .setDepth(1);
  }

  // La misma rambla que la cuarta capa de la partida: el menú y el fin
  // de partida tienen que verse como el mismo lugar que el juego.
  scene.add
    .tileSprite(0, h - VISTA.margenSuelo - 260, w, 300, 'tex-costa')
    .setOrigin(0, 0)
    .setDepth(2)
    .setAlpha(0.8);

  if (op.piso !== false) {
    scene.add
      .tileSprite(0, h - VISTA.margenSuelo + 40, w, 180, 'tex-suelo')
      .setOrigin(0, 0)
      .setDepth(3);
  }

  if (op.guirnalda !== false) {
    scene.add
      .image(w / 2, 0, 'guirnalda')
      .setDisplaySize(w + 40, 86)
      .setOrigin(0.5, 0)
      .setDepth(4);
  }
}
