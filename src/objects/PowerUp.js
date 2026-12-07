import Phaser from 'phaser';
import { HITBOX, VISTA } from '../config/config.js';

/** Los cuatro power-ups y su presentación. */
export const PU = {
  doble: { textura: 'tex-pu-doble', etiqueta: 'Cucurucho doble' },
  turbo: { textura: 'tex-pu-turbo', etiqueta: 'Turbo' },
  iman: { textura: 'tex-pu-iman', etiqueta: 'Imán' },
  escudo: { textura: 'tex-pu-escudo', etiqueta: 'Escudo de frío' },
};

export const TIPOS_PU = Object.keys(PU);

/**
 * Power-up flotando en el aire.
 *
 * Igual que los pickups, la hitbox es más grande que el sprite: pasar
 * cerca de un power-up y no agarrarlo es de las cosas que peor se sienten
 * en un runner.
 */
export default class PowerUp extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'tex-pu-doble');
    this.setDepth(15);
  }

  /**
   * @param {keyof PU} tipo
   * @param {number} x
   */
  aparecer(tipo, x) {
    this.tipo = tipo;

    const suelo = this.scene.scale.height - VISTA.margenSuelo;
    const y = Phaser.Math.Between(VISTA.techo + 110, suelo - 200);

    this.enableBody(true, x, y, true, true);
    this.setTexture(PU[tipo].textura);
    this.setActive(true).setVisible(true);
    this.setScale(1).setAlpha(1).setAngle(0);

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setAllowGravity(false);
    const f = HITBOX.pickup;
    body.setSize(this.width * f, this.height * f);
    body.setOffset((this.width * (1 - f)) / 2, (this.height * (1 - f)) / 2);

    this.yBase = y;
    this.fase = Math.random() * Math.PI * 2;

    // Late un poco para destacarse de los conitos dorados.
    this.scene.tweens.killTweensOf(this);
    this.latido = this.scene.tweens.add({
      targets: this,
      scale: 1.12,
      duration: 520,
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
      scale: 2.4,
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
