import datos from '../data/sucursales.json';
import { DEPARTAMENTOS } from '../config/texts.js';
import { RECORRIDO } from '../config/config.js';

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
 * Arma el recorrido de una partida.
 *
 * No son las 98: son {@link RECORRIDO.sucursales}, que a un local cada
 * ~8,7 segundos dan los cuatro minutos que pidió Grido. La partida
 * termina al llegar al final del recorrido, en la playa.
 *
 * Las 98 se completan **entre partidas**: cada recorrido elige primero
 * departamentos que el jugador todavía no abasteció, así que jugar de
 * nuevo lo lleva a lugares nuevos y el mapa de la colección se va
 * llenando. Cuando ya los abasteció todos, vuelve a barajar entre todos:
 * el juego no se queda sin recorrido.
 *
 * Un tramo es un par ambiente + departamento. El orden de las tres
 * ambientaciones es fijo —ciudad, campo, playa— y el reparto entre ellas
 * sigue la proporción real del país, así que una partida se parece a
 * Uruguay. Dentro de cada ambiente los departamentos van barajados, y
 * dentro de cada departamento los locales también.
 *
 * Un departamento puede aparecer en dos ambientes: Canelones tiene
 * locales de campo y de playa, y Maldonado casi todos de playa. Eso es a
 * propósito; la colección sigue contando por departamento.
 *
 * Los tramos se toman enteros mientras entren: media docena de locales
 * del mismo departamento seguidos es lo que hace que el cartel de
 * "Repartiendo en Soriano" signifique algo. El último tramo se recorta
 * para no pasarse del largo.
 *
 * @param {() => number} aleatorio función 0..1, inyectable para testear
 * @param {string} [desde] departamento con el que arrancar (modo práctica)
 * @param {string[]} [yaAbastecidos] departamentos que el jugador ya completó
 * @returns {{ambiente:Ambiente, departamento:string, sucursales:Sucursal[]}[]}
 */
export function armarRecorrido(aleatorio = Math.random, desde = '', yaAbastecidos = []) {
  const pendientes = new Set(
    DEPTOS_CON_SUCURSAL.filter((d) => !yaAbastecidos.includes(d)),
  );

  // Cuántos locales le toca a cada ambiente, en proporción al país.
  const cupos = {};
  let repartidos = 0;
  AMBIENTES.forEach((amb, i) => {
    if (i === AMBIENTES.length - 1) {
      cupos[amb] = RECORRIDO.sucursales - repartidos;
      return;
    }
    const n = Math.round(
      (POR_AMBIENTE_CUENTA[amb] / TOTAL_SUCURSALES) * RECORRIDO.sucursales,
    );
    cupos[amb] = n;
    repartidos += n;
  });

  /** @type {{ambiente:Ambiente, departamento:string, sucursales:Sucursal[]}[]} */
  const tramos = [];

  // Un departamento no se repite dentro de una misma partida. Canelones
  // y Rocha tienen locales de campo y de playa, y cruzarse dos veces el
  // mismo cartel en cuatro minutos hace sentir el recorrido más chico de
  // lo que es.
  const usados = new Set();

  for (const ambiente of AMBIENTES) {
    const deptos = Object.keys(POR_AMBIENTE[ambiente] ?? {}).filter(
      (d) => !usados.has(d),
    );

    /*
     * El orden: primero lo que al jugador le falta, y dentro de eso los
     * departamentos con más locales.
     *
     * Lo segundo no es cosmético. El cupo de campo son doce locales, y
     * repartidos entre los departamentos de uno o dos que hay de sobra
     * salían seis tramos de nueve segundos cada uno: el cartel de
     * "Repartiendo en Rivera" aparecía y se iba antes de que el jugador
     * entregara dos veces. Con los grandes adelante son tres o cuatro
     * tramos y cada cartel dura lo que tarda en significar algo.
     *
     * El barajado va antes del orden por tamaño y el orden es estable,
     * así que entre departamentos del mismo porte sigue habiendo sorteo.
     */
    const porTamano = (d) => POR_AMBIENTE[ambiente][d].length;
    const grupo = (d) => (pendientes.has(d) ? 0 : 1);
    // Un poco de ruido en el tamaño para que, cuando el jugador ya haya
    // abastecido todo y el criterio de "lo que te falta" no ordene nada,
    // dos partidas seguidas no elijan exactamente los mismos.
    const peso = (d) => porTamano(d) * (0.6 + aleatorio() * 0.8);
    const orden = barajar(deptos, aleatorio).sort(
      (a, b) => grupo(a) - grupo(b) || peso(b) - peso(a),
    );

    /*
     * Tope de locales por departamento, para que ninguno se coma el
     * ambiente entero.
     *
     * Canelones tiene doce locales de campo y el cupo de campo son doce:
     * sin tope, el tramo de campo era siempre Canelones y tres partidas
     * de cada cinco salían idénticas.
     */
    const tope = Math.max(3, Math.ceil(cupos[ambiente] / 2));
    let quedan = cupos[ambiente];
    const elegidos = [];

    for (const departamento of orden) {
      if (quedan <= 0) break;
      const locales = barajar(POR_AMBIENTE[ambiente][departamento], aleatorio);
      const n = Math.min(quedan, tope, locales.length);
      elegidos.push({ departamento, locales, n });
      quedan -= n;
    }

    // Si el ambiente no tiene departamentos suficientes para llenar el
    // cupo con el tope puesto, se agranda lo ya elegido. La ciudad son
    // los 33 locales de Montevideo y nada más: ahí el tope no aplica.
    for (const e of elegidos) {
      if (quedan <= 0) break;
      const extra = Math.min(quedan, e.locales.length - e.n);
      e.n += extra;
      quedan -= extra;
    }

    for (const e of elegidos) {
      tramos.push({
        ambiente,
        departamento: e.departamento,
        sucursales: e.locales.slice(0, e.n),
      });
      usados.add(e.departamento);
    }
  }

  // Práctica: se empieza en el tramo del departamento pedido y se sigue
  // desde ahí. No se rota el recorrido (no tendría sentido volver a la
  // ciudad después de la playa): se juega lo que queda.
  if (desde) {
    const i = tramos.findIndex((t) => t.departamento === desde);
    if (i > 0) return tramos.slice(i);
  }

  return tramos;
}
