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
 *
 * **Los `id` están guardados en localStorage**, así que no se renombran:
 * un id que cambia deja la misión de ayer sin progreso y el jugador ve
 * que se le borró lo que había hecho. Agregar es gratis; renombrar no.
 *
 * Se renombraron dos (`rudolph` y `bastones`) cuando Grido sacó la
 * Navidad del juego y esos objetos dejaron de existir. Costaba el
 * progreso de un día y sólo en los equipos donde se probó, porque el
 * juego todavía no estaba publicado. No es un permiso para renombrar
 * otro una vez que salga.
 *
 * Con dieciséis misiones y tres por día, dos días seguidos difícilmente
 * repitan la misma terna, que es lo que hace que valga la pena volver.
 * Las tres que nombra el punto 10 del documento de Grido están acá:
 * `sinDanio` (cinco entregas sin daño), `helados` (recoger helados) y
 * `tabla` (completar un departamento con la tabla de surf).
 */
const CATALOGO = [
  { id: 'perfectas', modo: 'suma', metrica: 'perfectas', metas: [5, 8, 12], texto: (n) => `Hacé ${n} entregas perfectas` },
  { id: 'entregas', modo: 'suma', metrica: 'entregas', metas: [30, 55, 90], texto: (n) => `Abastecé ${n} sucursales` },
  { id: 'deptos', modo: 'suma', metrica: 'departamentos', metas: [3, 5, 8], texto: (n) => `Visitá ${n} departamentos` },
  { id: 'combo', modo: 'max', metrica: 'comboMax', metas: [4, 5, 6], texto: (n) => `Llegá a combo x${n}` },
  { id: 'conitos', modo: 'suma', metrica: 'conitos', metas: [25, 40, 60], texto: (n) => `Juntá ${n} cucuruchos dorados` },
  // Medidos con `npm run balance`: una partida llegando hasta el final
  // da ~10.700 al jugador promedio y ~28.000 al experto.
  { id: 'puntaje', modo: 'max', metrica: 'puntaje', metas: [5000, 10000, 18000], texto: (n) => `Hacé ${n} puntos en una partida` },
  { id: 'powerups', modo: 'suma', metrica: 'powerups', metas: [3, 5, 8], texto: (n) => `Agarrá ${n} conservadoras doradas` },
  // Un recorrido completo son ~240 s, así que la meta más alta es
  // llegar hasta el final sin derretirse.
  { id: 'aguante', modo: 'max', metrica: 'duracion', metas: [120, 180, 240], texto: (n) => `Aguantá ${Math.round(n / 60)} minutos en una partida` },

  // --- las de la prioridad Baja del punto 13 ---
  { id: 'sinDanio', modo: 'max', metrica: 'sinDanio', metas: [5, 8, 12], texto: (n) => `Hacé ${n} entregas seguidas sin chocar` },
  { id: 'helados', modo: 'suma', metrica: 'helados', metas: [20, 35, 50], texto: (n) => `Juntá ${n} helados de sabores` },
  { id: 'tabla', modo: 'suma', metrica: 'tabla', metas: [1, 2], texto: (n) => (n === 1 ? 'Abastecé un departamento con la tabla' : `Abastecé ${n} departamentos con la tabla`) },
  { id: 'grido', modo: 'suma', metrica: 'gridos', metas: [1, 2, 3], texto: (n) => (n === 1 ? 'Completá G-R-I-D-O una vez' : `Completá G-R-I-D-O ${n} veces`) },
  { id: 'abastecidos', modo: 'suma', metrica: 'deptosCompletos', metas: [2, 4, 7], texto: (n) => `Abastecé ${n} departamentos enteros` },
  { id: 'vehiculos', modo: 'max', metrica: 'vehiculos', metas: [3, 4, 5], texto: (n) => `Usá ${n} transformaciones en una partida` },
  { id: 'estrellas', modo: 'suma', metrica: 'estrellas', metas: [6, 10, 16], texto: (n) => `Juntá ${n} estrellas` },
  { id: 'palitos', modo: 'suma', metrica: 'palitos', metas: [8, 14, 20], texto: (n) => `Juntá ${n} palitos de agua` },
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

/** Cuántas misiones salen por día. */
const POR_DIA = 3;

/** Arma las tres misiones del día. */
function generarDelDia(fecha) {
  const rnd = semilla(fecha);

  // Fisher-Yates y no `sort(() => rnd() - 0.5)`: un comparador al azar no
  // baraja parejo —tiende a dejar los primeros adelante— y con dieciséis
  // misiones eso significaba que las últimas del catálogo casi no salían.
  const barajado = [...CATALOGO];
  for (let i = barajado.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [barajado[i], barajado[j]] = [barajado[j], barajado[i]];
  }

  return barajado.slice(0, POR_DIA).map((def) => {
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

/** Cuántas de las del día están completas. */
export function cuantasCompletas() {
  return getMisiones().lista.filter((m) => m.completada).length;
}

export { RECOMPENSA, POR_DIA };
