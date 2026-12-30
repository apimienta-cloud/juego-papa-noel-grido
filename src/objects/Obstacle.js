import Phaser from 'phaser';
import { HITBOX, VISTA } from '../config/config.js';

/**
 * Catálogo de obstáculos.
 *
 * **Todos son clima.** Grido lo pidió así: lo que amenaza una partida de
 * helado es el tiempo, no una antena ni una pelota de playa. Lo que
 * había antes —antena, chimenea, gaviota, dron, pelota, coco, globo,
 * cometa, avioneta, banderines— se fue, pero las mecánicas se quedaron:
 * cada uno de los de ahora hereda el lugar y el movimiento de uno de
 * aquellos, así que el juego se juega igual y se ve distinto.
 *
 * `anclaje` dice de dónde cuelga cada uno:
 *   'suelo' — sale del piso hacia arriba (remolino, ola);
 *   'techo' — cuelga desde arriba hacia abajo (el rayo);
 *   'aire'  — aparece a una altura al azar dentro de `banda`;
 *   'alto'  — entra por arriba de la pantalla (el granizo, que cae).
 *
 * `movimiento` dice qué hace mientras viene:
 *   (nada)    va derecho, con el vaivén de `flota` si lo tiene;
 *   'escalon' cambia de altura cada tanto y se queda ahí (centella);
 *   'rebota'  pica contra el piso (pedrisco);
 *   'cae'     cae con gravedad propia (granizo).
 *
 * `vel` es un multiplicador sobre la velocidad de scroll: la ráfaga
 * viene de frente y por eso se mueve más rápido que el mundo.
 */
export const TIPOS = {
  // --- los dos que salen del piso ---

  // Remolino de arena. Hereda el lugar de la antena: alto y angosto.
  //
  // Los de anclaje 'suelo' se dibujan al tamaño de la textura, así que
  // este `alto` es documentación — el número que manda está en el
  // dibujo, en Boot.js.
  remolino: {
    textura: 'tex-remolino',
    anclaje: 'suelo',
    vel: 1,
    alto: 300,
  },

  // Ola rompiendo. Hereda el lugar de la chimenea: más baja y más
  // ancha, se salta igual pero deja menos aire arriba.
  ola: {
    textura: 'tex-ola',
    anclaje: 'suelo',
    vel: 1,
    alto: 240,
  },

  // --- los del aire ---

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

  // Ráfaga de viento. Hereda el lugar de la gaviota: rápida, baja y de
  // frente.
  rafaga: {
    textura: 'tex-rafaga',
    anclaje: 'aire',
    vel: 1.45,
    banda: [0.12, 0.62],
    flota: 14,
  },

  // Bola de rayo. Hereda el lugar del dron: cambia de altura a saltos,
  // así que no alcanza con elegir un carril. Una bola eléctrica es lo
  // único del clima que puede aparecer de golpe en otro lado sin que se
  // sienta tramposo.
  centella: {
    textura: 'tex-centella',
    anclaje: 'aire',
    vel: 1.15,
    banda: [0.14, 0.76],
    movimiento: 'escalon',
  },

  // Piedra de granizo sola. Hereda el lugar de la pelota de playa: pica
  // contra el piso, y es el único obstáculo que ocupa el suelo y el aire
  // alternadamente.
  pedrisco: {
    textura: 'tex-pedrisco',
    anclaje: 'aire',
    vel: 1.1,
    banda: [0.25, 0.55],
    movimiento: 'rebota',
  },

  // --- el que cuelga y el que cae ---

  // Cuelga desde el borde de arriba: es el único con anclaje 'techo' y
  // se esquiva por abajo y rápido.
  rayo: {
    textura: 'tex-rayo',
    anclaje: 'techo',
    vel: 1.1,
    ancho: 78,
    altoMin: 260,
    altoMax: 460,
  },

  // Racimo de granizo que cae girando. Se comió al coco, que hacía
  // exactamente lo mismo: dos cosas que caen de arriba con la misma
  // física no son dos obstáculos, son uno con dos dibujos. Se queda el
  // granizo porque es clima; el coco no lo era.
  granizo: {
    textura: 'tex-granizo',
    anclaje: 'alto',
    vel: 1,
    movimiento: 'cae',
    gira: 90,
  },
};


/** Gravedad de los que caen o rebotan, en px/s². */
const GRAVEDAD = 1500;

/** Velocidad con la que el pedrisco sale del piso: lo deja picar ~260 px. */
const REBOTE = 880;

/**
 * Cada cuánto sale cada tipo, en peso relativo.
 *
 * Grido pidió bajar las rápidas de frente entre 15% y 20% sin aflojar
 * la dificultad general, así que la ráfaga va por debajo de 1. El rayo
 * y el granizo van bajos por otro motivo: uno tapa media pantalla de
 * alto y el otro cae encima, y en cantidad cansan.
 */
const PESO = {
  ola: 1,
  remolino: 1,
  tormenta: 1,
  rayo: 0.8,
  // El granizo se comió al coco, así que sube de 0.7 a 0.9: la cantidad
  // de cosas que caen de arriba tiene que quedar igual que antes.
  granizo: 0.9,
  rafaga: 0.82,
  centella: 0.9,
  pedrisco: 0.85,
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
  if (segundos < 12) return ['ola', 'tormenta'];
  if (segundos < 24) return ['ola', 'tormenta', 'remolino', 'rafaga'];
  if (segundos < 38) {
    return ['ola', 'tormenta', 'remolino', 'rafaga', 'granizo', 'pedrisco'];
  }
  if (segundos < 55) {
    return [
      'ola', 'tormenta', 'remolino', 'rafaga', 'granizo',
      'pedrisco', 'centella', 'rayo',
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
      // Largo al azar: un rayo siempre igual se esquiva de memoria.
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
   * hacia ahí. Los escalones son lo que lo hace distinto de la
   * tormenta — un vaivén se anticipa, un escalón hay que verlo.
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
