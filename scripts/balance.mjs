/**
 * Simulador del reloj de calor.
 *
 * No simula la física ni los choques: simula la economía de la barra, que
 * es lo que define cuánto dura una partida cuando el jugador no se mata.
 * El objetivo del brief son partidas de 60 a 90 segundos.
 *
 * Uso: node scripts/balance.mjs
 */
import { CALOR, SCROLL, SPAWN, PARTIDA, PUNTOS, CUPON } from '../src/config/config.js';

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
      proximaSucursal += lerp(SPAWN.sucursalInicial, SPAWN.sucursalFinal, t / SPAWN.rampaSegundos);
    }

    if (calor >= CALOR.max) return { muerte: t, motivo: 'derretido', entregas, puntaje };
    t += dt;
  }
  return { muerte: PARTIDA.duracionMaxima, motivo: 'amanecer', entregas, puntaje };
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
console.log('perfil         duracion   motivo      entregas   puntaje   partidas al cupon');
for (const [nombre, skill] of perfiles) {
  const r = simular(skill);
  const marca = r.muerte >= 60 && r.muerte <= 90 ? ' <- en rango' : '';
  const partidas = r.puntaje > 0 ? Math.ceil(CUPON.umbral / r.puntaje) : Infinity;
  console.log(
    `${nombre}   ${r.muerte.toFixed(1).padStart(5)} s   ${r.motivo.padEnd(10)}  ${String(r.entregas).padStart(3)}   ${String(Math.round(r.puntaje)).padStart(7)}   ${String(partidas).padStart(3)}${marca}`,
  );
}
console.log(`
umbral del cupon: ${CUPON.umbral} puntos`);
