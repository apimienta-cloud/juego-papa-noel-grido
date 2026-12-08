/**
 * Todos los números que hacen al balance del juego.
 *
 * La partida está calibrada para durar entre 60 y 90 segundos:
 *   - a los 90 s amanece y la partida termina sola (el máximo);
 *   - la barra de calor sube sola y te obliga a entregar para bajarla;
 *   - un choque te mata (salvo escudo), así que la mayoría de las partidas
 *     terminan entre los 50 y los 80 s.
 *
 * Si hay que ablandar o endurecer el juego, se toca acá y en ningún otro
 * lado. Cada bloque dice qué efecto tiene subir o bajar el número.
 */

/**
 * Resolución lógica. Todo el juego piensa en estos píxeles.
 *
 * El ancho es fijo (720) y el alto se calcula según la proporción real del
 * celular, entre `altoMin` y `altoMax`. Si fijáramos 720x1280 a secas, en un
 * iPhone 19.5:9 te quedan dos franjas negras arriba y abajo; así en cambio el
 * juego ocupa toda la pantalla y lo único que cambia es cuánto cielo se ve.
 */
export const VISTA = {
  ancho: 720,
  altoBase: 1280,
  altoMin: 1150, // pantallas anchas tipo tablet / desktop
  altoMax: 1700, // celulares muy alargados
  /** Distancia del borde inferior a la línea donde se apoyan las sucursales. */
  margenSuelo: 130,
  /**
   * Techo invisible: el jugador no puede subir más que esto.
   * Coincide con el alto del HUD, así el personaje nunca se mete debajo
   * del puntaje ni de la barra de calor.
   */
  techo: 160,
};

/** Alto lógico para la proporción de pantalla actual. */
export function altoDeVista(anchoPantalla, altoPantalla) {
  const proporcion = altoPantalla / Math.max(1, anchoPantalla);
  const alto = Math.round(VISTA.ancho * proporcion);
  return Math.min(VISTA.altoMax, Math.max(VISTA.altoMin, alto));
}

/** Vuelo tipo jetpack: gravedad fuerte, empuje fuerte, mucha inercia. */
export const VUELO = {
  gravedad: 1500, // px/s² — más alto = cae más rápido
  empuje: 2900, // px/s² hacia arriba mientras mantenés apretado
  velMaxSubida: 560, // px/s — tope de subida, da la sensación de peso
  velMaxBajada: 820, // px/s — tope de caída
  /** Inclinación del personaje según su velocidad vertical, en grados. */
  inclinacionMax: 18,
};

/** Velocidad de scroll: arranca tranquila y se acelera con el tiempo. */
export const SCROLL = {
  inicial: 320, // px/s al segundo 0
  final: 560, // px/s al segundo `rampaSegundos`
  rampaSegundos: 90,
};

/** Barra de calor / derretido. Es el reloj real de la partida. */
export const CALOR = {
  max: 100,
  inicial: 12,
  /**
   * Cuánto sube por segundo al principio…
   *
   * Calibrado con `npm run balance` (fase 6). Con 3.2 el que recién
   * agarra el juego se derretía a los 32 s, que es antes de entender
   * cómo se tira el cono; con 2.4 llega a los 45 s y alcanza a encadenar
   * un par de entregas. Al que ya sabe jugar casi no lo afecta, porque
   * para el segundo 40 la rampa ya alcanzó al valor viejo.
   */
  subidaInicial: 2.4,
  /** …y cuánto al final de la rampa. Subirlo acorta las partidas. */
  subidaFinal: 6.0,
  rampaSegundos: 90,
  /** Cuánto baja cada entrega. Subirlo alarga las partidas. */
  bajaPerfecta: 16,
  bajaBuena: 12,
  /** A partir de acá la barra parpadea y avisa. */
  umbralAviso: 75,
};

/** Stock de conos. */
export const CONOS = {
  inicial: 12,
  maximo: 18,
  porPickup: 4,
};

/** Física del cono lanzado.
 *
 * El cono conserva la inercia de Papá Noel, así que en pantalla cae casi
 * vertical mientras el suelo se desplaza. Eso obliga a anticipar: hay que
 * soltarlo cuando la sucursal todavía viene llegando. Es la curva de
 * aprendizaje principal del juego.
 */
export const LANZAMIENTO = {
  gravedad: 1700,
  /** Empujón hacia adelante, en px/s de pantalla. */
  impulsoX: 140,
  /** Empujón inicial hacia abajo, para que no flote. */
  impulsoY: 120,
  /** Giro del cono mientras cae, en grados por segundo. */
  giro: 220,
  /** Tiempo mínimo entre lanzamientos, en ms. Evita el "machaque". */
  cadencia: 180,
};

/**
 * Zona de entrega de cada sucursal, medida desde su centro.
 *
 * Escaladas junto con la sucursal cuando pasó a ser 50% más grande: si
 * se dejaban como estaban, el mismo tiro que antes era perfecto pasaba a
 * ser apenas bueno y el juego se endurecía sin que nadie lo pidiera.
 */
export const ENTREGA = {
  /** Mitad del ancho de la zona perfecta (la ranura del buzón). */
  radioPerfecta: 51,
  /** Mitad del ancho de la zona buena (el resto del local). */
  radioBuena: 142,
};

/** Puntaje. */
export const PUNTOS = {
  perfecta: 150,
  buena: 70,
  conitoDorado: 10,
  /** El multiplicador sube de a uno por entrega acertada seguida. */
  comboMaximo: 8,
};

