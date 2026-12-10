/**
 * Simulador de la partida.
 *
 * No simula la física: simula las tres cosas que deciden cómo termina
 * una partida —esquivar obstáculos, el escudo del vehículo y la barra de
 * calor— y las corre muchas veces, porque desde que chocar termina la
 * partida el resultado es una lotería y un solo número no dice nada.
 *
 * Lo que tiene que contestar:
 *
 *   1. ¿Cuánto dura una partida típica?
 *   2. ¿Qué porcentaje de jugadores llega a la playa?
 *   3. ¿Qué porcentaje se gana el cupón? ← la que le importa a Grido
 *
 * Si la tercera da bajo, el cupón no lleva gente a las heladerías y hay
 * que bajar `CUPON.sucursales`.
 *
 * Uso: node scripts/balance.mjs
 */
import {
  CALOR,
  SCROLL,
  SPAWN,
  ESPACIO,
  PARTIDA,
  PUNTOS,
  CUPON,
  RECORRIDO,
} from '../src/config/config.js';

/**
 * Medido instrumentando el juego de verdad, no estimado.
 *
 * Para volver a medirlo: abrir el juego con el dev server, envolver
 * `sc.spawnObstaculo` y `sc.spawnRegalo` en contadores, anular
 * `sc.chocar` y correr el loop a mano hasta `sc.terminada`.
 *
 * Última medición (10/12/2026, recorrido de 28 sucursales):
 * 126 obstáculos y 23 conservadoras en 240 s.
 */
const MEDIDO = {
  conservadorasPorPartida: 23,
  /** Promedio de `duracion` de los ocho vehículos, en segundos. */
  duracionVehiculo: 12.4,
};

const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));

/**
 * Una partida.
 *
 * @param {{perfecta:number, buena:number, esquiva:number, agarra:number}} skill
 * @param {() => number} rnd
 */
function simular(skill, rnd) {
  const dt = 1 / 60;
  let calor = CALOR.inicial;
  let t = 0;
  let entregas = 0;
  let pasadas = 0;
  let combo = 1;
  let puntaje = 0;
  let choques = 0;

  let proximaSucursal = SPAWN.sucursalInicial;
  let proximoObstaculo = ESPACIO.obstaculoInicial / SCROLL.inicial;
  let proximaCaja = 240 / MEDIDO.conservadorasPorPartida;
  /** Segundos que le quedan al vehículo puesto. 0 = a pie, sin escudo. */
  let vehiculo = 0;

  const fin = (motivo) => ({ muerte: t, motivo, entregas, puntaje, choques });

  while (t < PARTIDA.duracionMaxima) {
    const velocidad = lerp(SCROLL.inicial, SCROLL.final, t / SCROLL.rampaSegundos);
    calor += lerp(CALOR.subidaInicial, CALOR.subidaFinal, t / CALOR.rampaSegundos) * dt;
    puntaje += ((velocidad * dt) / 100) * PUNTOS.porCienPx;
    vehiculo = Math.max(0, vehiculo - dt);

    // --- obstáculo ---
    if (t >= proximoObstaculo) {
      if (rnd() > skill.esquiva) {
        choques++;
        // El vehículo es el único escudo: absorbe el golpe y se rompe.
        if (vehiculo > 0) vehiculo = 0;
        else return fin('choque');
      }
      const espacio = lerp(ESPACIO.obstaculoInicial, ESPACIO.obstaculoFinal, t / SCROLL.rampaSegundos);
      proximoObstaculo += espacio / velocidad;
    }

    // --- conservadora dorada (vehículo) ---
    if (t >= proximaCaja) {
      if (rnd() < skill.agarra) vehiculo = MEDIDO.duracionVehiculo;
      proximaCaja += 240 / MEDIDO.conservadorasPorPartida;
    }

    // --- sucursal ---
    if (t >= proximaSucursal) {
      const r = rnd();
      if (r < skill.perfecta) {
        calor -= CALOR.bajaPerfecta;
        puntaje += PUNTOS.perfecta * combo;
        combo = Math.min(PUNTOS.comboMaximo, combo + 1);
        entregas++;
      } else if (r < skill.perfecta + skill.buena) {
        calor -= CALOR.bajaBuena;
        puntaje += PUNTOS.buena * combo;
        combo = Math.min(PUNTOS.comboMaximo, combo + 1);
        entregas++;
      } else {
        combo = 1;
      }
      calor = Math.max(0, calor);
      pasadas++;
      if (pasadas >= RECORRIDO.sucursales) return fin('llegada');
      proximaSucursal += lerp(SPAWN.sucursalInicial, SPAWN.sucursalFinal, t / SPAWN.rampaSegundos);
    }

    if (calor >= CALOR.max) return fin('derretido');
    t += dt;
  }
  return fin('TOPE');
}

