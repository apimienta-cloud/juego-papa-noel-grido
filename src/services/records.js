/**
 * Récords personales y medallas.
 *
 * Es la prioridad **Baja** del punto 13 del documento de Grido: "misiones
 * adicionales, récords y recompensas secundarias".
 *
 * La diferencia con las misiones diarias es el plazo. Una misión dura un
 * día y se renueva; un récord y una medalla duran para siempre. Las
 * misiones te hacen volver mañana, los récords te hacen volver dentro de
 * una semana, y las dos cosas pagan en la misma moneda —cucuruchos— que
 * es lo que desbloquea las mochilas. Una sola economía, tres motivos
 * distintos para jugar otra vez.
 *
 * Todo en localStorage: no hay cuenta de usuario y no hace falta.
 */

import { leer, guardar, sumarConitos, getConitos, getDepartamentos } from './storage.js';
import { DEPARTAMENTOS } from '../config/texts.js';

const CLAVE_RECORDS = 'records';
const CLAVE_MEDALLAS = 'medallas';

/**
 * Los récords que se llevan.
 *
 * El mejor puntaje **no** está acá: vive en su propia clave desde la
 * primera versión del juego, lo usan el ranking y el texto de compartir,
 * y tenerlo en dos lados sería pedir que algún día no coincidan.
 *
 * @type {{id:string, nombre:string, metrica:string, sufijo?:string, prefijo?:string}[]}
 */
export const RECORDS = [
  { id: 'entregas', nombre: 'Entregas en una partida', metrica: 'entregas' },
  { id: 'perfectas', nombre: 'Entregas perfectas', metrica: 'perfectas' },
  { id: 'combo', nombre: 'Mejor combo', metrica: 'comboMax', prefijo: 'x' },
  { id: 'sinDanio', nombre: 'Entregas sin chocar', metrica: 'sinDanio' },
  { id: 'deptos', nombre: 'Departamentos abastecidos', metrica: 'deptosCompletos' },
  { id: 'duracion', nombre: 'Partida más larga', metrica: 'duracion', sufijo: 's' },
  { id: 'metros', nombre: 'Distancia recorrida', metrica: 'metros', sufijo: ' m' },
  { id: 'conitos', nombre: 'Coleccionables en una partida', metrica: 'conitos' },
];

/** Cucuruchos que paga cada medalla, una sola vez. */
export const PREMIO_MEDALLA = 120;

/**
 * Las medallas.
 *
 * `condicion` recibe el resumen de la partida que acaba de terminar más
 * los totales de siempre, así una medalla puede pedir algo de una sola
 * partida ("x8 de combo") o algo acumulado ("mil cucuruchos").
 *
 * Están ordenadas de la más fácil a la más difícil: la pantalla las
 * muestra en este orden y conviene que la primera fila sea la que casi
 * todo el mundo ya tiene.
 *
 * @type {{id:string, nombre:string, pista:string, color:string,
 *         condicion:(c:any)=>boolean}[]}
 */
