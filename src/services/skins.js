/**
 * Skins de la mochila-freezer.
 *
 * Son variantes de la mochila y no del personaje a propósito: el Papá Noel
 * es un render 3D de marca, y teñirlo o modificarlo quedaría mal y además
 * rompería el manual de marca. La mochila, en cambio, es una pieza propia
 * de este juego, así que ahí sí podemos jugar.
 *
 * Se desbloquean con conitos dorados, salvo la celeste, que es un logro:
 * hay que completar los 19 departamentos.
 */

import { leer, guardar, getConitos, getDepartamentos } from './storage.js';
import { DEPARTAMENTOS } from '../config/texts.js';

const CLAVE_ELEGIDA = 'skin';
const CLAVE_COMPRADAS = 'skins-compradas';

/** @typedef {{id:string, nombre:string, textura:string, precio:number, logro?:string}} Skin */

/** @type {Skin[]} */
export const SKINS = [
  { id: 'clasica', nombre: 'Clásica', textura: 'mochilaClasica', precio: 0 },
  { id: 'roja', nombre: 'Roja', textura: 'mochilaRoja', precio: 150 },
  { id: 'verano', nombre: 'Verano', textura: 'mochilaVerano', precio: 300 },
  { id: 'dorada', nombre: 'Dorada', textura: 'mochilaDorada', precio: 600 },
  {
    id: 'celeste',
    nombre: 'Celeste',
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