/** Aparición de cosas en el mundo. Los valores son segundos entre spawns. */
export const SPAWN = {
  sucursalInicial: 3.2,
  sucursalFinal: 4.6, // se espacian: cuesta más llegar a ellas
  obstaculoInicial: 2.6,
  obstaculoFinal: 1.1, // se amontonan
  pickupConos: 7.5,
  conitoDorado: 1.8,
  rampaSegundos: 90,
};

/** Duración máxima de la partida: a los 90 s amanece. */
export const PARTIDA = {
  duracionMaxima: 90, // segundos
  /** Desde este segundo el cielo empieza a aclarar. */
  amanecerDesde: 78,
};

/** Hitboxes: siempre más chicas que el sprite, para que se sienta justo. */
export const HITBOX = {
  /** Factor sobre el tamaño del sprite del jugador. */
  jugador: 0.62,
  obstaculo: 0.78,
  pickup: 1.25, // al revés: los pickups perdonan y se agarran fácil
};

/**
 * Power-ups. Las duraciones están en segundos.
 *
 * Criterio: que se sientan, pero que no resuelvan la partida. El turbo es
 * el más corto justamente porque es el más poderoso (te hace invencible).
 */
export const POWERUPS = {
  /** Segundos entre apariciones. Baja con la dificultad. */
  cadaInicial: 13,
  cadaFinal: 9,

  doble: { duracion: 8 },
  turbo: { duracion: 4.5, multiplicadorVelocidad: 2.1 },
  iman: { duracion: 9, radio: 330, fuerza: 1100 },
  escudo: { duracion: 11 },
};

/**
 * Fuegos artificiales.
 *
 * Avisan antes de explotar, como corresponde: si un obstáculo te mata sin
 * que lo pudieras ver venir, el jugador siente que el juego hizo trampa.
 */
export const FUEGOS = {
  /** Segundos de aviso antes de que el cohete entre a pantalla. */
  aviso: 1.3,
  /** Velocidad del cohete, en px/s, sumada al scroll. */
  velocidad: 640,
  /** Radio de la explosión. */
  radioExplosion: 115,
  /** Cuánto dura la explosión siendo peligrosa, en segundos. */
  duracionExplosion: 0.45,
  /** Desde qué segundo de partida pueden aparecer. */
  desdeSegundo: 22,
  cadaInicial: 11,
  cadaFinal: 6,
};

/** Cupón de 10%. El código lo genera el backend, nunca el frontend. */
export const CUPON = {
  /** Puntaje mínimo para desbloquearlo. Alcanzable en 1 a 3 partidas. */
  umbral: 3000,

  /**
   * Hasta cuándo vale, en ISO. **Tiene que coincidir con `CONFIG.venceEl`
   * de `apps-script/Codigo.gs`**: el que manda es el backend, esto es lo que
   * se le muestra al jugador.
   */
  vence: '2027-01-31',
  venceTexto: 'Válido hasta el 31/01/2027',

  /** Lo que dice el cupón. Si Grido cambia el porcentaje, se toca acá. */
  descuento: '10%',
};

/** Analytics. Vacíos por defecto: sin IDs no se carga nada y no rompe. */
export const ANALYTICS = {
  metaPixelId: '',
  ga4Id: '',
};

/**
 * Backend.
 *
 * `url` es la URL del Web App de Apps Script, la que termina en `/exec`.
 * **Vacía, el juego anda igual**: se puede jugar, juntar conitos y
 * desbloquear mochilas; lo único que no funciona es el cupón y el ranking,
 * y esas pantallas lo dicen en vez de romperse.
 *
 * Ver `apps-script/README.md` para sacar esta URL.
 */
export const API = {
  url: '',
  timeoutMs: 8000,
};

/**
 * Ranking semanal.
 *
 * Se reinicia los lunes a las 00:00 de Uruguay. El corte real lo hace el
 * backend; acá sólo está cuánto mostramos.
 */
export const RANKING = {
  top: 10,
  aliasMaximo: 14,
};

/**
 * Dirección pública del juego, la que se comparte.
 *
 * Vacía, se arma sola con la del navegador, que es lo correcto mientras
 * viva en GitHub Pages. Cuando Grido le ponga dominio propio
 * (`navidad.grido.com.uy`) conviene fijarla acá, porque la imagen de
 * historia y el texto de compartir pueden armarse en una pestaña abierta
 * desde un link viejo.
 *
 * **Si se toca esto, hay que tocar también `og:url` en `index.html`**:
 * esa etiqueta es HTML estático y no puede leer este archivo.
 */
export const SITIO = {
  url: '',
};

/**
 * Base del sitio, que Vite resuelve según dónde se publique.
 *
 * Se normaliza con barra final porque todo el código la concatena
 * (`${BASE}assets/...`). Vite ya la normaliza en vite.config.js; esto es
 * el cinturón además de los tiradores, para que un `base` mal configurado
 * no vuelva a dejar el juego sin assets en producción.
 */
const BASE_CRUDA = import.meta.env?.BASE_URL ?? '/';
export const BASE = BASE_CRUDA.endsWith('/') ? BASE_CRUDA : `${BASE_CRUDA}/`;

/** La dirección para compartir: la configurada, o la de esta pestaña. */
export function urlDelJuego() {
  if (SITIO.url) return SITIO.url;
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${BASE}`;
}
