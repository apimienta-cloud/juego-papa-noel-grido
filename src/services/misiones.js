/**
 * Misiones diarias.
 *
 * Tres por día, iguales para todo el mundo (se eligen con una semilla
 * derivada de la fecha, no al azar por jugador), y se reinician a la
 * medianoche de Uruguay. Que sean las mismas para todos importa porque
 * la gente las comenta entre sí, y porque si fueran aleatorias por
 * dispositivo no habría forma de comunicarlas en redes.
 *
 * Todo vive en localStorage: no hay cuenta de usuario y no hace falta.
 */

import { leer, guardar, sumarConitos } from './storage.js';

const CLAVE = 'misiones';

/**
 * Catálogo. `modo` dice cómo se acumula el progreso:
 *   'suma' — se van sumando a lo largo del día (varias partidas);
 *   'max'  — vale el mejor valor de una sola partida.
 */
const CATALOGO = [
  { id: 'perfectas', modo: 'suma', metrica: 'perfectas', metas: [5, 8, 12], texto: (n) => `Hacé ${n} entregas perfectas` },
  { id: 'entregas', modo: 'suma', metrica: 'entregas', metas: [15, 25, 40], texto: (n) => `Entregá ${n} conservadoras` },
  { id: 'deptos', modo: 'suma', metrica: 'departamentos', metas: [3, 5, 8], texto: (n) => `Visitá ${n} departamentos` },
  { id: 'combo', modo: 'max', metrica: 'comboMax', metas: [4, 5, 6], texto: (n) => `Llegá a combo x${n}` },
  { id: 'conitos', modo: 'suma', metrica: 'conitos', metas: [25, 40, 60], texto: (n) => `Juntá ${n} cucuruchos dorados` },
  { id: 'puntaje', modo: 'max', metrica: 'puntaje', metas: [1500, 2500, 4000], texto: (n) => `Hacé ${n} puntos en una partida` },
  { id: 'powerups', modo: 'suma', metrica: 'powerups', metas: [3, 5, 8], texto: (n) => `Agarrá ${n} cajas de regalo` },
  { id: 'aguante', modo: 'max', metrica: 'duracion', metas: [45, 60, 75], texto: (n) => `Aguantá ${n} segundos en una partida` },
];

/** Cucuruchos que paga cada misión. */
const RECOMPENSA = 40;

/** Fecha local en formato YYYY-MM-DD. Es el "día" a efectos de las misiones. */
function hoy() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/** PRNG determinista a partir de un string: mismo día, mismas misiones. */
function semilla(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Arma las tres misiones del día. */
function generarDelDia(fecha) {
  const rnd = semilla(fecha);
  const barajado = [...CATALOGO].sort(() => rnd() - 0.5);
  return barajado.slice(0, 3).map((def) => {
    const meta = def.metas[Math.floor(rnd() * def.metas.length)];
    return {
      id: def.id,
      texto: def.texto(meta),
      meta,
      modo: def.modo,
      metrica: def.metrica,
      progreso: 0,
      completada: false,
      cobrada: false,
    };
  });
}

/**
 * Misiones de hoy, creándolas si es un día nuevo.
 * @returns {{fecha:string, lista:any[]}}
 */
export function getMisiones() {
  const fecha = hoy();
  const guardadas = leer(CLAVE, null);

  if (guardadas && guardadas.fecha === fecha && Array.isArray(guardadas.lista)) {
    return guardadas;
  }

  const nuevas = { fecha, lista: generarDelDia(fecha) };
  guardar(CLAVE, nuevas);
  return nuevas;
}

/**
 * Actualiza el progreso con el resumen de una partida.
 *
 * @param {{perfectas:number, entregas:number, departamentos:number, comboMax:number, conitos:number, puntaje:number, powerups:number, duracion:number}} resumen
 * @returns {{completadas:any[], conitosGanados:number}} misiones que se completaron recién
 */
export function registrarPartida(resumen) {
  const estado = getMisiones();
  const completadas = [];

  for (const m of estado.lista) {
    if (m.completada) continue;

    const valor = Number(resumen[m.metrica]) || 0;
    m.progreso = m.modo === 'suma' ? m.progreso + valor : Math.max(m.progreso, valor);

    if (m.progreso >= m.meta) {
      m.completada = true;
      completadas.push(m);
    }
  }

  let conitosGanados = 0;
  for (const m of completadas) {
    if (!m.cobrada) {
      m.cobrada = true;
      conitosGanados += RECOMPENSA;
    }
  }
  if (conitosGanados > 0) sumarConitos(conitosGanados);

  guardar(CLAVE, estado);
  return { completadas, conitosGanados };
}

/** Cuántas de las tres están completas. */
export function cuantasCompletas() {
  return getMisiones().lista.filter((m) => m.completada).length;
}

export { RECOMPENSA };
