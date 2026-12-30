/**
 * Las transformaciones del repartidor.
 *
 * Grido las pidió en el punto 5 del documento de ajustes: cada vehículo
 * tiene que *sentirse distinto con el mismo control principal de un
 * toque*, y no ser un cambio de ropa. Por eso lo que define a cada uno no
 * es el dibujo sino `control`: qué hace el dedo apoyado en la pantalla.
 *
 * Los cinco modos de control:
 *
 *   jetpack    mantener = subir. Es el control normal del juego.
 *   invertido  mantener = bajar, soltar = subir. Vuela solo.
 *   salto      corre por el piso; cada toque es un salto (`saltos` dice
 *              cuántos más tiene en el aire antes de volver a tocar).
 *   impulso    cada toque es un empujón hacia arriba; mantener no sirve.
 *   auto       vuela solo en línea; el dedo no hace nada.
 *
 * `modo` dice cómo se ve el cambio, que no es lo mismo que cómo se juega:
 *
 *   sprite   reemplaza al personaje por el dibujo del vehículo (que ya
 *            trae su propio repartidor adentro) y apaga la mochila;
 *   mochila  deja al personaje y le cambia la mochila;
 *   aura     deja todo y prende el aura de hielo que ya existía.
 *
 * Reglas comunes, del punto 9:
 *
 *   - un impacto rompe el vehículo y devuelve al repartidor al estado
 *     normal, **sin terminar la partida**;
 *   - después queda casi un segundo de gracia, para que el mismo
 *     obstáculo no lo mate en el frame siguiente;
 *   - con todos se tiene que poder seguir entregando.
 *
 * `duracion` está en segundos y es el techo: casi siempre se pierde antes
 * por un impacto. El documento pide 10 a 15.
 */

import { COLOR } from './brand.js';

/**
 * @typedef {Object} Vehiculo
 * @property {string} nombre        cómo se le dice al jugador
 * @property {string} control       jetpack | invertido | salto | impulso | auto
 * @property {'sprite'|'mochila'|'aura'} modo  cómo se ve el cambio
 * @property {number} duracion      segundos
 * @property {string} textura       clave de la textura (también el ícono del HUD)
 * @property {string} color         color del indicador y del cartel
 * @property {number} [ancho]       ancho del sprite en pantalla
 * @property {number} [alto]        alto del sprite en pantalla
 * @property {boolean} [suelo]      corre por el piso en vez de volar
 * @property {number} [saltos]      saltos extra en el aire (modo salto)
 * @property {number} [salto]       fuerza del salto, px/s
 * @property {boolean} [atraviesa]  los obstáculos no le hacen nada
 * @property {boolean} [autoEntrega] entrega solo al pasar por una sucursal
 * @property {boolean} [iman]       atrae los cucuruchos dorados
 * @property {number} [multiplicador] multiplica los puntos de entrega
 * @property {boolean} [ondaAlCaer] al aterrizar limpia obstáculos cerca
 * @property {boolean} [crece]      se agranda al juntar coleccionables
 * @property {boolean} [rueda]      el sprite gira mientras avanza
 * @property {number} [velocidad]   multiplicador de la velocidad del mundo
 */