/**
 * Perfiles de jugador.
 *
 * `perfecta` y `buena` son puntería al entregar y están medidos contra
 * el radio de acierto. `esquiva` y `agarra` son **supuestos**: cuántos
 * obstáculos esquiva de cada 100 y qué proporción de conservadoras
 * levanta. Son las dos perillas que habría que calibrar con jugadores de
 * verdad; hasta entonces, la tabla es una estimación con la forma
 * correcta, no una medición.
 */
const perfiles = [
  ['novato      ', { perfecta: 0.05, buena: 0.30, esquiva: 0.900, agarra: 0.25 }],
  ['flojo       ', { perfecta: 0.10, buena: 0.45, esquiva: 0.950, agarra: 0.40 }],
  ['promedio    ', { perfecta: 0.25, buena: 0.55, esquiva: 0.975, agarra: 0.55 }],
  ['bueno       ', { perfecta: 0.45, buena: 0.45, esquiva: 0.985, agarra: 0.70 }],
  ['experto     ', { perfecta: 0.70, buena: 0.28, esquiva: 0.995, agarra: 0.85 }],
  ['perfecto    ', { perfecta: 1.00, buena: 0.00, esquiva: 1.000, agarra: 1.00 }],
];

const CORRIDAS = 2000;
const mediana = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const pct = (n) => `${Math.round((n / CORRIDAS) * 100)}%`.padStart(4);

console.log(
  `recorrido: ${RECORRIDO.sucursales} sucursales   cupon: ${CUPON.sucursales} entregas   ` +
    `${CORRIDAS} partidas por perfil\n`,
);
console.log('perfil         dur.mediana  entregas   llega   CUPON   derretido');

for (const [nombre, skill] of perfiles) {
  // Semilla fija por perfil: los números tienen que ser reproducibles.
  let semilla = 123456789;
  const rnd = () => {
    semilla = (semilla * 1664525 + 1013904223) >>> 0;
    return semilla / 4294967296;
  };

  const duraciones = [];
  const entregas = [];
  let llega = 0;
  let conCupon = 0;
  let derretido = 0;

  for (let i = 0; i < CORRIDAS; i++) {
    const r = simular(skill, rnd);
    duraciones.push(r.muerte);
    entregas.push(r.entregas);
    if (r.motivo === 'llegada') llega++;
    if (r.motivo === 'derretido') derretido++;
    if (r.entregas >= CUPON.sucursales) conCupon++;
  }

  console.log(
    `${nombre}   ${mediana(duraciones).toFixed(0).padStart(6)} s   ` +
      `${String(mediana(entregas)).padStart(6)}   ${pct(llega)}   ${pct(conCupon)}   ${pct(derretido)}`,
  );
}

console.log(`
La columna CUPON es la que importa: es el porcentaje de partidas que
terminan con al menos ${CUPON.sucursales} entregas. Si el jugador promedio
no llega, el cupon no lleva a nadie a la heladeria.`);
