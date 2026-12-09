import Phaser from 'phaser';

import { VISTA, altoDeVista } from './config/config.js';
import { COLOR } from './config/brand.js';
import { audio } from './services/audio.js';
import { arrancarMedicion } from './services/analitica.js';
import { arrancarDiagnostico } from './services/diagnostico.js';

import Boot from './scenes/Boot.js';
import Preload from './scenes/Preload.js';
import Menu from './scenes/Menu.js';
import Tutorial from './scenes/Tutorial.js';
import Game from './scenes/Game.js';
import GameOver from './scenes/GameOver.js';
import Skins from './scenes/Skins.js';
import Misiones from './scenes/Misiones.js';
import Practica from './scenes/Practica.js';
import Records from './scenes/Records.js';
import Opciones from './scenes/Opciones.js';
import Cupon from './scenes/Cupon.js';
import Ranking from './scenes/Ranking.js';
import Alias from './scenes/Alias.js';
import Legales from './scenes/Legales.js';

// Medición: sólo arranca si Grido configuró los IDs **y** esta persona ya
// había aceptado en una visita anterior. La primera vez no carga nada: el
// menú muestra el cartel y recién si acepta se cargan los scripts.
arrancarMedicion();

const alto = altoDeVista(window.innerWidth, window.innerHeight);

/** @type {Phaser.Types.Core.GameConfig} */
const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: VISTA.ancho,
  height: alto,
  backgroundColor: COLOR.nocheProfunda,

  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },

  // Capa HTML encima del canvas, escalada junto con él. La usan el
  // formulario del cupón, el campo del apodo y el panel de legales: son los
  // únicos lugares donde conviene HTML de verdad (teclado correcto,
  // autocompletado, scroll nativo, lectores de pantalla).
  dom: {
    createContainer: true,
  },

  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 }, // cada objeto define la suya
      debug: false,
    },
  },

  render: {
    antialias: true,
    roundPixels: true,
    powerPreference: 'high-performance',
    // El webview de Instagram en algunos Android no soporta
    // `desynchronized`, así que no lo pedimos.
  },

  // Pausa automática cuando la pestaña o la app pierden el foco.
  // Sin esto, volvés al juego y ya chocaste.
  autoFocus: true,
  disableContextMenu: true,

  scene: [
    Boot,
    Preload,
    Menu,
    Tutorial,
    Game,
    GameOver,
    Skins,
    Misiones,
    Practica,
    Records,
    Opciones,
    Cupon,
    Ranking,
    Alias,
    Legales,
  ],
};

const game = new Phaser.Game(config);

// --------------------------------------------------------------------------
// Pausa al perder el foco
// --------------------------------------------------------------------------
// Phaser ya pausa el loop con `pauseOnBlur`, pero en los webviews de
// Instagram y Facebook el evento `blur` no siempre llega: lo que sí llega
// es `visibilitychange`. Escuchamos los dos.

function pausarPorFoco() {
  const escena = game.scene.getScenes(true).find((s) => s.scene.key === 'Game');
  if (escena && typeof escena.pausarPorFoco === 'function') {
    escena.pausarPorFoco();
  }
  // La música sigue sonando aunque el loop esté pausado: el AudioContext
  // es independiente de Phaser. Hay que apagarla a mano o el juego sigue
  // sonando con la app en segundo plano.
  audio.musica(false);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pausarPorFoco();
});
window.addEventListener('blur', pausarPorFoco);
window.addEventListener('pagehide', pausarPorFoco);

// Oculta la pantalla de carga HTML en cuanto Phaser está listo:
// a partir de acá la barra de progreso la maneja la escena Preload.
game.events.once('ready', () => {
  const boot = document.getElementById('boot');
  if (boot) {
    boot.classList.add('oculto');
    setTimeout(() => boot.remove(), 400);
  }
});

// --------------------------------------------------------------------------
// Alto lógico y webviews
// --------------------------------------------------------------------------
// El alto lógico se calcula una sola vez, al arrancar, a partir de la
// proporción de la pantalla. En un navegador normal eso alcanza. En el
// webview de Instagram no: la barra de abajo todavía se está acomodando
// cuando el juego arranca, así que `window.innerHeight` miente por unos
// cientos de píxeles. Con `Scale.FIT` eso no rompe nada, pero deja dos
// franjas negras arriba y abajo durante toda la sesión.
//
// La corrección es recalcular cuando la ventana cambia de tamaño, y
// aplicarla **sólo** si quien está en pantalla es la carga o el menú.
// Rearmar la escena en medio de una partida sería peor que la franja.

/** Diferencia mínima para molestarse en rearmar, en píxeles lógicos. */
const TOLERANCIA_ALTO = 24;

/** Escenas que se pueden rearmar sin que el jugador pierda nada. */
const REARMABLES = new Set(['Preload', 'Menu']);

let pendienteAjuste = 0;

function ajustarAltoLogico() {
  const nuevo = altoDeVista(window.innerWidth, window.innerHeight);
  if (Math.abs(nuevo - game.scale.height) < TOLERANCIA_ALTO) return;

  const activas = game.scene.getScenes(true);
  if (!activas.length || !activas.every((e) => REARMABLES.has(e.scene.key))) return;

  game.scale.resize(VISTA.ancho, nuevo);
  for (const escena of activas) escena.scene.restart();
}

function programarAjuste() {
  clearTimeout(pendienteAjuste);
  // El webview tarda en asentarse; medir en el primer evento da el valor
  // de transición, no el final.
  pendienteAjuste = window.setTimeout(ajustarAltoLogico, 300);
}

window.addEventListener('resize', programarAjuste);
window.addEventListener('orientationchange', programarAjuste);

// Medidor de FPS para el QA en celulares. Viaja en el build pero no se
// enciende solo: hay que pedirlo con `?qa=1` en la dirección.
arrancarDiagnostico(game);

// Gancho de QA: sólo en `npm run dev`, nunca en el build de producción.
// Sirve para probar a mano desde la consola del navegador, por ejemplo
// `__GRIDO__.scene.getScene('Game').calor = 99`.
if (import.meta.env.DEV) {
  window.__GRIDO__ = game;
}

export default game;
