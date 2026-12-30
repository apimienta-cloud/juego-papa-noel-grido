import Phaser from 'phaser';
import { HITBOX, VISTA } from '../config/config.js';

/**
 * Catálogo de obstáculos.
 *
 * `anclaje` dice de dónde cuelga cada uno:
 *   'suelo' — sale del piso hacia arriba (antena, chimenea);
 *   'techo' — cuelga desde arriba hacia abajo (banderines, rayo);
 *   'aire'  — aparece a una altura al azar dentro de `banda`;
 *   'alto'  — entra por arriba de la pantalla (el coco y el granizo,
 *             que caen).
 *
 * `movimiento` dice qué hace mientras viene:
 *   (nada)    va derecho, con el vaivén de `flota` si lo tiene;
 *   'escalon' cambia de altura cada tanto y se queda ahí (dron);
 *   'rebota'  pica contra el piso (pelota de playa);
 *   'cae'     cae con gravedad propia (coco).
 *
 * `vel` es un multiplicador sobre la velocidad de scroll: la gaviota y la
 * avioneta vienen de frente y por eso se mueven más rápido que el mundo.
 *
 * `aviso` marca los que entran demasiado rápido como para verlos venir:
 * la escena les pone un triángulo en el borde derecho antes de soltarlos.
 */
export const TIPOS = {
  antena: {
    textura: 'tex-antena',
    anclaje: 'suelo',
    vel: 1,
    // 295 y no 330: el dibujo que entregó el diseñador es algo más ancho
    // que el que había, y se bajó el alto para que la silueta ocupara lo
    // mismo que antes. Los de anclaje 'suelo' se dibujan al tamaño de la
    // textura, así que este número es documentación: el que manda es el
    // de la caja en scripts/build_assets.py.
    alto: 295,
  },
  chimenea: {
    textura: 'tex-chimenea',
    anclaje: 'suelo',
    vel: 1,
    alto: 240,
  },
  gaviota: {
    textura: 'tex-gaviota',
    anclaje: 'aire',
    vel: 1.45,
    banda: [0.12, 0.62],
    flota: 14,
  },
  // --- el clima, que es el enemigo de un helado ---
  //
  // El globo dejó de ser obstáculo: un globo de playa no amenaza a
  // nadie, y lo que amenaza a una partida de helado es el tiempo. Ahora
  // pasa flotando de adorno (`spawnGlobo` en Game.js) y en su lugar
  // están la tormenta, el rayo y el granizo.

  // La nube de tormenta con el chaparrón colgando. Es la primera que
  // aparece: viene despacio, de frente y bien alta, así que se puede
  // leer sin saber nada del juego.
  tormenta: {
    textura: 'tex-tormenta',
    anclaje: 'aire',
    vel: 0.9,
    banda: [0.12, 0.62],
    flota: 18,
  },

  // Cuelga desde el borde de arriba, como los banderines, pero más
  // angosto y más largo: se esquiva por abajo y rápido.
  rayo: {
    textura: 'tex-rayo',
    anclaje: 'techo',
    vel: 1.1,
    ancho: 78,
    altoMin: 260,
    altoMax: 460,
  },

  // El frío que cae. Mismo movimiento que el coco y a propósito lo
  // contrario en lectura: claro, celeste y con brillo, para que entren
  // los dos seguidos sin que se confundan.
  granizo: {
    textura: 'tex-granizo',
    anclaje: 'alto',
    vel: 1,
    movimiento: 'cae',
    gira: 90,
  },

  // --- los del punto 4 del documento de Grido ---

  // Oscila mucho y despacio: hay que leerle el ritmo, no la posición.
  cometa: {
    textura: 'tex-cometa',
    anclaje: 'aire',
    vel: 1,
    banda: [0.2, 0.7],
    flota: 120,
    ritmo: 1.05,
  },

  // Cambia de altura a saltos, así que no alcanza con elegir un carril.
  dron: {
    textura: 'tex-dron',
    anclaje: 'aire',
    vel: 1.15,
    banda: [0.14, 0.76],
    movimiento: 'escalon',
  },

  // Pica contra el piso: es el único obstáculo que ocupa el suelo y el
  // aire alternadamente.
  pelota: {
    textura: 'tex-pelota',
    anclaje: 'aire',
    vel: 1.1,
    banda: [0.25, 0.55],
    movimiento: 'rebota',
  },

  // Rápida y de frente. Sin el aviso sería injusta.
  avioneta: {
    textura: 'tex-avioneta',
    anclaje: 'aire',
    vel: 2,
    banda: [0.12, 0.55],
    aviso: true,
  },

  // Cuelga desde arriba y obliga a bajar, que es lo contrario de lo que
  // pide todo el resto del juego.
  banderines: {
    textura: 'tex-banderines',
    anclaje: 'techo',
    vel: 1,
    ancho: 150,
    altoMin: 240,
    altoMax: 420,
  },

  // Cae girando. Es marrón y opaco y no se parece a la conservadora
  // dorada que da una transformación: si alguna vez se confunden, hay
  // que separarlos más todavía.
  coco: {
    textura: 'tex-coco',
    anclaje: 'alto',
    vel: 1,
    movimiento: 'cae',
    gira: 220, // grados por segundo
  },
};

