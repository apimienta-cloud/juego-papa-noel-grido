import Phaser from 'phaser';
import { HITBOX, VISTA } from '../config/config.js';

/**
 * Catálogo de obstáculos: tres nubes, una por cada clima. No hay más.
 *
 * Grido fue acortando esto en cuatro pasos. Primero "que lo malo sea
 * clima" —se fueron la antena, la chimenea, la gaviota, el dron, la
 * pelota, el coco, el globo, la cometa, la avioneta, los banderines y
 * el fuego artificial—. Después "que los únicos obstáculos sean las
 * nubes y la lluvia", y quedaron dos: la nube y una cortina de agua que
 * colgaba del techo. Ahora pidió tres nubes —una con lluvia, otra con
 * rayo, otra con nieve— y que la cortina no esté más.
 *
 * Eso tiene una consecuencia que conviene decir en voz alta: los tres
 * obstáculos son el mismo obstáculo. Misma silueta, misma velocidad,
 * mismo tamaño; lo único que cambia es qué les cuelga. La cortina era
 * la única pieza que pedía algo distinto del jugador —bajar, en vez de
 * elegir altura— y se fue. Así que la variedad de la partida ya no
 * puede venir de los tipos: tiene que venir de dónde aparecen, y por
 * eso existen los carriles de acá abajo.
 *
 * Lo que se fue —los movimientos de escalón, rebote y caída, los
 * anclajes de suelo y de alto, y el anclaje 'techo' con el que colgaba
 * la cortina— está en los commits c1da122 y 264ebcd si alguna vez hace
 * falta volver a sacarlo de ahí. Acá no queda código sin usar: un
 * `case` que nadie ejecuta se pudre sin que nadie se entere.
 *
 * `vel` es un multiplicador sobre la velocidad de scroll y `flota` es
 * cuánto sube y baja la nube respecto de su altura de aparición.
 */

/**
 * Lo que comparten las tres, que es casi todo.
 *
 * Está junto a propósito y no copiado tres veces: si alguien cambia la
 * velocidad de una sola, los tres obstáculos dejan de ser el mismo
 * obstáculo con distinta pintura y el jugador tiene que aprender tres
 * cosas donde el dibujo le promete una.
 */
const NUBE = {
  vel: 0.95,
  flota: 18,
};

export const TIPOS = {
  lluvia: { ...NUBE, textura: 'tex-nube-lluvia' },
  rayo: { ...NUBE, textura: 'tex-nube-rayo' },
  nieve: { ...NUBE, textura: 'tex-nube-nieve' },
};

/**
 * Las tres alturas a las que puede plantarse una nube, como proporción
 * de la columna de aire que va del techo del HUD al piso.
 *
 * El importante es `bajo`. Hasta ahora la altura salía de un sorteo
 * uniforme en una banda única, y el azar deja rachas: con cuatro nubes
 * altas seguidas el jugador descubre que pegado al piso no lo toca
 * nada, y a partir de ahí la partida es sostener el dedo abajo. Un
 * juego que se gana sin mirar no es difícil ni fácil, es aburrido.
 *
 * `bajo` llega a 1.0 y deja que el clamp de `aparecer` haga el resto:
 * la nube termina apoyada en el piso, no cerca del piso. Cerca del piso
 * deja un hueco de 70 u 80 px y el repartidor entra igual, que es
 * exactamente el agujero que había que tapar.
 *
 * `alto` arranca en 0.14 y no en 0 porque abajo de eso el clamp las
 * amontona a todas contra el techo del HUD: quedaban a la misma altura
 * y se notaba.
 */
export const CARRILES = {
  alto: [0.14, 0.30],
  medio: [0.38, 0.62],
  bajo: [0.86, 1.0],
};

/**
 * Sortea un tipo entre los candidatos.
 *
 * Sin pesos, y es a propósito: los tres son la misma nube con distinto
 * clima, así que no hay ninguno que sea más difícil ni más monótono que
 * otro. Si alguna vez entra un obstáculo que sí lo sea, acá es donde va
 * el peso.
 *
 * @param {string[]} candidatos
 * @returns {string}
 */
