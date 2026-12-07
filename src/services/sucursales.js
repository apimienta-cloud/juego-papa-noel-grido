import datos from '../data/sucursales.json';
import { DEPARTAMENTOS } from '../config/texts.js';

/**
 * Acceso a la lista de sucursales.
 *
 * El JSON se importa (no se baja por red) para que una señal mala en el
 * webview de Instagram no pueda dejar la partida sin locales que repartir.
 * Para reemplazar la lista real: pisá src/data/sucursales.json y rebuildeá.
 */

/** @typedef {{id:string,nombre:string,departamento:string,direccion:string,lat:number,lng:number}} Sucursal */

/** @type {Sucursal[]} */
export const SUCURSALES = Array.isArray(datos.sucursales) ? datos.sucursales : [];

/** Sucursales agrupadas por departamento. */
const PORDEPTO = SUCURSALES.reduce((mapa, s) => {
  (mapa[s.departamento] ||= []).push(s);
  return mapa;
}, /** @type {Record<string, Sucursal[]>} */ ({}));

/** Departamentos que efectivamente tienen al menos una sucursal cargada. */
export const DEPTOS_CON_SUCURSAL = DEPARTAMENTOS.filter((d) => PORDEPTO[d]?.length);

/**
 * Arma el recorrido de una partida: una secuencia de departamentos, cada uno
 * con sus locales barajados.
 *
 * Arranca siempre en Montevideo (es donde más gente va a reconocer su barrio
 * en los primeros segundos, que es cuando decidís si seguís jugando) y de ahí
 * sale al interior en orden aleatorio.
 *
 * @param {() => number} aleatorio función 0..1, inyectable para poder testear
 * @returns {{departamento:string, sucursales:Sucursal[]}[]}
 */
export function armarRecorrido(aleatorio = Math.random) {
  const barajar = (arr) => {
    const copia = [...arr];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(aleatorio() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  };

  const primero = DEPTOS_CON_SUCURSAL.includes('Montevideo') ? ['Montevideo'] : [];
  const resto = barajar(DEPTOS_CON_SUCURSAL.filter((d) => !primero.includes(d)));

  return [...primero, ...resto].map((departamento) => ({
    departamento,
    sucursales: barajar(PORDEPTO[departamento]),
  }));
}
