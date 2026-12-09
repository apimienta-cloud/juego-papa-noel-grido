/**
 * localStorage a prueba de webviews.
 *
 * En el modo incógnito de iOS y en algunos webviews de Instagram/Facebook,
 * `localStorage.setItem` no sólo falla: tira una excepción (QuotaExceededError
 * o SecurityError) que si no se captura te voltea el juego entero. Por eso
 * todo pasa por acá y hay un fallback en memoria: el jugador pierde el
 * progreso al cerrar, pero el juego nunca se rompe.
 */

const PREFIJO = 'grido-navidad:';

/** Fallback cuando no hay localStorage utilizable. */
const memoria = new Map();

/** @type {boolean | null} */
let disponible = null;

function hayLocalStorage() {
  if (disponible !== null) return disponible;
  try {
    const prueba = `${PREFIJO}__test__`;
    window.localStorage.setItem(prueba, '1');
    window.localStorage.removeItem(prueba);
    disponible = true;
  } catch {
    disponible = false;
  }
  return disponible;
}

/**
 * @param {string} clave
 * @param {*} porDefecto
 */
export function leer(clave, porDefecto = null) {
  const k = PREFIJO + clave;
  try {
    const crudo = hayLocalStorage() ? window.localStorage.getItem(k) : memoria.get(k);
    if (crudo === null || crudo === undefined) return porDefecto;
    return JSON.parse(crudo);
  } catch {
    // Dato corrupto de una versión vieja: lo tratamos como si no existiera.
    return porDefecto;
  }
}

/**
 * @param {string} clave
 * @param {*} valor
 * @returns {boolean} si se pudo persistir de verdad
 */
export function guardar(clave, valor) {
  const k = PREFIJO + clave;
  const crudo = JSON.stringify(valor);
  memoria.set(k, crudo);
  if (!hayLocalStorage()) return false;
  try {
    window.localStorage.setItem(k, crudo);
    return true;
  } catch {
    disponible = false; // se llenó la cuota a mitad de partida
    return false;
  }
}

export function borrar(clave) {
  const k = PREFIJO + clave;
  memoria.delete(k);
  if (!hayLocalStorage()) return;
  try {
    window.localStorage.removeItem(k);
  } catch {
    /* no pasa nada */
  }
}

// --------------------------------------------------------------------------
// Atajos para el estado del jugador
// --------------------------------------------------------------------------

export const CLAVES = {
  record: 'record',
  departamentos: 'departamentos',
  sonido: 'sonido',
  tutorialVisto: 'tutorial-visto',
  conitos: 'conitos',
  efectosReducidos: 'efectos-reducidos',
  vibracion: 'vibracion',
  alias: 'alias',
  departamento: 'departamento',
  cupon: 'cupon',
  dispositivo: 'dispositivo',
  consentimiento: 'consentimiento',
  partidas: 'partidas',
  desbloqueados: 'deptos-desbloqueados',
  ultimoDepto: 'ultimo-depto',
};

