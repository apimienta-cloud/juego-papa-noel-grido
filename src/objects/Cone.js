import Phaser from 'phaser';
import { LANZAMIENTO } from '../config/config.js';

/**
 * El cono que Papá Noel tira hacia abajo.
 *
 * Físicamente el cono conserva la inercia del personaje, así que en pantalla
 * cae casi vertical mientras el suelo se desplaza hacia la izquierda. El
 * resultado es que hay que soltarlo *antes* de estar encima del local: esa
 * anticipación es la curva de aprendizaje principal del juego.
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
    super(scene, x, y, 'cono');
    this.setDisplaySize(46, 53); // 112x128 original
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
    this.setDisplaySize(46, 53);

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
