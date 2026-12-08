import Phaser from 'phaser';
import { HITBOX, VISTA } from '../config/config.js';

/**
 * Catálogo de obstáculos.
 *
 * `anclaje` dice dónde aparece cada uno:
 *   'suelo' — sale del piso hacia arriba (antena, chimenea);
 *   'aire'  — aparece a una altura al azar dentro de `banda`.
 *
 * `vel` es un multiplicador sobre la velocidad de scroll: la gaviota viene
 * de frente y por eso se mueve más rápido que el mundo.
 *
 * Los fuegos artificiales con aviso previo quedan para la fase 2: necesitan
 * su propia máquina de estados (aviso → carga → explosión) y acá queríamos
 * primero el núcleo jugable.
 */
export const TIPOS = {
  antena: {
    textura: 'tex-antena',
    anclaje: 'suelo',
    vel: 1,
    alto: 330,
  },
  chimenea: {
    textura: 'tex-chimenea',
    anclaje: 'suelo',
    vel: 1,
    alto: 240,
  },
  globo: {
    textura: 'tex-globo',
    anclaje: 'aire',
    vel: 1.05,
    banda: [0.25, 0.8],
    flota: 26, // amplitud del vaivén vertical, en px
  },
  gaviota: {
    textura: 'tex-gaviota',
    anclaje: 'aire',
    vel: 1.45,
    banda: [0.12, 0.62],
    flota: 14,
  },
  nube: {
    textura: 'tex-nube',
    anclaje: 'aire',
    vel: 0.85,
    banda: [0.1, 0.5],
  },
};

/**
 * Cada cuánto sale cada tipo, en peso relativo.
 *
 * Grido pidió bajar globos y gaviotas entre 15% y 20% sin aflojar la
 * dificultad general. Con sorteo parejo cada tipo salía 1 de 5 (20%);
 * con estos pesos el globo y la gaviota bajan a ~16,4% y ese 7% se
 * reparte entre chimenea, antena y nube, que pasan a ~22,4%. Sale la
 * misma cantidad de obstáculos: cambia la mezcla.
 */
const PESO = {
  chimenea: 1,
  antena: 1,
  nube: 1,
  globo: 0.82,
  gaviota: 0.82,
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

/** Tipos disponibles según cuánto lleva la partida (en segundos). */
export function tiposDisponibles(segundos) {
  if (segundos < 12) return ['chimenea', 'globo'];
  if (segundos < 30) return ['chimenea', 'globo', 'antena', 'gaviota'];
  return ['chimenea', 'globo', 'antena', 'gaviota', 'nube'];
}

export default class Obstacle extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'tex-globo');
    this.setDepth(12);
  }

  /**
   * @param {string} tipo clave de TIPOS
   * @param {number} x
   */
  aparecer(tipo, x) {
    const def = TIPOS[tipo];
    this.tipo = tipo;
    this.def = def;

    const alturaVista = this.scene.scale.height;
    const suelo = alturaVista - VISTA.margenSuelo;

    this.enableBody(true, x, 0, true, true);
    this.setTexture(def.textura);
    this.setActive(true).setVisible(true);
    this.setAngle(0);

    if (def.anclaje === 'suelo') {
      this.setOrigin(0.5, 1);
      this.y = suelo;
    } else {
      this.setOrigin(0.5, 0.5);
      const [min, max] = def.banda;
      this.y = Phaser.Math.Between(
        VISTA.techo + alturaVista * min * 0.5,
        suelo * max,
      );
    }

    this.yBase = this.y;
    this.fase = Math.random() * Math.PI * 2;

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
    if (this.def.flota) {
      this.y = this.yBase + Math.sin(tiempo * 2 + this.fase) * this.def.flota;
    }
  }

  afuera() {
    return this.x < -this.displayWidth;
  }

  guardar() {
    this.disableBody(true, true);
  }
}
