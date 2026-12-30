import Phaser from 'phaser';
import { VUELO, HITBOX, VISTA } from '../config/config.js';
import { GRAVEDAD_SUELO, CRECIMIENTO } from '../config/vehiculos.js';
import { getEfectosReducidos } from '../services/storage.js';

/**
 * El repartidor de Grido con la mochila-freezer.
 *
 * El vuelo normal es tipo jetpack: mientras mantenés apretado, la mochila
 * empuja hacia arriba; cuando soltás, la gravedad gana. La inercia es a
 * propósito alta — que cueste frenar es lo que hace que esquivar se
 * sienta un logro.
 *
 * Las cuatro poses son dibujos del diseñador y ya traen la mochila de
 * cucuruchos puesta, así que la mochila suelta —la pieza aparte que iba
 * detrás del sprite— quedó escondida en el estado normal. Sigue existiendo
 * porque es la que lleva el chorro de bochas y el tinte de calor, y
 * porque alcanza con volver a mostrarla si algún día el personaje llega
 * sin mochila dibujada.
 *
 * Las skins pasaron de ser cinco mochilas a ser cinco personajes: cada
 * una nombra su pose de vuelo en `skin.personaje`. Mientras el diseñador
 * no entregue los otros cuatro recoloreos, las cinco caen en `pnVuelo` y
 * se ven iguales; el día que lleguen, entran solos.
 *
 * Además de volar, sabe **transformarse**: con un vehículo puesto
 * (`setVehiculo`) cambia el dibujo y, lo que importa de verdad, cambia
 * qué hace el dedo. Toda la lógica de los cinco controles vive acá, en
 * un método por control; la escena sólo avisa cuándo empieza y cuándo
 * termina la transformación.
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

/**
 * Tamaño del personaje sin transformar, en píxeles de pantalla.
 *
 * Era 83x120 cuando el repartidor estaba parado. El dibujo nuevo lo
 * muestra volando de costado, que es bastante más ancho que alto, así
 * que estos números son los que dejan la misma superficie de antes:
 * la hitbox pasó de 51x74 a 60x64 y el juego se siente igual.
 */
const ANCHO_NORMAL = 97;
const ALTO_NORMAL = 103;

/** Tamaño de la pose de choque, que es horizontal: el repartidor cae. */
const ANCHO_CHOQUE = 150;
const ALTO_CHOQUE = 80;

/** Tamaño de la mochila sin transformar. */
const ANCHO_MOCHILA = 34;
const ALTO_MOCHILA = 51;