export function elegirTipo(candidatos) {
  return candidatos[Math.floor(Math.random() * candidatos.length)];
}

/**
 * Tipos disponibles según cuánto lleva la partida (en segundos).
 *
 * Los tres salen escalonados, pero que quede claro qué hace eso: no
 * sube la dificultad, porque los tres se esquivan igual. Lo único que
 * hace es que el cielo no muestre todo su repertorio en los primeros
 * diez segundos, así la partida larga tiene algo nuevo que mostrar a
 * los veinte y a los cuarenta y cinco.
 *
 * La lluvia va primera porque es la que cualquiera reconoce sin
 * pensarlo; el rayo y la nieve después.
 *
 * @param {number} segundos
 */
export function tiposDisponibles(segundos) {
  if (segundos < 20) return ['lluvia'];
  if (segundos < 45) return ['lluvia', 'rayo'];
  return ['lluvia', 'rayo', 'nieve'];
}

export default class Obstacle extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'tex-nube-lluvia');
    this.setDepth(12);
  }

  /**
   * @param {string} tipo clave de TIPOS
   * @param {number} x
   * @param {string} carril clave de CARRILES: a qué altura se planta
   */
  aparecer(tipo, x, carril) {
    const def = TIPOS[tipo];
    this.tipo = tipo;
    this.def = def;
    this.carril = carril;

    const suelo = this.scene.scale.height - VISTA.margenSuelo;
    const columna = suelo - VISTA.techo;

    this.enableBody(true, x, 0, true, true);
    this.setTexture(def.textura);
    this.setActive(true).setVisible(true);
    this.setAngle(0);
    this.setScale(1);
    this.setOrigin(0.5, 0.5);

    const [min, max] = CARRILES[carril] ?? CARRILES.medio;
    const y = VISTA.techo + columna * (min + Math.random() * (max - min));

    // Los carriles son proporciones y no saben cuánto mide el dibujo ni
    // cuánto va a mecerse. El clamp lo mide con el sprite ya puesto, así
    // que vale para cualquier alto de pantalla y para cualquier dibujo
    // que mande el diseñador después.
    //
    // Reservar `flota` en los dos extremos no es un detalle: sin eso la
    // nube de arriba se metía 18 px adentro del HUD en la pantalla más
    // baja que admite el juego, y la de abajo se hundiría otros 18 en el
    // pavimento. Con la reserva, el punto más bajo del vaivén de la
    // nube de abajo es exactamente el piso.
    const medio = this.displayHeight * 0.5 + def.flota;
    this.y = Phaser.Math.Clamp(y, VISTA.techo + medio, suelo - medio);

    this.yBase = this.y;
    this.fase = Math.random() * Math.PI * 2;

    const body = /** @type {Phaser.Physics.Arcade.Body} */ (this.body);
    body.setAllowGravity(false);

    // Hitbox más chico que el sprite: un poquito de perdón hace que
    // esquivar por poco se sienta como mérito y no como robo.
    //
    // El ancho perdona más que el alto —0.62 contra 0.78— y no es
    // capricho. El dibujo mide 230 de ancho, pero de la panza para
    // abajo sólo ocupa los 106 del medio: las dos esquinas de abajo son
    // aire. Un hitbox del ancho entero cobraría esos golpes, y morir
    // contra un pedazo de cielo es lo que más rápido hace cerrar un
    // juego. A lo ancho, además, el perdón casi no se nota: el
    // obstáculo entra de costado, así que lo que decide si chocás o no
    // es el perfil vertical.
    const fx = 0.62;
    const fy = HITBOX.obstaculo;
    body.setSize(this.width * fx, this.height * fy);
    body.setOffset((this.width * (1 - fx)) / 2, (this.height * (1 - fy)) / 2);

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
