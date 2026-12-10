import Phaser from 'phaser';
import { LANZAMIENTO } from '../config/config.js';

/**
 * La conservadora Grido que el repartidor suelta sobre el local.
 *
 * Físicamente conserva la inercia del personaje, así que en pantalla cae
 * casi vertical mientras el suelo se desplaza hacia la izquierda. El
 * resultado es que hay que soltarla *antes* de estar encima del local: esa
 * anticipación es la curva de aprendizaje principal del juego.
 *
 * La clase se sigue llamando `Cone` porque es el nombre que usan el pool
 * y las colisiones en toda la escena; lo que cambió es qué se tira.
 *
 * Se maneja con un pool (`scene.physics.add.group({ classType: Cone })`)
 * para no crear y destruir objetos en caliente, que en gama media se nota.
 */
export default class Cone extends Phaser.Physics.Arcade.Image {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   */
  constructor(scene, x, y) {
    super(scene, x, y, 'conservadora');
    // 128x112 original: la conservadora es más ancha que alta.
    this.setDisplaySize(52, 46);
    this.setDepth(16);
    /** @type {boolean} ya se resolvió el impacto de este cono */
    this.resuelto = false;
  }

  /** Lo pone en vuelo desde la mano del personaje. */
  lanzar(x, y) {
    this.enableBody(true, x, y, true, true);
    this.resuelto = false;
    this.setActive(true).setVisible(true);
    this.setAngle(0);
    this.setAlpha(1);
    this.setDisplaySize(52, 46);

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setAllowGravity(true);
    body.setGravityY(LANZAMIENTO.gravedad);
    body.setVelocity(LANZAMIENTO.impulsoX, LANZAMIENTO.impulsoY);
    body.setAngularVelocity(LANZAMIENTO.giro);
  }

  /** Lo saca de juego y lo devuelve al pool. */
  guardar() {
    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body?.setAngularVelocity(0);
    this.disableBody(true, true);
  }
}
