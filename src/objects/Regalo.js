import Phaser from 'phaser';
import { HITBOX, VISTA } from '../config/config.js';

/**
 * Caja de regalo dorada: el objeto que activa una transformación.
 *
 * Es lo que pidió Grido en el punto 9: una sola caja, dorada, que da un
 * vehículo al azar. Antes había cuatro power-ups distintos y había que
 * aprenderse cuál era cuál; ahora el objeto es siempre el mismo y la
 * sorpresa está en lo que te toca, que es bastante más gracioso y además
 * se explica solo.
 *
 * Igual que los pickups, la hitbox es más grande que el sprite: pasar
 * cerca de un regalo y no agarrarlo es de las cosas que peor se sienten
 * en un runner.
 */
export default class Regalo extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'tex-regalo');
    this.setDepth(15);
  }

  /** @param {number} x */
  aparecer(x) {
    const suelo = this.scene.scale.height - VISTA.margenSuelo;
    const y = Phaser.Math.Between(VISTA.techo + 110, suelo - 200);

    this.enableBody(true, x, y, true, true);
    this.setActive(true).setVisible(true);
    this.setScale(1).setAlpha(1).setAngle(0);

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setAllowGravity(false);
    const f = HITBOX.pickup;
    body.setSize(this.width * f, this.height * f);
    body.setOffset((this.width * (1 - f)) / 2, (this.height * (1 - f)) / 2);

    this.yBase = y;
    this.fase = Math.random() * Math.PI * 2;

    // Late y se balancea: tiene que verse venir desde lejos y no
    // confundirse con un cucurucho dorado, que es chico y quieto.
    this.scene.tweens.killTweensOf(this);
    this.latido = this.scene.tweens.add({
      targets: this,
      scale: 1.14,
      angle: 8,
      duration: 560,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    return this;
  }

  avanzar(dt, velocidad, tiempo) {
    this.x -= velocidad * dt;
    this.y = this.yBase + Math.sin(tiempo * 2.2 + this.fase) * 14;
  }

  afuera() {
    return this.x < -this.displayWidth;
  }

  recoger() {
    this.latido?.stop();
    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.enable = false;
    this.scene.tweens.add({
      targets: this,
      scale: 2.6,
      alpha: 0,
      duration: 240,
      ease: 'Quad.easeOut',
      onComplete: () => this.disableBody(true, true),
    });
  }

  guardar() {
    this.latido?.stop();
    this.disableBody(true, true);
  }
}
