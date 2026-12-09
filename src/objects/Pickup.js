import Phaser from 'phaser';
import { HITBOX, PUNTOS, VISTA } from '../config/config.js';

/** Las cinco letras, en el orden en que hay que juntarlas. */
export const LETRAS_GRIDO = ['G', 'R', 'I', 'D', 'O'];

/**
 * Cosas que se agarran volando (punto 10 del documento de Grido).
 *
 *  'conito'   — cucurucho dorado, la moneda del juego;
 *  'helado'   — cucurucho de sabor; vale lo mismo que el dorado y está
 *               para que una formación no sea una fila de clones;
 *  'baston'   — bastón de caramelo; vale más y sale menos;
 *  'estrella' — estrella; vale todavía más;
 *  'letra'    — una letra de G-R-I-D-O, el premio gordo de la partida;
 *  'caja'     — caja que recarga stock de cucuruchos (no da puntos).
 *
 * Los pickups usan hitbox *más grande* que el sprite (al revés que los
 * obstáculos): agarrar algo por poco tiene que sentirse generoso.
 */
export const COLECCIONABLES = {
  conito: { puntos: PUNTOS.conitoDorado, escala: 1, textura: () => 'tex-conito-dorado' },
  helado: {
    puntos: PUNTOS.helado,
    escala: 1,
    textura: () => `tex-helado-${Phaser.Math.Between(0, 3)}`,
  },
  baston: { puntos: PUNTOS.baston, escala: 1, textura: () => 'tex-baston' },
  estrella: { puntos: PUNTOS.estrella, escala: 1.1, textura: () => 'tex-estrella-grande' },
  letra: {
    puntos: PUNTOS.letra,
    escala: 1.15,
    textura: (letra) => `tex-letra-${String(letra ?? 'g').toLowerCase()}`,
  },
  caja: { puntos: 0, escala: 1, textura: () => 'tex-caja-conos' },
};

export default class Pickup extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'tex-conito-dorado');
    this.setDepth(14);
  }

  /**
   * @param {keyof typeof COLECCIONABLES} tipo
   * @param {number} x
   * @param {number} [y] si no se pasa, se elige una altura al azar
   * @param {string} [dato] la letra, cuando el tipo es 'letra'
   */
  aparecer(tipo, x, y, dato) {
    const def = COLECCIONABLES[tipo] ?? COLECCIONABLES.conito;
    this.tipo = tipo;
    this.dato = dato;
    this.def = def;

    const alturaVista = this.scene.scale.height;
    const suelo = alturaVista - VISTA.margenSuelo;
    const alto = y ?? Phaser.Math.Between(VISTA.techo + 80, suelo - 140);

    this.enableBody(true, x, alto, true, true);
    this.setTexture(def.textura(dato));
    this.setActive(true).setVisible(true);
    this.setScale(def.escala);
    this.setAlpha(1);
    this.setAngle(0);

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setAllowGravity(false);
    const f = HITBOX.pickup;
    body.setSize(this.width * f, this.height * f);
    body.setOffset((this.width * (1 - f)) / 2, (this.height * (1 - f)) / 2);

    this.yBase = alto;
    this.fase = Math.random() * Math.PI * 2;
    return this;
  }

  avanzar(dt, velocidad, tiempo) {
    this.x -= velocidad * dt;
    this.y = this.yBase + Math.sin(tiempo * 3 + this.fase) * 8;

    // Las letras giran apenas: son el coleccionable que hay que ver desde
    // lejos y el movimiento es lo que las hace saltar a la vista.
    if (this.tipo === 'letra') {
      this.setAngle(Math.sin(tiempo * 2.2 + this.fase) * 11);
    }
  }

  afuera() {
    return this.x < -this.displayWidth;
  }

  /** Animación corta de "agarrado" y vuelta al pool. */
  recoger() {
    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.enable = false;
    this.scene.tweens.add({
      targets: this,
      scale: (this.def?.escala ?? 1) * 1.9,
      alpha: 0,
      duration: 180,
      ease: 'Quad.easeOut',
      onComplete: () => this.disableBody(true, true),
    });
  }

  guardar() {
    this.disableBody(true, true);
  }
}
