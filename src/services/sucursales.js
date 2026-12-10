import datos from '../data/sucursales.json';
import { DEPARTAMENTOS } from '../config/texts.js';

/**
 * Acceso a la lista de sucursales.
 *
 * El JSON se importa (no se baja por red) para que una señal mala en el
 * webview de Instagram no pueda dejar la partida sin locales que repartir.
 * Para reemplazar la lista real: pisá src/data/sucursales.json y rebuildeá.
 */

/** @typedef {'ciudad'|'campo'|'playa'} Ambiente */
/** @typedef {{id:string,nombre:string,departamento:string,ambiente:Ambiente,direccion:string,lat:number,lng:number}} Sucursal */

/**
 * Orden fijo de las tres ambientaciones.
 *
 * Es el arco de la partida y no se baraja: se arranca en la ciudad, que es
 * donde la mayoría reconoce su barrio en los primeros segundos, se sale al
 * campo y se termina en la playa. Ir de lo conocido a lo lindo; al revés,
 * la última media hora transcurre en un descampado.
 *
 * @type {Ambiente[]}
 */
export const AMBIENTES = ['ciudad', 'campo', 'playa'];

/** @type {Sucursal[]} */
export const SUCURSALES = Array.isArray(datos.sucursales) ? datos.sucursales : [];

/** Total de locales a abastecer en un recorrido completo. */
export const TOTAL_SUCURSALES = SUCURSALES.length;

/** Sucursales agrupadas por ambiente y, dentro, por departamento. */
const POR_AMBIENTE = SUCURSALES.reduce((mapa, s) => {
  const amb = AMBIENTES.includes(s.ambiente) ? s.ambiente : 'campo';
  ((mapa[amb] ||= {})[s.departamento] ||= []).push(s);
  return mapa;
}, /** @type {Record<string, Record<string, Sucursal[]>>} */ ({}));

/** Departamentos que efectivamente tienen al menos una sucursal cargada. */
export const DEPTOS_CON_SUCURSAL = DEPARTAMENTOS.filter((d) =>
  SUCURSALES.some((s) => s.departamento === d),
);

/** Cuántas sucursales tiene cada ambiente, para la barra de progreso. */
export const POR_AMBIENTE_CUENTA = AMBIENTES.reduce((mapa, amb) => {
  mapa[amb] = SUCURSALES.filter((s) => s.ambiente === amb).length;
  return mapa;
}, /** @type {Record<string, number>} */ ({}));

/**
 * @param {Sucursal[]} arr
 * @param {() => number} aleatorio
 */
function barajar(arr, aleatorio) {
  const copia = [...arr];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Arma el recorrido de una partida: la vuelta entera al país.
 *
 * Un tramo es un par ambiente + departamento con todos sus locales. No hay
 * cuota ni corte: en una partida entran las {@link TOTAL_SUCURSALES}, que es
 * lo que pidió Grido ("dar la vuelta repartiendo por todas las sucursales").
 *
 * El orden de las tres ambientaciones es fijo; dentro de cada una, los
 * departamentos van barajados, y dentro de cada departamento, los locales
 * también. Así dos partidas no son idénticas pero el arco visual —ciudad,
 * campo, playa— es siempre el mismo.
 *
 * Un departamento puede aparecer en dos ambientes: Canelones tiene locales
 * de campo y de playa, y Maldonado casi todos de playa. Eso es a propósito;
 * la colección sigue contando por departamento.
 *
 * `desde` arranca el recorrido en el departamento que se le pida, salteando
 * lo anterior: es lo que usa el modo práctica, donde el jugador eligió a
 * dónde ir.
 *
 * @param {() => number} aleatorio función 0..1, inyectable para poder testear
 * @param {string} [desde] departamento con el que arrancar
 * @returns {{ambiente:Ambiente, departamento:string, sucursales:Sucursal[]}[]}
 */
export function armarRecorrido(aleatorio = Math.random, desde = '') {
  /** @type {{ambiente:Ambiente, departamento:string, sucursales:Sucursal[]}[]} */
  const tramos = [];

  for (const ambiente of AMBIENTES) {
    const deptos = Object.keys(POR_AMBIENTE[ambiente] ?? {});
    for (const departamento of barajar(deptos, aleatorio)) {
      tramos.push({
        ambiente,
        departamento,
        sucursales: barajar(POR_AMBIENTE[ambiente][departamento], aleatorio),
      });
    }
  }

  // Práctica: se empieza en el tramo del departamento pedido y se sigue
  // desde ahí. No se rota el recorrido (no tendría sentido volver a la
  // ciudad después de la playa): se juega lo que queda del país.
  if (desde) {
    const i = tramos.findIndex((t) => t.departamento === desde);
    if (i > 0) return tramos.slice(i);
  }

  return tramos;
}