/** @type {Record<string, Vehiculo>} */
export const VEHICULOS = {
  // El más poderoso y por eso el que menos dura. Entrega solo: es puro
  // puntaje mientras está activo.
  camion: {
    nombre: 'Camión Grido',
    control: 'auto',
    modo: 'sprite',
    duracion: 10,
    textura: 'tex-veh-camion',
    color: COLOR.dorado,
    ancho: 183,
    alto: 109,
    atraviesa: true,
    autoEntrega: true,
    velocidad: 1.75,
  },

  // El control al revés es el truco: hay que desaprender el juego por
  // trece segundos. Es el que más se comenta cuando lo agarrás, y ahora
  // además tiene excusa: la ola es la que lleva la tabla.
  tabla: {
    nombre: 'Tabla de surf',
    control: 'invertido',
    modo: 'sprite',
    duracion: 13,
    textura: 'tex-veh-tabla',
    color: COLOR.rojo,
    ancho: 180,
    alto: 119,
  },

  // No vuela: corre. Cambia el juego de "esquivar en el aire" a
  // "saltar lo que viene", que es otro juego con el mismo dedo.
  patineta: {
    nombre: 'Patineta',
    control: 'salto',
    modo: 'sprite',
    duracion: 13,
    textura: 'tex-veh-patineta',
    color: COLOR.verde,
    ancho: 136,
    alto: 91,
    suelo: true,
    saltos: 1,
    salto: 1180,
  },

  // Pesado y lento, pero cada aterrizaje limpia lo que tenga cerca.
  // Premia caer a propósito en vez de quedarse arriba.
  carrito: {
    nombre: 'Carrito heladero',
    control: 'salto',
    modo: 'sprite',
    duracion: 12,
    textura: 'tex-veh-carrito',
    color: COLOR.azulClaro,
    ancho: 102,
    alto: 135,
    suelo: true,
    saltos: 0,
    salto: 1150,
    ondaAlCaer: true,
  },

  // Atraviesa todo y crece con lo que junta. El riesgo es que crece la
  // hitbox junto con el dibujo.
  pelotaPlaya: {
    nombre: 'Pelota de playa',
    control: 'salto',
    modo: 'sprite',
    duracion: 12,
    textura: 'tex-veh-pelota',
    color: COLOR.celeste,
    ancho: 128,
    alto: 128,
    suelo: true,
    saltos: 0,
    salto: 620,
    atraviesa: true,
    crece: true,
    rueda: true,
  },

  // Impulsos sucesivos: no sirve mantener apretado, hay que tocar al
  // ritmo. Es el que más depende de la mano.
  cohete: {
    nombre: 'Cohete Grido',
    control: 'impulso',
    modo: 'sprite',
    duracion: 10,
    textura: 'tex-veh-cohete',
    color: COLOR.rojoSonrisa,
    ancho: 99,
    alto: 130,
    velocidad: 1.4,
  },

  // El único que no cambia el control: cambia la economía. Imán y
  // entregas al doble.
  // El dibujo que entregó el diseñador es el repartidor metido adentro
  // de la bolsa, no una bolsa suelta, así que es `sprite` y no `mochila`:
  // dibujar un repartidor completo colgando de la espalda de otro
  // repartidor completo daba exactamente lo que suena.
  bolsa: {
    nombre: 'Bolsa mágica',
    control: 'jetpack',
    modo: 'sprite',
    duracion: 14,
    textura: 'tex-veh-bolsa',
    color: COLOR.dorado,
    ancho: 108,
    alto: 131,
    iman: true,
    multiplicador: 2,
  },

  // El más largo y el más defensivo: aguanta un impacto y sigue. Es el
  // único que no cambia nada de cómo se juega.
  hielo: {
    nombre: 'Escudo de hielo',
    control: 'jetpack',
    modo: 'aura',
    duracion: 15,
    textura: 'tex-veh-hielo',
    color: COLOR.celeste,
  },
};

/** @type {string[]} */
export const IDS_VEHICULO = Object.keys(VEHICULOS);

/**
 * Cuánto dura la gracia después de perder el vehículo, en segundos.
 *
 * Sin esto, el mismo obstáculo que te rompió el vehículo te mata en el
 * frame siguiente y la transformación no habría servido de nada.
 */
export const GRACIA_TRAS_PERDER = 0.9;

/**
 * Radio en el que se limpian obstáculos al transformarse.
 *
 * El documento lo pide explícitamente: aparecer transformado encima de
 * una antena sería una muerte que el jugador no pudo evitar.
 */
export const RADIO_LIMPIEZA = 420;

/** Radio de la onda del carrito heladero al aterrizar. */
export const RADIO_ONDA = 300;

/**
 * Gravedad extra de los vehículos de piso.
 *
 * 1,6 veces la del vuelo: con la gravedad del vuelo el salto flotaba
 * demasiado (casi un segundo y medio en el aire, media pantalla de
 * distancia recorrida), y con el doble ni el salto más alto pasaba una
 * chimenea de 240 px. Las fuerzas de `salto` están calculadas contra
 * este número: si se cambia uno hay que recalcular los otros.
 */
export const GRAVEDAD_SUELO = 1.6;

/** Imán de la bolsa mágica. */
export const IMAN = { radio: 330, fuerza: 1100 };

/** Cuánto crece la pelota de playa por cucurucho, y hasta dónde. */
export const CRECIMIENTO = { paso: 0.035, maximo: 1.55 };

/** Segundos entre conservadoras doradas. Bajan al subir la dificultad. */
export const CADA_REGALO = { inicial: 13, final: 9 };
