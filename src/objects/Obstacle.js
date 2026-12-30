import Phaser from 'phaser';
import { HITBOX, VISTA } from '../config/config.js';

/**
 * Catálogo de obstáculos: la nube y la lluvia. No hay más.
 *
 * Grido fue acortando esto en tres pasos. Primero "que lo malo sea
 * clima" —se fueron la antena, la chimenea, la gaviota, el dron, la
 * pelota, el coco, el globo, la cometa, la avioneta, los banderines y
 * el fuego artificial—. Después "que los únicos obstáculos sean las
 * nubes y la lluvia", y quedaron dos.
 *
 * Dos tipos es poco, y se nota: lo que antes daba variedad eran ocho
 * siluetas distintas y ahora tiene que darlo el lugar donde aparecen.
 * Por eso la nube usa casi toda la columna de aire (`banda` va de 0.06
 * a 0.82, antes de 0.12 a 0.62) y la lluvia cambia de largo en cada
 * aparición. Son las dos perillas que quedan.
 *
 * Lo que se fue —los movimientos de escalón, rebote y caída, y los
 * anclajes de suelo y de alto— está en el commit c1da122 si alguna vez
 * hace falta volver a sacarlo de ahí. Acá no queda código sin usar: un
 * `case` que nadie ejecuta se pudre sin que nadie se entere.
 *
 * `anclaje` dice de dónde cuelga cada uno:
 *   'aire'  — aparece a una altura al azar dentro de `banda`;
 *   'techo' — cuelga desde arriba hacia abajo, con largo al azar.
 *
 * `vel` es un multiplicador sobre la velocidad de scroll.
 */
export const TIPOS = {
  // La nube. Flota, va casi a la velocidad del mundo y puede aparecer
  // tan arriba como abajo: es el obstáculo que se esquiva eligiendo
  // altura.
  //
  // `banda` llega hasta 0.82 y no más: a 0.88 el hueco que queda entre
  // la panza de la nube y el piso es de 13 px y el repartidor no entra.
  // Los bordes los cuida igual el clamp de `aparecer`; esto es para que
  // las nubes no se amontonen todas contra ese tope.
  nube: {
    textura: 'tex-nube',
    anclaje: 'aire',
    vel: 0.95,
    banda: [0.06, 0.82],
    flota: 18,
  },

  // La lluvia. Cuelga del techo con un largo distinto cada vez, así que
  // no se esquiva de memoria: hay que mirar cuánto baja y pasar por
  // abajo. Nunca llega al piso, que es donde están las sucursales.
  lluvia: {
    textura: 'tex-lluvia',
    anclaje: 'techo',
    vel: 1.1,
    ancho: 96,
    altoMin: 260,
    altoMax: 460,
  },
};

/**
 * Cada cuánto sale cada tipo, en peso relativo.
 *
 * La lluvia va por debajo de 1 porque tapa media pantalla de alto: en
 * cantidad no es más difícil, es más monótona.
 */
const PESO = {
  nube: 1,
  lluvia: 0.8,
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
 * Los primeros doce segundos tienen que poder jugarse sin saber nada,
 * así que sale sólo la nube: viene de frente, despacio y entera, y se
 * entiende sin que nadie la explique. La lluvia entra después porque
 * pide lo contrario —bajar, no elegir carril— y es la única idea nueva
 * que queda para dar.
 *
 * @param {number} segundos
 */
export function tiposDisponibles(segundos) {
  if (segundos < 12) return ['nube'];
  return ['nube', 'lluvia'];
}

export default class Obstacle extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'tex-nube');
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

    if (def.anclaje === 'techo') {
      // Largo al azar: una cortina siempre igual se esquiva de memoria.
      this.setOrigin(0.5, 0);
      this.setDisplaySize(def.ancho, Phaser.Math.Between(def.altoMin, def.altoMax));
      this.y = VISTA.techo;
    } else {
      this.setOrigin(0.5, 0.5);
      const [min, max] = def.banda;
      const y = yForzada ?? Phaser.Math.Between(
        VISTA.techo + alturaVista * min * 0.5,
        suelo * max,
      );

      // `banda` son proporciones y no sabe cuánto mide el dibujo. En la
      // pantalla más baja que admite el juego (1150) la nube salía
      // centrada en 202, o sea con el borde de arriba en 142, y se
      // metía 18 px adentro del HUD. El clamp lo mide con el sprite ya
      // puesto, así que vale para cualquier alto y para cualquier
      // dibujo que venga después.
      const medio = this.displayHeight * 0.5;
      this.y = Phaser.Math.Clamp(y, VISTA.techo + medio, suelo - medio);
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
      const ritmo = this.def.ritmo ?? 2;
      this.y = this.yBase + Math.sin(tiempo * ritmo + this.fase) * this.def.flota;
    }
  }

  afuera() {
    return this.x < -this.displayWidth;
  }

  guardar() {
    this.disableBody(true, true);
  }
}