/**
 * Segundos de aviso antes de soltar un obstáculo rápido.
 *
 * Un poco menos que el del fuego artificial (1,3 s), porque la avioneta
 * va en línea recta y a una altura fija: se esquiva con un movimiento,
 * no hay que calcular dónde va a explotar.
 */
export const AVISO_RAPIDO = 0.9;

/** Gravedad de los que caen o rebotan, en px/s². */
const GRAVEDAD = 1500;

/** Velocidad con la que la pelota sale del piso: la deja picar ~260 px. */
const REBOTE = 880;

/**
 * Cada cuánto sale cada tipo, en peso relativo.
 *
 * Grido pidió bajar globos y gaviotas entre 15% y 20% sin aflojar la
 * dificultad general, así que esos dos van por debajo de 1. La avioneta y
 * el coco van bajos por otro motivo: son los dos más agresivos (uno
 * viene al doble de velocidad, el otro aparece arriba y cae encima), y
 * en cantidad cansan.
 */
const PESO = {
  chimenea: 1,
  antena: 1,
  tormenta: 1,
  rayo: 0.8,
  granizo: 0.7,
  gaviota: 0.82,
  cometa: 0.9,
  dron: 0.9,
  pelota: 0.85,
  banderines: 0.8,
  avioneta: 0.5,
  coco: 0.6,
};

/**
 * Sortea un tipo respetando `PESO`.
 *
 * @param {string[]} candidatos
 * @returns {string}
 */
export function elegirTipo(candidatos) {
  let total = 0;
  for (const t of candidatos) total += PESO[t] ?? 1;

  let r = Math.random() * total;
  for (const t of candidatos) {
    r -= PESO[t] ?? 1;
    if (r <= 0) return t;
  }
  return candidatos[candidatos.length - 1];
}

/**
 * Tipos disponibles según cuánto lleva la partida (en segundos).
 *
 * El vocabulario se abre de a poco: los primeros doce segundos tienen que
 * poder jugarse sin saber nada, y cada tramo agrega una idea nueva —
 * primero altura, después movimiento, después los que piden anticipar.
 */
export function tiposDisponibles(segundos) {
  if (segundos < 12) return ['chimenea', 'tormenta'];
  if (segundos < 24) return ['chimenea', 'tormenta', 'antena', 'gaviota'];
  if (segundos < 38) {
    return ['chimenea', 'tormenta', 'antena', 'gaviota', 'granizo', 'cometa', 'pelota'];
  }
  if (segundos < 55) {
    return [
      'chimenea', 'tormenta', 'antena', 'gaviota', 'granizo',
      'cometa', 'pelota', 'dron', 'banderines', 'rayo',
    ];
  }
  return Object.keys(TIPOS);
}

