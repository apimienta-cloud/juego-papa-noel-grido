import Phaser from 'phaser';
import { COLOR, estilo } from '../config/brand.js';

/**
 * Botón táctil.
 *
 * Alto mínimo de 64 px lógicos (~48 px reales en un celular común), que es
 * el piso recomendado para un objetivo táctil. El área sensible es más
 * grande que el dibujo, porque errarle a un botón en un juego casual es
 * motivo suficiente para cerrar la pestaña.
 */
export default class Boton extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} texto
   * @param {() => void} alTocar
   * @param {{ancho?:number, alto?:number, fondo?:string, color?:string, tamano?:number}} [op]
   */
  constructor(scene, x, y, texto, alTocar, op = {}) {
    super(scene, x, y);

    const ancho = op.ancho ?? 300;
    const alto = op.alto ?? 76;
    const fondo = op.fondo ?? COLOR.dorado;
    const color = op.color ?? COLOR.noche;
    const tamano = op.tamano ?? 30;

    const sombra = scene.add
      .rectangle(0, 6, ancho, alto, 0x000000, 0.35)
      .setOrigin(0.5);

    const caja = scene.add
      .rectangle(0, 0, ancho, alto, parseInt(fondo.slice(1), 16))
      .setOrigin(0.5);
    caja.setStrokeStyle(0);

    const etiqueta = scene.add
      .text(0, 0, texto, estilo(tamano, color))
      .setOrigin(0.5);

    this.add([sombra, caja, etiqueta]);
    this.caja = caja;
    this.etiqueta = etiqueta;

    // Zona sensible con 16 px de margen extra en cada lado.
    this.setSize(ancho + 32, alto + 32);
    this.setInteractive({ useHandCursor: true });

    this.on('pointerdown', () => {
      scene.tweens.add({ targets: this, scale: 0.95, duration: 70, yoyo: true });
    });
    this.on('pointerup', () => alTocar());

    scene.add.existing(this);
  }

  /** @param {boolean} activo */
  setActivo(activo) {
    this.setAlpha(activo ? 1 : 0.45);
    if (activo) this.setInteractive({ useHandCursor: true });
    else this.disableInteractive();
    return this;
  }
}

/** Botón secundario, de texto, sin caja. */
export function botonTexto(scene, x, y, texto, alTocar, tamano = 22) {
  const t = scene.add
    .text(x, y, texto, estilo(tamano, COLOR.blanco, { fontStyle: '400' }))
    .setOrigin(0.5)
    .setPadding(18, 14, 18, 14)
    .setInteractive({ useHandCursor: true });

  t.on('pointerup', alTocar);
  t.on('pointerover', () => t.setColor(COLOR.dorado));
  t.on('pointerout', () => t.setColor(COLOR.blanco));
  return t;
}