/** @returns {number} */
export function getRecord() {
  const v = leer(CLAVES.record, 0);
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

/**
 * Guarda el puntaje si es récord.
 * @returns {boolean} si fue récord nuevo
 */
export function guardarRecord(puntaje) {
  if (puntaje <= getRecord()) return false;
  guardar(CLAVES.record, puntaje);
  return true;
}

/** @returns {string[]} departamentos ya visitados alguna vez */
export function getDepartamentos() {
  const v = leer(CLAVES.departamentos, []);
  return Array.isArray(v) ? v.filter((d) => typeof d === 'string') : [];
}

/** @param {string[]} nuevos */
export function sumarDepartamentos(nuevos) {
  const todos = new Set(getDepartamentos());
  nuevos.forEach((d) => todos.add(d));
  const lista = [...todos];
  guardar(CLAVES.departamentos, lista);
  return lista;
}

/**
 * Departamentos **desbloqueados**: los que el jugador llegó a sobrevolar
 * alguna vez, aunque no los haya abastecido.
 *
 * Es una lista distinta de `departamentos`, que son los abastecidos
 * enteros y los únicos que pinta el mapa. Llegar desbloquea la práctica;
 * abastecer pinta el mapa. Si fueran la misma lista, practicar un
 * departamento lo pintaría sin haberlo completado nunca.
 *
 * @returns {string[]}
 */
export function getDesbloqueados() {
  const v = leer(CLAVES.desbloqueados, []);
  return Array.isArray(v) ? v.filter((d) => typeof d === 'string') : [];
}

/** @param {string[]} nuevos */
export function sumarDesbloqueados(nuevos) {
  const todos = new Set(getDesbloqueados());
  nuevos.forEach((d) => todos.add(d));
  const lista = [...todos];
  guardar(CLAVES.desbloqueados, lista);
  return lista;
}

/**
 * El departamento en el que terminó la última carrera de verdad.
 *
 * Es lo que ofrece el "seguir desde acá" del fin de partida. Sólo lo
 * escriben las partidas que cuentan: una de práctica no mueve de lugar
 * el punto al que llegaste.
 *
 * @returns {string}
 */
export function getUltimoDepto() {
  const v = leer(CLAVES.ultimoDepto, '');
  return typeof v === 'string' ? v : '';
}

/** @param {string} nombre */
export function setUltimoDepto(nombre) {
  if (typeof nombre === 'string' && nombre) guardar(CLAVES.ultimoDepto, nombre);
}

/** @returns {boolean} */
export function getSonido() {
  const v = leer(CLAVES.sonido, true);
  return v !== false;
}

export function setSonido(activo) {
  guardar(CLAVES.sonido, !!activo);
}

export function getTutorialVisto() {
  return leer(CLAVES.tutorialVisto, false) === true;
}

export function setTutorialVisto() {
  guardar(CLAVES.tutorialVisto, true);
}

/** Conitos dorados acumulados (moneda del juego). */
export function getConitos() {
  const v = leer(CLAVES.conitos, 0);
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

export function sumarConitos(n) {
  const total = getConitos() + n;
  guardar(CLAVES.conitos, total);
  return total;
}

// --------------------------------------------------------------------------
// Accesibilidad
// --------------------------------------------------------------------------

/**
 * Efectos reducidos: menos partículas, sin sacudida de cámara, sin
 * parpadeos. Arranca prendido solo si el sistema operativo pide
 * `prefers-reduced-motion`, que es lo correcto: quien lo configuró no
 * debería tener que pedirlo dos veces.
 */
export function getEfectosReducidos() {
  const guardado = leer(CLAVES.efectosReducidos, null);
  if (typeof guardado === 'boolean') return guardado;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function setEfectosReducidos(activo) {
  guardar(CLAVES.efectosReducidos, !!activo);
}

/** Vibración háptica. Por defecto prendida donde el navegador la soporta. */
export function getVibracion() {
  const guardado = leer(CLAVES.vibracion, null);
  if (typeof guardado === 'boolean') return guardado;
  return typeof navigator !== 'undefined' && 'vibrate' in navigator;
}

export function setVibracion(activo) {
  guardar(CLAVES.vibracion, !!activo);
}

// --------------------------------------------------------------------------
// Ranking y cupón
// --------------------------------------------------------------------------

/** Alias con el que el jugador entra al ranking. '' = todavía no eligió. */
export function getAlias() {
  const v = leer(CLAVES.alias, '');
  return typeof v === 'string' ? v : '';
}

export function setAlias(alias) {
  guardar(CLAVES.alias, String(alias || '').slice(0, 14));
}

/**
 * Departamento del jugador, el que se muestra al lado del apodo en el
 * ranking. Lo elige la persona junto con el apodo: deducirlo de los
 * departamentos que recorrió en la partida no sirve, porque el recorrido
 * siempre arranca en Montevideo y quedarían todos de Montevideo.
 */
export function getDepartamentoPropio() {
  const v = leer(CLAVES.departamento, '');
  return typeof v === 'string' ? v : '';
}

export function setDepartamentoPropio(d) {
  guardar(CLAVES.departamento, String(d || ''));
}

/**
 * El cupón que ya se emitió para este navegador.
 *
 * Lo guardamos para que la persona pueda volver a verlo sin llenar el
 * formulario de nuevo. No es la fuente de verdad: el que manda es el
 * backend, que además es el único que puede emitirlo.
 *
 * @returns {{codigo:string, vence:string, nombre:string} | null}
 */
export function getCupon() {
  const v = leer(CLAVES.cupon, null);
  return v && typeof v === 'object' && v.codigo ? v : null;
}

export function setCupon(cupon) {
  guardar(CLAVES.cupon, cupon);
}

/**
 * Cuántas partidas jugó esta persona en este dispositivo.
 *
 * No es puntaje ni progreso: sirve para la medición, para poder mirar
 * cuánta gente vuelve a jugar una segunda y una tercera vez, que es el
 * número que dice si el juego funcionó como campaña.
 */
export function getPartidas() {
  const v = leer(CLAVES.partidas, 0);
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

/** Suma una y devuelve el total. */
export function contarPartida() {
  const n = getPartidas() + 1;
  guardar(CLAVES.partidas, n);
  return n;
}

/**
 * Consentimiento de medición (Meta Pixel y GA4).
 *
 * Tres estados y los tres importan:
 *   - `null`  → todavía no contestó, hay que mostrarle el cartel;
 *   - `'si'`  → se pueden cargar los píxeles;
 *   - `'no'`  → no se carga nada, y no se le vuelve a preguntar.
 *
 * Mientras sea `null` no se carga ni un script de medición. El orden no es
 * un detalle: cargar el píxel y después preguntar es exactamente lo que la
 * Ley 18.331 y el criterio de la URCDP no quieren.
 *
 * @returns {'si'|'no'|null}
 */
export function getConsentimiento() {
  const v = leer(CLAVES.consentimiento, null);
  return v === 'si' || v === 'no' ? v : null;
}

/** @param {'si'|'no'} valor */
export function setConsentimiento(valor) {
  guardar(CLAVES.consentimiento, valor === 'si' ? 'si' : 'no');
}

// Chrome bloquea navigator.vibrate hasta que hubo un gesto real del usuario
// y además lo avisa con un error en consola. Como el juego puede querer
// vibrar antes (por ejemplo si alguien lo automatiza), nos guardamos si ya
// hubo toque y recién ahí llamamos.
let huboGesto = false;
if (typeof window !== 'undefined') {
  const marcar = () => {
    huboGesto = true;
  };
  for (const evento of ['pointerdown', 'touchstart', 'keydown']) {
    window.addEventListener(evento, marcar, { once: true, capture: true });
  }
}

/**
 * Vibra, si el jugador lo tiene activado y el navegador lo soporta.
 *
 * iOS no soporta la Vibration API, así que en iPhone esto no hace nada:
 * es un extra para Android, no algo de lo que dependa el juego.
 *
 * @param {number | number[]} patron milisegundos
 */
export function vibrar(patron) {
  if (!huboGesto) return;
  if (!getVibracion()) return;
  try {
    navigator.vibrate?.(patron);
  } catch {
    /* algunos webviews lo exponen y después tiran */
  }
}