export default class Obstacle extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'tex-tormenta');
    this.setDepth(12);
  }

  /**
   * @param {string} tipo clave de TIPOS
   * @param {number} x
   * @param {number} [yForzada] altura fija, para los patrones
   */
  aparecer(tipo, x, yForzada) {
    const def = TIPOS[tipo];
    this.tipo = tipo;
    this.def = def;

    const alturaVista = this.scene.scale.height;
    const suelo = alturaVista - VISTA.margenSuelo;

    this.enableBody(true, x, 0, true, true);
    this.setTexture(def.textura);
    this.setActive(true).setVisible(true);
    this.setAngle(0);
    this.setScale(1);
    this.vy = 0;

    if (def.anclaje === 'suelo') {
      this.setOrigin(0.5, 1);
      this.y = suelo;
    } else if (def.anclaje === 'techo') {
      // Largo al azar: unos banderines siempre iguales se esquivan de memoria.
      this.setOrigin(0.5, 0);
      this.setDisplaySize(def.ancho, Phaser.Math.Between(def.altoMin, def.altoMax));
      this.y = VISTA.techo;
    } else if (def.anclaje === 'alto') {
      this.setOrigin(0.5, 0.5);
      this.y = VISTA.techo - 80;
    } else {
      this.setOrigin(0.5, 0.5);
      const [min, max] = def.banda;
      this.y = yForzada ?? Phaser.Math.Between(
        VISTA.techo + alturaVista * min * 0.5,
        suelo * max,
      );
    }

    this.yBase = this.y;
    this.fase = Math.random() * Math.PI * 2;
    this.tPaso = 0;
    this.yObjetivo = this.y;

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setAllowGravity(false);

    // Hitbox más chica que el sprite: un poquito de perdón hace que
    // esquivar por poco se sienta como mérito y no como robo.
    const f = HITBOX.obstaculo;
    body.setSize(this.width * f, this.height * f);
    body.setOffset((this.width * (1 - f)) / 2, (this.height * (1 - f)) / 2);

    return this;
  }

  /**
   * @param {number} dt delta en segundos
   * @param {number} velocidad px/s del mundo
   * @param {number} tiempo tiempo total de la partida, para el vaivén
   */
  avanzar(dt, velocidad, tiempo) {
    this.x -= velocidad * this.def.vel * dt;

    switch (this.def.movimiento) {
      case 'escalon':
        this.moverAEscalones(dt);
        break;
      case 'rebota':
        this.rebotar(dt);
        break;
      case 'cae':
        this.caer(dt);
        break;
      default:
        if (this.def.flota) {
          const ritmo = this.def.ritmo ?? 2;
          this.y = this.yBase + Math.sin(tiempo * ritmo + this.fase) * this.def.flota;
        }
    }
  }

  /**
   * Dron: cada tanto elige una altura nueva dentro de su banda y se va
   * hacia ahí. Los escalones son lo que lo hace distinto del globo —
   * un vaivén se anticipa, un escalón hay que verlo.
   */
  moverAEscalones(dt) {
    this.tPaso -= dt;
    if (this.tPaso <= 0) {
      this.tPaso = Phaser.Math.FloatBetween(0.7, 1.3);
      const alturaVista = this.scene.scale.height;
      const suelo = alturaVista - VISTA.margenSuelo;
      const [min, max] = this.def.banda;
      this.yObjetivo = Phaser.Math.Between(
        VISTA.techo + alturaVista * min * 0.5,
        suelo * max,
      );
    }
    this.y = Phaser.Math.Linear(this.y, this.yObjetivo, Math.min(1, dt * 3.2));
  }

  /** Pelota de playa: pica contra el piso y vuelve a subir siempre igual. */
  rebotar(dt) {
    this.vy += GRAVEDAD * dt;
    this.y += this.vy * dt;

    const piso = this.scene.scale.height - VISTA.margenSuelo - this.displayHeight * 0.5;
    if (this.y >= piso) {
      this.y = piso;
      this.vy = -REBOTE;
    }
  }

  /** Regalo: cae girando y se pierde abajo. */
  caer(dt) {
    this.vy += GRAVEDAD * 0.6 * dt;
    this.y += this.vy * dt;
    if (this.def.gira) this.setAngle(this.angle + this.def.gira * dt);
  }

  afuera() {
    // Los que caen salen por abajo antes de salir por la izquierda.
    return this.x < -this.displayWidth || this.y > this.scene.scale.height + 120;
  }

  guardar() {
    this.disableBody(true, true);
  }
}
