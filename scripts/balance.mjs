/**
 * Simulador del recorrido y del reloj de calor.
 *
 * No simula la física ni los choques: simula la economía de la barra y la
 * cadencia de sucursales, que juntas definen cómo termina una partida.
 *
 * Lo que tiene que contestar: una partida normal dura unos cuatro
 * minutos y termina **llegando** (no derretido), y el jugador promedio
 * se gana el cupón en esa partida. Si el promedio no llega al cupón, el
 * umbral está mal puesto y no hay gente yendo a la heladería.
 *
 * Uso: node scripts/balance.mjs
 */
import {
  CALOR,
  SCROLL,
  SPAWN,
  PARTIDA,
  PUNTOS,
  CUPON,
  RECORRIDO,
} from '../src/config/config.js';

const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));

/**
 * @param {{perfecta: number, buena: number}} skill proporciones (el resto, errada)
 * @returns {{muerte: number, motivo: string, entregas: number}}
 */
function simular(skill) {
  const dt = 1 / 60;
  let calor = CALOR.inicial;
  let t = 0;
  let proximaSucursal = SPAWN.sucursalInicial;
  let entregas = 0;
  let pasadas = 0;
  let combo = 1;
  let puntaje = 0;
  // Semilla fija: los números tienen que ser reproducibles.
  let semilla = 123456789;
  const rnd = () => {
    semilla = (semilla * 1664525 + 1013904223) >>> 0;
    return semilla / 4294967296;
  };

  while (t < PARTIDA.duracionMaxima) {
    const f = t / CALOR.rampaSegundos;
    calor += lerp(CALOR.subidaInicial, CALOR.subidaFinal, f) * dt;

    // Puntos por distancia. No cambia quién sobrevive (la partida la
    // termina el calor, no el puntaje), pero sí el puntaje con el que se
    // llega al cupón, así que tiene que estar acá.
    const velocidad = lerp(SCROLL.inicial, SCROLL.final, Math.min(1, t / SCROLL.rampaSegundos));
    puntaje += ((velocidad * dt) / 100) * PUNTOS.porCienPx;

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
      // Pasó la última del recorrido: llegó. Es el final previsto.
      if (pasadas >= RECORRIDO.sucursales) {
        return { muerte: t, motivo: 'llegada', entregas, puntaje };
      }
      proximaSucursal += lerp(SPAWN.sucursalInicial, SPAWN.sucursalFinal, t / SPAWN.rampaSegundos);
    }

    if (calor >= CALOR.max) return { muerte: t, motivo: 'derretido', entregas, puntaje };
    t += dt;
  }
  // El tope duro. Que alguien lo toque quiere decir que el recorrido no
  // entra en el tiempo que le dimos.
  return { muerte: PARTIDA.duracionMaxima, motivo: 'TOPE', entregas, puntaje };
}

const perfiles = [
  ['novato      ', { perfecta: 0.05, buena: 0.30 }],
  ['flojo       ', { perfecta: 0.10, buena: 0.45 }],
  ['promedio    ', { perfecta: 0.25, buena: 0.55 }],
  ['bueno       ', { perfecta: 0.45, buena: 0.45 }],
  ['experto     ', { perfecta: 0.70, buena: 0.28 }],
  ['perfecto    ', { perfecta: 1.00, buena: 0.00 }],
];

// El puntaje simulado es el piso: no cuenta coleccionables ni el bonus
// por departamento abastecido, que en una partida real suman bastante.
console.log(
  `recorrido: ${RECORRIDO.sucursales} sucursales   cupon: ${CUPON.sucursales} entregas   tope: ${PARTIDA.duracionMaxima} s\n`,
);
console.log('perfil         duracion   final       entregas   puntaje   cupon');
for (const [nombre, skill] of perfiles) {
  const r = simular(skill);
  // Cuatro minutos ±30 s es el objetivo. Abajo de eso se derritió antes
  // de llegar, arriba el recorrido quedó largo.
  const enRango = r.motivo === 'llegada' && r.muerte >= 210 && r.muerte <= 270;
  const cupon = r.entregas >= CUPON.sucursales ? 'si ' : 'NO ';
  console.log(
    `${nombre}   ${r.muerte.toFixed(1).padStart(5)} s   ${r.motivo.padEnd(10)}  ${String(r.entregas).padStart(3)}   ${String(Math.round(r.puntaje)).padStart(7)}   ${cupon}${enRango ? '  <- en rango' : ''}`,
  );
}
