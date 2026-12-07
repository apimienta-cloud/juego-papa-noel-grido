import Phaser from 'phaser';
import { VUELO, HITBOX, VISTA } from '../config/config.js';

/**
 * Papá Noel con la mochila-freezer.
 *
 * El vuelo es tipo jetpack: mientras mantenés apretado, la mochila empuja
 * hacia arriba; cuando soltás, la gravedad gana. La inercia es a propósito
 * alta — que cueste frenar es lo que hace que esquivar se sienta un logro.
 *
 * El personaje es el render oficial de Grido. La mochila es una pieza
 * aparte dibujada por código: va detrás del sprite y lo sigue cada frame,
 * así se puede reemplazar por el render definitivo sin tocar la física.
 */
export default class Player extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   */
  constructor(scene, x, y) {
    super(scene, x, y, 'pnVuelo');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 0.5);
    this.setDisplaySize(118, 172); // 219x320 original, escalado a ~172 de alto

    /** La mochila va detrás del personaje. */
    this.mochila = scene.add
      .image(x, y, 'mochila')
      .setOrigin(0.5, 0.5)
      .setDisplaySize(42, 63)
      .setDepth(this.depth - 1);

    // Hitbox bastante más chica que el sprite: el render tiene brazos y
    // piernas abiertas y si cobráramos por ellos el juego se sentiría injusto.
    const bw = this.displayWidth * HITBOX.jugador;
    const bh = this.displayHeight * HITBOX.jugador;
    this.body.setSize(bw / this.scaleX, bh / this.scaleY);
    this.body.setOffset(
      (this.width - bw / this.scaleX) / 2,
      (this.height - bh / this.scaleY) / 2,
    );

    this.body.setGravityY(VUELO.gravedad);
    this.body.setAllowGravity(true);

    /** @type {boolean} si el jugador está manteniendo apretado */
    this.empujando = false;

    /** @type {boolean} se apaga al morir, para que deje de responder */
    this.vivo = true;

    this.setDepth(20);
    this.mochila.setDepth(19);

    this.crearEstela(scene);
  }

  /** Chorro de aire frío que sale de la mochila mientras empujás. */
  crearEstela(scene) {
    this.estela = scene.add.particles(0, 0, 'copo', {
      speedY: { min: 90, max: 240 },
      speedX: { min: -70, max: 30 },
      scale: { start: 0.75, end: 0 },
      alpha: { start: 0.85, end: 0 },
      lifespan: { min: 260, max: 520 },
      frequency: 28,
      quantity: 2,
      blendMode: 'ADD',
      emitting: false,
    });
    this.estela.setDepth(18);
  }

  /**
   * @param {number} dt delta en segundos
   */
  actualizar(dt) {
    if (!this.vivo) {
      this.sincronizarMochila();
      return;
    }

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);

    body.setAccelerationY(this.empujando ? -VUELO.empuje : 0);

    // Topes asimétricos de velocidad. `maxVelocity` de Arcade clampea el
    // valor absoluto, o sea el mismo tope para arriba y para abajo, y acá
    // queremos que caiga más rápido de lo que sube: eso es lo que le da
    // peso al personaje.
    if (body.velocity.y < -VUELO.velMaxSubida) body.setVelocityY(-VUELO.velMaxSubida);
    if (body.velocity.y > VUELO.velMaxBajada) body.setVelocityY(VUELO.velMaxBajada);

    // Techo y piso son paredes, no muerte: sólo matan los obstáculos.
    // Poder rozar el suelo es una válvula de escape para el jugador nuevo,
    // y a la vez es peligroso porque ahí están las antenas y las chimeneas.
    const suelo = this.scene.scale.height - VISTA.margenSuelo;
    const limiteAbajo = suelo - this.displayHeight * 0.35;
    const limiteArriba = VISTA.techo + this.displayHeight * 0.35;

    if (this.y < limiteArriba) {
      this.y = limiteArriba;
      if (body.velocity.y < 0) body.setVelocityY(0);
    }
    if (this.y > limiteAbajo) {
      this.y = limiteAbajo;
      if (body.velocity.y > 0) body.setVelocityY(0);
    }

    // Se inclina según hacia dónde va: lectura instantánea del estado.
    const t = Phaser.Math.Clamp(body.velocity.y / VUELO.velMaxBajada, -1, 1);
    this.setAngle(Phaser.Math.Linear(this.angle, t * VUELO.inclinacionMax, 0.18));

    this.sincronizarMochila();

    if (this.estela) {
      this.estela.emitting = this.empujando;
      const rad = Phaser.Math.DegToRad(this.angle);
      this.estela.setPosition(
        this.mochila.x - Math.cos(rad) * 4,
        this.mochila.y + Math.cos(rad) * 32,
      );
    }
  }

  sincronizarMochila() {
    // La mochila cuelga un poco atrás y abajo del centro del personaje,
    // rotando con él.
    const rad = Phaser.Math.DegToRad(this.angle);
    const dx = -34;
    const dy = 10;
    this.mochila.setPosition(
      this.x + dx * Math.cos(rad) - dy * Math.sin(rad),
      this.y + dx * Math.sin(rad) + dy * Math.cos(rad),
    );
    this.mochila.setAngle(this.angle);
  }

  /** Posición desde donde salen los conos: la mano del personaje. */
  manoX() {
    return this.x + 34;
  }

  manoY() {
    return this.y - 38;
  }

  /** Lo mata: deja de empujar, cambia de pose y cae. */
  morir() {
    if (!this.vivo) return;
    this.vivo = false;
    this.empujando = false;
    this.setTexture('pnChoque');
    this.setDisplaySize(104, 172);
    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setAccelerationY(0);
    body.setVelocity(-60, -260); // rebote hacia atrás y arriba
    body.setGravityY(VUELO.gravedad * 1.4);
    if (this.estela) this.estela.emitting = false;
    this.scene.tweens.add({ targets: this, angle: -140, duration: 900 });
  }

  destroy(fromScene) {
    this.mochila?.destroy();
    this.estela?.destroy();
    super.destroy(fromScene);
  }
}
