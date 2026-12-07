import Phaser from 'phaser';
import { HITBOX, VISTA } from '../config/config.js';

/**
 * Cosas que se agarran volando.
 *
 *  'conito'  — conito dorado, la moneda del juego;
 *  'caja'    — caja que recarga stock de conos.
 *
 * Los pickups usan hitbox *más grande* que el sprite (al revés que los
 * obstáculos): agarrar algo por poco tiene que sentirse generoso.
 */
export default class Pickup extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'tex-conito-dorado');
    this.setDepth(14);
  }

  /**
   * @param {'conito'|'caja'} tipo
   * @param {number} x
   * @param {number} [y] si no se pasa, se elige una altura al azar
   */
  aparecer(tipo, x, y) {
    this.tipo = tipo;

    const alturaVista = this.scene.scale.height;
    const suelo = alturaVista - VISTA.margenSuelo;
    const alto = y ?? Phaser.Math.Between(VISTA.techo + 80, suelo - 140);

    this.enableBody(true, x, alto, true, true);
    this.setTexture(tipo === 'caja' ? 'tex-caja-conos' : 'tex-conito-dorado');
    this.setActive(true).setVisible(true);
    this.setScale(1);
    this.setAlpha(1);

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
      scale: 1.9,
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
