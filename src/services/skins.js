/**
 * Skins del repartidor.
 *
 * Eran variantes de la mochila-freezer, porque el personaje era un render
 * 3D de marca que no se podía tocar. Con el dibujo nuevo la mochila viene
 * puesta dentro del personaje, así que la skin pasó a ser el personaje
 * entero: `personaje` nombra la pose de vuelo de cada una.
 *
 * Los cuatro recoloreos (roja, verano, dorada, celeste) todavía no están
 * dibujados. Hasta que lleguen, `Player` no encuentra esas texturas y cae
 * en `pnVuelo`: las cinco se desbloquean y se eligen igual, pero se ven
 * iguales. El día que el diseñador los entregue alcanza con dejar
 * `pn-vuelo-roja.webp` y compañía en public/assets/ y sumarlos a
 * IMAGENES; acá no hay nada más que tocar.
 *
 * `textura` sigue siendo la mochila suelta de cada skin. Hoy sólo se usa
 * como ícono en la pantalla de selección.
 *
 * Se desbloquean con conitos dorados, salvo la celeste, que es un logro:
 * hay que completar los 19 departamentos.
 */

import { leer, guardar, getConitos, getDepartamentos } from './storage.js';
import { DEPARTAMENTOS } from '../config/texts.js';

const CLAVE_ELEGIDA = 'skin';
const CLAVE_COMPRADAS = 'skins-compradas';

/**
 * @typedef {Object} Skin
 * @property {string} id
 * @property {string} nombre
 * @property {string} personaje  clave de la pose de vuelo
 * @property {string} textura    clave de la mochila suelta (ícono)
 * @property {number} precio     en conitos dorados
 * @property {string} [logro]
 */

/** @type {Skin[]} */
export const SKINS = [
  {
    id: 'clasica',
    nombre: 'Clásica',
    personaje: 'pnVuelo',
    textura: 'mochilaClasica',
    precio: 0,
  },
  {
    id: 'roja',
    nombre: 'Roja',
    personaje: 'pnVueloRoja',
    textura: 'mochilaRoja',
    precio: 150,
  },
  {
    id: 'verano',
    nombre: 'Verano',
    personaje: 'pnVueloVerano',
    textura: 'mochilaVerano',
    precio: 300,
  },
  {
    id: 'dorada',
    nombre: 'Dorada',
    personaje: 'pnVueloDorada',
    textura: 'mochilaDorada',
    precio: 600,
  },
  {
    id: 'celeste',
    nombre: 'Celeste',
    personaje: 'pnVueloCeleste',
    textura: 'mochilaCeleste',
    precio: 0,
    logro: 'los19',
  },
];

export function getSkin(id) {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

/** ¿Están los 19 departamentos? */
export function logroLos19() {
  return new Set(getDepartamentos()).size >= DEPARTAMENTOS.length;
}

/** @returns {string[]} ids compradas (no incluye las gratis ni los logros) */
function compradas() {
  const v = leer(CLAVE_COMPRADAS, []);
  return Array.isArray(v) ? v : [];
}

/** @param {string} id */
export function estaDesbloqueada(id) {
  const skin = getSkin(id);
  if (skin.logro === 'los19') return logroLos19();
  if (skin.precio === 0) return true;
  return compradas().includes(id);
}

/**
 * Intenta comprar una skin.
 * @returns {{ok:boolean, motivo?:'ya'|'sinConitos'|'esLogro'}}
 */
export function comprar(id) {
  const skin = getSkin(id);
  if (estaDesbloqueada(id)) return { ok: false, motivo: 'ya' };
  if (skin.logro) return { ok: false, motivo: 'esLogro' };
  if (getConitos() < skin.precio) return { ok: false, motivo: 'sinConitos' };

  // El precio se descuenta del total de conitos acumulados.
  guardar('conitos', getConitos() - skin.precio);
  guardar(CLAVE_COMPRADAS, [...compradas(), id]);
  return { ok: true };
}

/** La skin elegida, cayendo a la clásica si la guardada ya no vale. */
export function getSkinElegida() {
  const id = leer(CLAVE_ELEGIDA, 'clasica');
  return estaDesbloqueada(id) ? getSkin(id) : SKINS[0];
}

/** @param {string} id @returns {boolean} si se pudo */
export function elegirSkin(id) {
  if (!estaDesbloqueada(id)) return false;
  guardar(CLAVE_ELEGIDA, id);
  return true;
}