export default class Player extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {import('../services/skins.js').Skin} [skin] la skin elegida
   */
  constructor(scene, x, y, skin) {
    super(scene, x, y, 'pnVuelo');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    /**
     * La pose de vuelo de esta skin, para poder volver a ella al perder
     * un vehículo. Si el recoloreo todavía no existe cae en `pnVuelo`,
     * que es el que seguro está.
     */
    this.texturaPersonaje =
      skin?.personaje && scene.textures.exists(skin.personaje)
        ? skin.personaje
        : 'pnVuelo';
    /** La mochila suelta de esta skin. Hoy no se ve; ver el comentario de arriba. */
    this.texturaMochila = skin?.textura ?? 'mochilaClasica';

    this.setTexture(this.texturaPersonaje);
    this.setOrigin(0.5, 0.5);
    // 30% más chico que la primera versión (era 118x172), a pedido de
    // Grido: deja más aire arriba y abajo y se ve venir más cancha.
    this.setDisplaySize(ANCHO_NORMAL, ALTO_NORMAL);

    /** La mochila va detrás del personaje. La textura es la skin elegida. */
    this.mochila = scene.add
      .image(x, y, this.texturaMochila)
      .setOrigin(0.5, 0.5)
      .setDisplaySize(ANCHO_MOCHILA, ALTO_MOCHILA)
      .setVisible(false)
      .setDepth(this.depth - 1);

    // Guardamos la escala que deja `setDisplaySize` para poder multiplicarla
    // en el pulso de empuje sin perder el tamaño correcto.
    this.escalaMochilaBase = this.mochila.scaleX;
    this.escalaEmpuje = 1;

    this.ajustarCuerpo();

    this.body.setGravityY(VUELO.gravedad);
    this.body.setAllowGravity(true);

    /** @type {boolean} si el jugador está manteniendo apretado */
    this.empujando = false;

    /**
     * Un toque sin soltar todavía. Los controles de impulso y de salto
     * necesitan el *flanco* (el momento exacto del toque) y no el estado
     * de "apretado": mantener el dedo no tiene que dar saltos infinitos.
     * La escena lo prende con `pulsar()` y `actualizar` lo consume.
     * @type {boolean}
     */
    this.pulsoPendiente = false;

    /** @type {boolean} se apaga al morir, para que deje de responder */
    this.vivo = true;

    this.setDepth(20);
    this.mochila.setDepth(19);

    /** @type {boolean} con el escudo de frío puesto, un choque no mata. */
    this.escudado = false;

    /**
     * Vehículo puesto, o null si va volando normal.
     * @type {import('../config/vehiculos.js').Vehiculo | null}
     */
    this.vehiculo = null;

    /** @type {string} jetpack | invertido | salto | impulso | auto */
    this.control = 'jetpack';

    /** Saltos que le quedan en el aire (vehículos de piso). */
    this.saltosRestantes = 0;
    this.enSuelo = false;

    /** Se prende en el frame en que toca el piso; lo consume la escena. */
    this.aterrizo = false;

    /** Cuánto creció la pelota de playa, de 1 a `CRECIMIENTO.maximo`. */
    this.crecimiento = 1;

    /**
     * Qué tan derretido está, de 0 a 1. Lo setea la escena cada frame con
     * la barra de calor.
     */
    this.calor = 0;

    this.crearEstela(scene);
    this.crearAura(scene);
    this.crearSudor(scene);
  }

  // ------------------------------------------------------------------
  // Cuerpo y tamaño
  // ------------------------------------------------------------------

  /**
   * Recalcula la hitbox a partir del tamaño que tiene el sprite ahora.
   *
   * Se llama en cada cambio de vehículo y cada vez que la pelota
   * crece. La hitbox es bastante más chica que el dibujo: los renders
   * tienen brazos, astas y aletas, y si cobráramos por ellos el juego se
   * sentiría injusto.
   */
  ajustarCuerpo() {
    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    const bw = this.displayWidth * HITBOX.jugador;
    const bh = this.displayHeight * HITBOX.jugador;
    body.setSize(bw / this.scaleX, bh / this.scaleY);
    body.setOffset(
      (this.width - bw / this.scaleX) / 2,
      (this.height - bh / this.scaleY) / 2,
    );
  }

  /** Altura a la que se apoya un vehículo de piso. */
  yPiso() {
    return this.scene.scale.height - VISTA.margenSuelo - this.displayHeight * 0.42;
  }

  // ------------------------------------------------------------------
  // Transformaciones
  // ------------------------------------------------------------------

  /**
   * Se pone un vehículo.
   *
   * @param {import('../config/vehiculos.js').Vehiculo} def
   */
  setVehiculo(def) {
    // Primero se vuelve al aspecto normal. Importa cuando se cambia un
    // vehículo por otro sin pasar por el estado normal: sin esto, pasar
    // del cohete (que reemplaza al personaje) a la bolsa mágica (que sólo
    // cambia la mochila) dejaba puesto el dibujo del cohete y la mochila
    // escondida.
    this.restaurarAspecto();

    this.vehiculo = def;
    this.control = def.control;
    this.crecimiento = 1;
    this.saltosRestantes = def.saltos ?? 0;
    // Arranca "en el suelo" para los de piso, así el primer frame no
    // cuenta como aterrizaje y el carrito no tira su onda.
    this.enSuelo = !!def.suelo;
    this.aterrizo = false;
    this.pulsoPendiente = false;

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);

    if (def.modo === 'sprite') {
      this.setTexture(def.textura);
      this.setDisplaySize(def.ancho, def.alto);
      this.mochila.setVisible(false);
    } else if (def.modo === 'mochila') {
      // Hoy no lo usa ningún vehículo (ver `bolsa` en vehiculos.js), pero
      // el camino queda entero: un vehículo que sólo cambie la mochila
      // tiene que acordarse de volver a mostrarla.
      this.mochila.setVisible(true);
      this.mochila.setTexture(def.textura);
      this.mochila.setDisplaySize(def.ancho, def.alto);
      this.escalaMochilaBase = this.mochila.scaleX;
      this.mochila.setTint(0xffffff);
      this.pasoTinte = -1; // que el tinte de calor se vuelva a aplicar
    } else if (def.modo === 'aura') {
      this.setEscudo(true);
    }

    this.setAngle(0);
    this.ajustarCuerpo();

    body.setAccelerationY(0);
    body.setGravityY(def.suelo ? VUELO.gravedad * GRAVEDAD_SUELO : VUELO.gravedad);
    // El camión vuela solo: la gravedad molestaría.
    body.setAllowGravity(def.control !== 'auto');

    if (def.suelo) {
      this.y = this.yPiso();
      body.setVelocityY(0);
    }
  }

  /**
   * Deja el dibujo como el del personaje sin transformar.
   *
   * Es sólo lo visual: no toca la física ni el control. Se usa al perder
   * un vehículo y también al cambiar uno por otro.
   */
  restaurarAspecto() {
    if (this.vehiculo?.modo === 'aura') this.setEscudo(false);

    this.setTexture(this.texturaPersonaje);
    this.setDisplaySize(ANCHO_NORMAL, ALTO_NORMAL);
    this.setAngle(0);
    this.clearTint();

    // Sigue escondida: el personaje ya trae la mochila dibujada. Se le
    // deja la textura y el tamaño puestos igual, porque de su posición
    // cuelga el chorro de bochas y porque un `modo: 'mochila'` futuro
    // la encontraría lista.
    this.mochila
      .setVisible(false)
      .setTexture(this.texturaMochila)
      .setDisplaySize(ANCHO_MOCHILA, ALTO_MOCHILA);
    this.escalaMochilaBase = this.mochila.scaleX;
    this.pasoTinte = -1;

    this.ajustarCuerpo();
  }

  /** Vuelve al estado normal, dibujo y física. */
  quitarVehiculo() {
    this.restaurarAspecto();

    this.vehiculo = null;
    this.control = 'jetpack';
    this.saltosRestantes = 0;
    this.enSuelo = false;
    this.crecimiento = 1;

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setAllowGravity(true);
    body.setGravityY(VUELO.gravedad);
    body.setAccelerationY(0);
  }

  /** La pelota de playa se agranda con cada cucurucho que junta. */
  crecer() {
    const def = this.vehiculo;
    if (!def?.crece) return;
    this.crecimiento = Math.min(CRECIMIENTO.maximo, this.crecimiento + CRECIMIENTO.paso);
    this.setDisplaySize(def.ancho * this.crecimiento, def.alto * this.crecimiento);
    this.ajustarCuerpo();
  }

  /** Un toque. Lo llama la escena en el `pointerdown` y en la tecla. */
  pulsar() {
    if (this.vivo) this.pulsoPendiente = true;
  }

  /** ¿Aterrizó en este frame? Devuelve true una sola vez por aterrizaje. */
  consumirAterrizaje() {
    const a = this.aterrizo;
    this.aterrizo = false;
    return a;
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

  // ------------------------------------------------------------------
  // Loop
  // ------------------------------------------------------------------

  /**
   * @param {number} dt delta en segundos
   */
  actualizar(dt) {
    if (!this.vivo) {
      this.sincronizarMochila();
      return;
    }

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);

    switch (this.control) {
      case 'invertido':
        this.volarInvertido(body);
        break;
      case 'impulso':
        this.volarAImpulsos(body);
        break;
      case 'salto':
        this.correrYSaltar(body);
        break;
      case 'auto':
        this.volarSolo(body, dt);
        break;
      default:
        this.volarJetpack(body);
    }

    // El toque dura un frame: si no se limpia acá, el cohete impulsaría
    // para siempre y la patineta saltaría en cada frame del aire.
    this.pulsoPendiente = false;

    this.limitarVelocidad(body);
    this.limitarAlMundo(body);
    this.inclinar(body, dt);

    this.sincronizarMochila();
    this.actualizarEmpuje();
    this.actualizarCalor();
    this.actualizarEstela();
  }

  /** Control normal: mantener = subir. */
  volarJetpack(body) {
    body.setAccelerationY(this.empujando ? -VUELO.empuje : 0);
  }

  /**
   * Tabla de surf: al revés, que la ola manda.
   *
   * Soltando sube solo (el reno vuela), y mantener apretado lo hace
   * picar hacia abajo. Los dos números están elegidos contra la gravedad:
   * soltar tiene que *ganarle* a los 1500 de gravedad, si no el vehículo
   * se sentiría igual que el normal pero peor.
   */
  volarInvertido(body) {
    body.setAccelerationY(this.empujando ? VUELO.empuje * 0.45 : -VUELO.empuje * 0.75);
  }

  /** Cohete: cada toque es un empujón. Mantener no hace nada. */
  volarAImpulsos(body) {
    body.setAccelerationY(0);
    if (this.pulsoPendiente) body.setVelocityY(-540);
  }

  /**
   * Patineta, carrito y pelota: corren por el piso y saltan.
   *
   * El piso acá no es el "limiteAbajo" del vuelo sino `yPiso()`, que deja
   * al vehículo apoyado. Al tocarlo se recargan los saltos de aire.
   */
  correrYSaltar(body) {
    body.setAccelerationY(0);

    const piso = this.yPiso();

    if (this.y >= piso && body.velocity.y >= 0) {
      const veniaDelAire = !this.enSuelo;
      this.y = piso;
      body.setVelocityY(0);
      this.enSuelo = true;
      this.saltosRestantes = this.vehiculo?.saltos ?? 0;
      if (veniaDelAire) this.aterrizo = true;
    } else {
      this.enSuelo = false;
    }

    if (!this.pulsoPendiente) return;

    const fuerza = this.vehiculo?.salto ?? 800;
    if (this.enSuelo) {
      body.setVelocityY(-fuerza);
      this.enSuelo = false;
    } else if (this.saltosRestantes > 0) {
      // El salto de aire es un poco más corto que el de piso: así el
      // doble salto sirve para corregir, no para volar.
      this.saltosRestantes -= 1;
      body.setVelocityY(-fuerza * 0.86);
    }
  }

  /** Camión: va solo a una altura cómoda y el dedo no hace nada. */
  volarSolo(body, dt) {
    body.setAccelerationY(0);
    body.setVelocityY(0);

    const techo = VISTA.techo;
    const piso = this.scene.scale.height - VISTA.margenSuelo;
    const objetivo = techo + (piso - techo) * 0.36;
    this.y = Phaser.Math.Linear(this.y, objetivo, Math.min(1, dt * 3.4));
  }

  /**
   * Topes asimétricos de velocidad.
   *
   * `maxVelocity` de Arcade clampea el valor absoluto, o sea el mismo
   * tope para arriba y para abajo, y acá queremos que caiga más rápido de
   * lo que sube: eso es lo que le da peso al personaje.
   *
   * El tope de subida no corre para los vehículos de piso: su salto es un
   * empujón instantáneo de 500 a 800 px/s y clampearlo lo dejaría sin
   * altura para pasar una chimenea.
   */
  limitarVelocidad(body) {
    if (!this.vehiculo?.suelo && body.velocity.y < -VUELO.velMaxSubida) {
      body.setVelocityY(-VUELO.velMaxSubida);
    }
    if (body.velocity.y > VUELO.velMaxBajada) body.setVelocityY(VUELO.velMaxBajada);
  }

  /**
   * Techo y piso son paredes, no muerte: sólo matan los obstáculos.
   *
   * Poder rozar el suelo es una válvula de escape para el jugador nuevo,
   * y a la vez es peligroso porque ahí están las antenas y las chimeneas.
   */
  limitarAlMundo(body) {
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
  }

  /** Se inclina según hacia dónde va: lectura instantánea del estado. */
  inclinar(body, dt) {
    if (this.vehiculo?.rueda) {
      // La bola rueda. Sin esto parece una pelota pegada al piso.
      this.setAngle((this.angle + 300 * dt) % 360);
      return;
    }
    if (this.vehiculo?.suelo) {
      this.setAngle(0);
      return;
    }
    const t = Phaser.Math.Clamp(body.velocity.y / VUELO.velMaxBajada, -1, 1);
    this.setAngle(Phaser.Math.Linear(this.angle, t * VUELO.inclinacionMax, 0.18));
  }

  /** El chorro de bochas, cuando hay mochila que lo escupa. */
  actualizarEstela() {
    if (!this.estela) return;

    // Con un vehículo que reemplaza al personaje no hay mochila a la
    // vista, así que tampoco hay chorro.
    if (this.vehiculo?.modo === 'sprite') {
      this.estela.emitting = false;
      return;
    }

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

  /**
   * La mochila se hincha un toque mientras empuja.
   *
   * Es poco, 6%, y justamente por eso funciona: da respuesta táctil al
   * toque sin que el sprite "salte" cada vez que apretás.
   */
  actualizarEmpuje() {
    if (!this.mochila.visible) return;
    const objetivo = this.empujando ? 1.06 : 1;
    this.escalaEmpuje = Phaser.Math.Linear(this.escalaEmpuje ?? 1, objetivo, 0.22);
    this.mochila.setScale(this.escalaMochilaBase * this.escalaEmpuje);
  }

  /** Gotas y personaje caliente según la barra de calor. */
  actualizarCalor() {
    const caliente = this.calor > 0.72;

    if (this.sudor) {
      this.sudor.emitting = caliente;
      this.sudor.frequency = Phaser.Math.Linear(220, 70, this.calor);
      this.sudor.setPosition(this.x + 10, this.y - 52);
    }

    // El calor se tiñe de blanco a rojo apagado.
    //
    // Antes se teñía la mochila, que era la única pieza propia; ahora que
    // la mochila va dibujada dentro del personaje se tiñe el personaje
    // entero, que además se lee mejor: el repartidor se va poniendo
    // colorado, que es exactamente lo que le está pasando.
    //
    // Con un vehículo que reemplaza al personaje no se tiñe nada: un
    // camión Grido rojo sería un camión de otra marca.
    const destino = this.mochila.visible
      ? this.mochila
      : this.vehiculo?.modo === 'sprite'
        ? null
        : this;
    if (!destino) return;

    // Redondeado a 32 pasos: esto corre a 60 fps y `setTint` marca el
    // sprite como sucio aunque el color haya cambiado en un valor que no
    // se ve. Con 32 pasos la transición sigue siendo pareja a ojo.
    const t = Phaser.Math.Clamp((this.calor - 0.55) / 0.45, 0, 1);
    const paso = Math.round(t * 31);
    if (paso !== this.pasoTinte) {
      this.pasoTinte = paso;
      const u = paso / 31;
      destino.setTint(
        Phaser.Display.Color.GetColor(255, Math.round(255 - 110 * u), Math.round(255 - 130 * u)),
      );
    }
  }

  sincronizarMochila() {
    if (this.aura && this.escudado) this.aura.setPosition(this.x, this.y);

    // Se la sigue posicionando aunque esté escondida: de acá sale el
    // chorro de bochas, que es la punta de los cucuruchos dibujados en
    // la espalda del personaje y cae justo en el mismo lugar.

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

  /**
   * Posición desde donde salen las conservadoras: la mano del personaje.
   *
   * Es relativa al tamaño del sprite y no un número fijo, porque con un
   * vehículo puesto el personaje puede medir el doble.
   */
  manoX() {
    return this.x + this.displayWidth * 0.4;
  }

  manoY() {
    return this.y - this.displayHeight * 0.32;
  }

  /** Lo mata: deja de empujar, cambia de pose y cae. */
  morir() {
    if (!this.vivo) return;
    this.vivo = false;
    this.empujando = false;
    this.pulsoPendiente = false;

    // Si muere transformado hay que volver al personaje antes de poner la
    // pose de choque, o quedaría un camión con la hitbox de otra cosa.
    if (this.vehiculo) this.quitarVehiculo();

    this.setTexture('pnChoque');
    this.setDisplaySize(ANCHO_CHOQUE, ALTO_CHOQUE);
    this.clearTint();
    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setAllowGravity(true);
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
