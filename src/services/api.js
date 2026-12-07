/**
 * Cliente del backend.
 *
 * Todo el juego habla con el servidor sólo a través de este archivo. Si
 * mañana se migra de Apps Script a Supabase o a lo que sea, se reescribe
 * esto y no se toca ninguna escena.
 *
 * **El juego funciona sin backend.** Si `API.url` está vacía o el servidor
 * no contesta, todas las funciones devuelven `{ ok: false }` y las pantallas
 * que dependen del servidor (cupón, ranking) muestran un mensaje en vez de
 * romperse. Eso permite que el juego esté publicado y jugable antes de que
 * Grido tenga la planilla lista.
 */

import { API } from '../config/config.js';
import { leer, guardar } from './storage.js';

const CLAVE_DISPOSITIVO = 'dispositivo';

/** @returns {boolean} */
export function hayBackend() {
  return typeof API.url === 'string' && API.url.length > 0;
}

/**
 * Identificador del dispositivo.
 *
 * No identifica a una persona: es un número al azar que vive en el
 * localStorage de este navegador y sirve para dos cosas, ver cuántas
 * partidas vienen del mismo lugar y poner un freno al que spammea. Se borra
 * solo si el jugador limpia el navegador, y no se cruza con ningún dato
 * personal salvo que la persona complete el formulario.
 */
function dispositivo() {
  let id = leer(CLAVE_DISPOSITIVO, '');
  if (!id) {
    id = `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    guardar(CLAVE_DISPOSITIVO, id);
  }
  return id;
}

/**
 * POST al Web App.
 *
 * Ojo con el Content-Type: tiene que ser `text/plain`. Apps Script no
 * responde el preflight OPTIONS, así que un `application/json` dispara el
 * preflight del navegador y la llamada falla siempre. Con `text/plain` es
 * una "simple request" y pasa derecho; el backend parsea el JSON a mano.
 *
 * @param {string} accion
 * @param {object} datos
 * @returns {Promise<any>}
 */
async function postear(accion, datos = {}) {
  if (!hayBackend()) return { ok: false, error: 'sinBackend' };

  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), API.timeoutMs);

  try {
    const respuesta = await fetch(API.url, {
      method: 'POST',
      // Sin preflight. Ver el comentario de arriba antes de cambiarlo.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ accion, dispositivo: dispositivo(), ...datos }),
      redirect: 'follow',
      signal: corte.signal,
    });

    if (!respuesta.ok) return { ok: false, error: 'http', estado: respuesta.status };

    return await respuesta.json();
  } catch (err) {
    // Sin conexión, timeout, o el webview de Instagram bloqueando la llamada.
    return { ok: false, error: corte.signal.aborted ? 'timeout' : 'red' };
  } finally {
    clearTimeout(reloj);
  }
}

// ---------------------------------------------------------------------------
// Partida
// ---------------------------------------------------------------------------

/**
 * Pide el token con el que después se cierra la partida.
 * @returns {Promise<string>} el token, o '' si no hay backend
 */
export async function iniciarPartida() {
  const r = await postear('iniciarPartida');
  return r.ok && r.token ? r.token : '';
}

/**
 * Cierra la partida y, si vino alias, la mete en el ranking.
 *
 * @param {{token:string, puntaje:number, duracion:number, entregas:number,
 *          perfectas:number, departamentos:number, alias?:string,
 *          departamento?:string}} datos
 */
export async function terminarPartida(datos) {
  if (!datos.token) return { ok: false, error: 'sinToken' };
  return postear('terminarPartida', datos);
}

// ---------------------------------------------------------------------------
// Cupón
// ---------------------------------------------------------------------------

/**
 * Pide el cupón. El código lo genera **siempre** el servidor: acá no hay ni
 * puede haber lógica que lo arme, porque este archivo se lee con F12.
 *
 * @param {{vale:string, nombre:string, contacto:string, departamento:string,
 *          aceptaBases:boolean, aceptaComercial:boolean}} datos
 */
export async function pedirCupon(datos) {
  return postear('pedirCupon', datos);
}

// ---------------------------------------------------------------------------
// Ranking
// ---------------------------------------------------------------------------

/** @param {string} [alias] para que además devuelva tu puesto */
export async function getRanking(alias = '') {
  return postear('ranking', alias ? { alias } : {});
}