export const MEDALLAS = [
  {
    id: 'primera',
    nombre: 'Primer reparto',
    pista: 'Entregá tu primera conservadora',
    color: '#8fd4a8',
    condicion: (c) => c.entregas >= 1,
  },
  {
    id: 'repartidor',
    nombre: 'Repartidor',
    pista: '25 entregas en una partida',
    color: '#5ab4f0',
    condicion: (c) => c.entregas >= 25,
  },
  {
    id: 'punteria',
    nombre: 'Puntería',
    pista: '15 entregas perfectas en una partida',
    color: '#ffc72c',
    condicion: (c) => c.perfectas >= 15,
  },
  {
    id: 'combazo',
    nombre: 'Combazo',
    pista: 'Llegá a combo x8',
    color: '#e62a29',
    condicion: (c) => (c.comboMax ?? 0) >= 8,
  },
  {
    id: 'limpio',
    nombre: 'Vuelo limpio',
    pista: '12 entregas seguidas sin chocar',
    color: '#8fd4a8',
    condicion: (c) => (c.sinDanio ?? 0) >= 12,
  },
  {
    id: 'gridero',
    nombre: 'G-R-I-D-O',
    pista: 'Completá las cinco letras en una partida',
    color: '#ffc72c',
    condicion: (c) => (c.gridos ?? 0) >= 1,
  },
  {
    id: 'mecanico',
    nombre: 'Las ocho',
    pista: 'Usá las 8 transformaciones en una partida',
    color: '#5ab4f0',
    condicion: (c) => (c.vehiculos ?? 0) >= 8,
  },
  {
    id: 'viajero',
    nombre: 'Viajero',
    pista: 'Abastecé 5 departamentos en una partida',
    color: '#e62a29',
    condicion: (c) => (c.deptosCompletos ?? 0) >= 5,
  },
  {
    id: 'amanecer',
    nombre: 'Hasta el amanecer',
    pista: 'Aguantá los 90 segundos sin derretirte',
    color: '#ffc72c',
    condicion: (c) => c.motivo === 'amanecer',
  },
  {
    id: 'coleccionista',
    nombre: 'Coleccionista',
    pista: 'Juntá 1.000 cucuruchos en total',
    color: '#8fd4a8',
    condicion: (c) => c.conitosTotales >= 1000,
  },
  {
    id: 'patria',
    nombre: 'Todo Uruguay',
    pista: 'Abastecé los 19 departamentos',
    color: '#5ab4f0',
    condicion: (c) => c.deptosDeSiempre >= DEPARTAMENTOS.length,
  },
];

/** @returns {Record<string, number>} */
export function getRecords() {
  const v = leer(CLAVE_RECORDS, {});
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}

/** @returns {string[]} ids de las medallas ganadas */
export function getMedallas() {
  const v = leer(CLAVE_MEDALLAS, []);
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
}

/** @param {string} id */
export function tieneMedalla(id) {
  return getMedallas().includes(id);
}

/** Cuántas medallas van, sobre el total. */
export function cuantasMedallas() {
  return { hechas: getMedallas().length, total: MEDALLAS.length };
}

/**
 * Mira el resumen de una partida contra los récords y las medallas.
 *
 * Lo llama **sólo** el fin de una carrera que cuenta: una práctica
 * arranca por la mitad del recorrido y no puede dejar récords.
 *
 * @param {Record<string, any>} resumen el que arma Game al terminar
 * @returns {{records:string[], medallas:any[], conitosGanados:number}}
 */
export function registrarPartida(resumen) {
  // --- récords ---
  const guardados = getRecords();
  const superados = [];

  for (const def of RECORDS) {
    const valor = Math.round(Number(resumen[def.metrica]) || 0);
    if (valor <= 0) continue;
    if (valor > (guardados[def.id] ?? 0)) {
      guardados[def.id] = valor;
      superados.push(def.id);
    }
  }
  guardar(CLAVE_RECORDS, guardados);

  // --- medallas ---
  // El contexto mezcla la partida con los totales de siempre, así una
  // medalla puede pedir cualquiera de las dos cosas sin que el catálogo
  // tenga que saber de dónde sale cada número.
  const contexto = {
    ...resumen,
    conitosTotales: getConitos(),
    deptosDeSiempre: new Set(getDepartamentos()).size,
  };

  const tenia = new Set(getMedallas());
  const nuevas = MEDALLAS.filter((m) => !tenia.has(m.id) && m.condicion(contexto));

  let conitosGanados = 0;
  if (nuevas.length > 0) {
    guardar(CLAVE_MEDALLAS, [...tenia, ...nuevas.map((m) => m.id)]);
    conitosGanados = nuevas.length * PREMIO_MEDALLA;
    sumarConitos(conitosGanados);
  }

  return { records: superados, medallas: nuevas, conitosGanados };
}
