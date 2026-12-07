import Phaser from 'phaser';
import { FUEGOS, VISTA } from '../config/config.js';
import { HEX } from '../config/brand.js';
import { audio } from '../services/audio.js';
import { getEfectosReducidos } from '../services/storage.js';

/**
 * Fuego artificial con aviso previo.
 *
 * Tres estados:
 *   aviso     — un cartelito parpadea en el borde derecho a la altura por
 *               donde va a pasar. El cohete todavía no existe.
 *   vuelo     — el cohete entra rápido desde la derecha. Te mata si lo tocás.
 *   explosion — estalla a mitad de pantalla; el fogonazo también mata,
 *               pero dura poco y se ve venir porque el cohete frena antes.
 *
 * El aviso no es un lujo: un obstáculo que entra más rápido que el scroll
 * y mata sin anunciarse se siente como trampa del juego, no como un error
 * del jugador. Por eso el cartelito dura 1,3 s, que alcanza para reaccionar
 * incluso con el pulgar ocupado.
 */
export default class Firework extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'tex-cohete');
    this.setDepth(17);
    this.estado = 'inactivo';
  }

  /** Arranca la secuencia a una altura al azar. */
  aparecer() {
    const alto = this.scene.scale.height;
    const suelo = alto - VISTA.margenSuelo;
    const y = Phaser.Math.Between(VISTA.techo + 90, suelo - 120);

    this.yVuelo = y;
    this.estado = 'aviso';
    this.t = 0;
    // Explota entre el 35 % y el 60 % del ancho: lo bastante adentro como
    // para que no se pueda ignorar, lo bastante lejos del jugador (que está
    // en x≈190) como para que se pueda esquivar.
    this.xExplosion = Phaser.Math.Between(
      this.scene.scale.width * 0.35,
      this.scene.scale.width * 0.6,
    );

    this.enableBody(true, this.scene.scale.width + 120, y, true, true);
    this.setTexture('tex-cohete');
    this.setVisible(false);
    this.setScale(1).setAlpha(1);

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setAllowGravity(false);
    body.enable = false; // durante el aviso no mata

    this.crearAviso(y);
    return this;
  }

  crearAviso(y) {
    const x = this.scene.scale.width - 46;
    this.aviso = this.scene.add
      .image(x, y, 'tex-aviso')
      .setDepth(60)
      .setScale(0.9);

    this.tweenAviso = this.scene.tweens.add({
      targets: this.aviso,
      alpha: 0.25,
      scale: 1.05,
      duration: 180,
      yoyo: true,
      repeat: -1,
    });
  }

  quitarAviso() {
    this.tweenAviso?.stop();
    this.aviso?.destroy();
    this.aviso = null;
    this.tweenAviso = null;
  }

  /**
   * @param {number} dt
   * @param {number} velocidad velocidad del mundo
   */
  avanzar(dt, velocidad) {
    this.t += dt;
    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);

    if (this.estado === 'aviso') {
      if (this.t >= FUEGOS.aviso) {
        this.estado = 'vuelo';
        this.quitarAviso();
        this.setVisible(true);
        body.enable = true;
        body.setSize(this.width * 0.7, this.height * 0.7);
        body.setOffset(this.width * 0.15, this.height * 0.15);
        audio.sfx('boton');
      }
      return;
    }

    if (this.estado === 'vuelo') {
      this.x -= (velocidad + FUEGOS.velocidad) * dt;
      if (this.x <= this.xExplosion) this.explotar();
      return;
    }

    if (this.estado === 'explosion') {
      this.x -= velocidad * dt;
      const p = Phaser.Math.Clamp(this.t / FUEGOS.duracionExplosion, 0, 1);
      // El fogonazo crece rápido y se apaga: es peligroso mientras se ve.
      this.setScale(0.4 + p * 2.2);
      this.setAlpha(1 - p * 0.85);
      if (p >= 1) this.estado = 'terminado';
    }
  }

  explotar() {
    this.estado = 'explosion';
    this.t = 0;

    this.setTexture('tex-brillo');
    this.setTint(HEX.dorado);
    this.setBlendMode(Phaser.BlendModes.ADD);
    this.setScale(0.4);

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setCircle(FUEGOS.radioExplosion / 2);
    body.setOffset(
      this.width / 2 - FUEGOS.radioExplosion / 2,
      this.height / 2 - FUEGOS.radioExplosion / 2,
    );

    audio.sfx('choque');
    this.scene.cameras.main.shake(140, 0.006);
    this.chispas();
  }

  /** Chispas de colores, que es lo que hace que parezca un fuego artificial. */
  chispas() {
    const colores = [HEX.dorado, HEX.rojo, HEX.celeste, HEX.verde, 0xffffff];
    const cuantas = getEfectosReducidos() ? 5 : 14;
    for (let i = 0; i < cuantas; i++) {
      const a = (i / cuantas) * Math.PI * 2 + Math.random() * 0.3;
      const d = 70 + Math.random() * 80;
      const chispa = this.scene.add
        .circle(this.x, this.y, 4 + Math.random() * 3, Phaser.Utils.Array.GetRandom(colores))
        .setDepth(18)
        .setBlendMode(Phaser.BlendModes.ADD);

      this.scene.tweens.add({
        targets: chispa,
        x: this.x + Math.cos(a) * d,
        y: this.y + Math.sin(a) * d,
        alpha: 0,
        scale: 0.2,
        duration: 420 + Math.random() * 260,
        ease: 'Quad.easeOut',
        onComplete: () => chispa.destroy(),
      });
    }
  }

  afuera() {
    return this.estado === 'terminado' || this.x < -200;
  }

  guardar() {
    this.quitarAviso();
    this.estado = 'inactivo';
    this.clearTint();
    this.setBlendMode(Phaser.BlendModes.NORMAL);
    this.setScale(1);
    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    // Volver de cuerpo circular a rectangular, para la próxima vez que
    // este objeto salga del pool como cohete.
    body?.setSize(this.width, this.height);
    this.disableBody(true, true);
  }
}
