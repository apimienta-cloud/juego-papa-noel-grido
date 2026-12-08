import Phaser from 'phaser';
import { VUELO, HITBOX, VISTA } from '../config/config.js';
import { getEfectosReducidos } from '../services/storage.js';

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
/**
 * Colores de las bochas de la estela.
 *
 * Es una paleta fija y no la de la skin: con cinco jetpacks distintos
 * habría que reconstruir el emisor en cada cambio de skin, y estos
 * sabores (crema, frutilla, dulce de leche, chocolate) se leen bien
 * sobre el cielo de noche en todos los casos.
 */
const BOCHAS_ESTELA = [0xfff3d6, 0xf79aae, 0xe0a85a, 0xffffff];

export default class Player extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} [texturaMochila] clave de la skin elegida
   */
  constructor(scene, x, y, texturaMochila = 'mochilaClasica') {
    super(scene, x, y, 'pnVuelo');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 0.5);
    // 30% más chico que la primera versión (era 118x172), a pedido de
    // Grido: deja más aire arriba y abajo y se ve venir más cancha.
    this.setDisplaySize(83, 120);

    /** La mochila va detrás del personaje. La textura es la skin elegida. */
    this.mochila = scene.add
      .image(x, y, texturaMochila)
      .setOrigin(0.5, 0.5)
      .setDisplaySize(34, 51)
      .setDepth(this.depth - 1);

    // Guardamos la escala que deja `setDisplaySize` para poder multiplicarla
    // en el pulso de empuje sin perder el tamaño correcto.
    this.escalaMochilaBase = this.mochila.scaleX;
    this.escalaEmpuje = 1;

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

    /** @type {boolean} con el escudo de frío puesto, un choque no mata. */
    this.escudado = false;

    /**
     * Qué tan derretido está, de 0 a 1. Lo setea la escena cada frame con
     * la barra de calor.
     */
    this.calor = 0;

    this.crearEstela(scene);
    this.crearAura(scene);
    this.crearSudor(scene);
  }

  /**
   * Transpiración.
   *
   * El personaje es el render oficial de Grido y no se tiñe ni se deforma:
   * el manual de marca no lo permite y además quedaría feo. Así que el
   * aviso de "te estás derritiendo" se cuenta con lo que sí es nuestro —
   * las gotas, el chorro de frío que se apaga y la mochila que se calienta.
   */
  crearSudor(scene) {
    if (getEfectosReducidos()) return;

    this.sudor = scene.add.particles(0, 0, 'tex-gota', {
      speedY: { min: 120, max: 260 },
      speedX: { min: -140, max: -40 },
      scale: { start: 0.9, end: 0.5 },
      alpha: { start: 0.95, end: 0 },
      lifespan: { min: 320, max: 560 },
      frequency: 200,
      quantity: 1,
      emitting: false,
    });
    this.sudor.setDepth(21);
  }

  /**
   * @param {number} fraccion 0 = freezer lleno de hielo, 1 = derretido
   */
  setCalor(fraccion) {
    this.calor = Phaser.Math.Clamp(fraccion, 0, 1);
  }

  /**
   * Aura del escudo de frío. Se crea apagada y se prende con `setEscudo`.
   * Es un sprite aparte y no un tinte sobre el personaje porque el render
   * de marca no se toca.
   */
  crearAura(scene) {
    this.aura = scene.add
      .image(this.x, this.y, 'tex-brillo')
      .setDisplaySize(210, 210)
      .setTint(0x5ab4f0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(18);
  }

  /** @param {boolean} activo */
  setEscudo(activo) {
    this.escudado = activo;
    if (!this.aura) return;
    this.scene.tweens.killTweensOf(this.aura);
    if (activo) {
      this.aura.setAlpha(0.5);
      this.pulsoAura = this.scene.tweens.add({
        targets: this.aura,
        alpha: 0.22,
        duration: 480,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    } else {
      this.pulsoAura?.stop();
      this.aura.setAlpha(0);
    }
  }

  /**
   * Las bochas que escupe el jetpack mientras empujás.
   *
   * Salen para abajo y para atrás, que es de donde vendría el empuje si
   * esto fuera física de verdad. Nada de fuego: son dos cucuruchos.
   *
   * No llevan blend ADD como la estela de copos que había antes. El ADD
   * hace que todo tienda al blanco, y acá el color del helado es
   * justamente lo que hay que ver.
   */
  crearEstela(scene) {
    // Con efectos reducidos no hay estela. Es la fuente de partículas más
    // constante del juego, así que es lo primero que conviene sacar.
    if (getEfectosReducidos()) return;

    this.estela = scene.add.particles(0, 0, 'tex-bocha', {
      speedY: { min: 170, max: 330 },
      speedX: { min: -230, max: -90 },
      gravityY: 420,
      scale: { start: 0.62, end: 0.18 },
      alpha: { start: 1, end: 0.15 },
      rotate: { min: -180, max: 180 },
      tint: BOCHAS_ESTELA,
      lifespan: { min: 300, max: 620 },
      frequency: 34,
      quantity: 2,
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
    this.actualizarEmpuje();
    this.actualizarCalor();

    if (this.estela) {
      // Cuanto más caliente está el jetpack, menos helado le queda para
      // escupir. Es el mismo dato que la barra, contado con el chorro.
      this.estela.emitting = this.empujando && this.calor < 0.98;
      const rad = Phaser.Math.DegToRad(this.angle);
      // +24: la punta de las galletas, de donde tienen que salir.
      this.estela.setPosition(
        this.mochila.x - Math.cos(rad) * 4,
        this.mochila.y + Math.cos(rad) * 24,
      );
    }
  }

  /**
   * La mochila se hincha un toque mientras empuja.
   *
   * Es poco, 6%, y justamente por eso funciona: da respuesta táctil al
   * toque sin que el sprite "salte" cada vez que apretás.
   */
  actualizarEmpuje() {
    const objetivo = this.empujando ? 1.06 : 1;
    this.escalaEmpuje = Phaser.Math.Linear(this.escalaEmpuje ?? 1, objetivo, 0.22);
    this.mochila.setScale(this.escalaMochilaBase * this.escalaEmpuje);
  }

  /** Gotas y mochila caliente según la barra de calor. */
  actualizarCalor() {
    const caliente = this.calor > 0.72;

    if (this.sudor) {
      this.sudor.emitting = caliente;
      this.sudor.frequency = Phaser.Math.Linear(220, 70, this.calor);
      this.sudor.setPosition(this.x + 10, this.y - 52);
    }

    // La mochila es pieza nuestra, así que esta sí se puede teñir: pasa de
    // blanca a un rojo apagado a medida que pierde la pelea contra el calor.
    //
    // Redondeado a 32 pasos: esto corre a 60 fps y `setTint` marca el
    // sprite como sucio aunque el color haya cambiado en un valor que no
    // se ve. Con 32 pasos la transición sigue siendo pareja a ojo.
    const t = Phaser.Math.Clamp((this.calor - 0.55) / 0.45, 0, 1);
    const paso = Math.round(t * 31);
    if (paso !== this.pasoTinte) {
      this.pasoTinte = paso;
      const u = paso / 31;
      this.mochila.setTint(
        Phaser.Display.Color.GetColor(255, Math.round(255 - 110 * u), Math.round(255 - 130 * u)),
      );
    }
  }

  sincronizarMochila() {
    if (this.aura && this.escudado) this.aura.setPosition(this.x, this.y);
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
    if (this.sudor) this.sudor.emitting = false;
    this.setEscudo(false);
    this.scene.tweens.add({ targets: this, angle: -140, duration: 900 });
  }

  destroy(fromScene) {
    this.pulsoAura?.stop();
    this.mochila?.destroy();
    this.aura?.destroy();
    this.estela?.destroy();
    this.sudor?.destroy();
    super.destroy(fromScene);
  }
}
