/**
 * Todos los números que hacen al balance del juego.
 *
 * La partida está calibrada para durar entre 60 y 90 segundos:
 *   - a los 90 s amanece y la partida termina sola (el máximo);
 *   - la barra de calor sube sola y te obliga a entregar para bajarla;
 *   - un choque te mata (salvo transformado), así que la mayoría de las partidas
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
  /**
   * La rampa termina un poco antes que el recorrido.
   *
   * Un recorrido son ~240 s. Con la rampa en 300 el jugador nunca
   * llegaba a la velocidad final y la partida terminaba a mitad de la
   * curva: el último tramo, que es el que tiene que sentirse el más
   * difícil, se jugaba igual que el del medio. En 200 los últimos
   * cuarenta segundos van al tope y la llegada se gana.
   */
  rampaSegundos: 200,
};

/**
 * Barra de calor / derretido.
 *
 * Ya **no** es el reloj de la partida ni mata por el paso del tiempo: un
 * golpe cuesta tiempo, no la partida. Lo que hace el calor es frenar — al tope el repartidor se arrastra y pasa por menos
 * locales — y lo sube chocar, no el paso del tiempo solo.
 */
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
  subidaInicial: 0.8,
  /** …y cuánto al final de la rampa. */
  subidaFinal: 1.6,
  rampaSegundos: 200,
  /** Cuánto baja cada entrega. Subirlo hace la barra más perdonadora. */
  bajaPerfecta: 16,
  bajaBuena: 12,
  /** A partir de acá la barra parpadea y avisa. */
  umbralAviso: 75,
  /**
   * Cuánto frena el repartidor con la barra llena, de 0 a 1.
   *
   * 0,62 es la penalización más dura que el balance tolera: a esa
   * velocidad se pierde alrededor de un local cada tres, que duele sin
   * dejar la vuelta inalcanzable.
   */
  frenoAlTope: 0.62,
};

/**
 * El recorrido de una partida.
 *
 * Grido pidió partidas de cuatro minutos que terminen llegando a un
 * lugar. A un local cada ~8,7 segundos, cuatro minutos son unos 28.
 *
 * Las 98 del país no entran en una partida y no es un problema: cada
 * partida recorre un tramo distinto y el mapa de la colección se acuerda
 * de qué departamentos ya abasteciste, así que la vuelta al país se
 * completa jugando varias veces. Eso es lo que hace que alguien vuelva.
 *
 * El reparto entre las tres ambientaciones sigue la proporción real del
 * país (33 de ciudad, 43 de campo, 22 de playa), así que una partida se
 * parece a Uruguay y no a tres tercios iguales.
 */
export const RECORRIDO = {
  sucursales: 28,
};

/** Stock de conos. */
export const CONOS = {
  inicial: 12,
  maximo: 18,
  porPickup: 4,
};

/** Física del cono lanzado.
 *
 * El cono conserva la inercia del repartidor, así que en pantalla cae casi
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
  /**
   * Cuánto se puede abrir el helado al caer desde lo más alto, en píxeles.
   *
   * Ahora que cae solo, la altura es lo único que decide si la entrega
   * sale perfecta o apenas buena. 46 px es un poco menos que `radioBuena`:
   * desde arriba del todo la entrega nunca se pierde, pero tampoco clava.
   */
  dispersionMaxima: 46,
  /** Mitad del ancho de la zona perfecta (la ranura del buzón). */
  radioPerfecta: 51,
  /** Mitad del ancho de la zona buena (el resto del local). */
  radioBuena: 142,
};

/** Puntaje. */
export const PUNTOS = {
  perfecta: 150,
  buena: 70,

  // Coleccionables del punto 10, de menor a mayor. La jerarquía importa:
  // si todos valieran parecido, juntar un palito o una estrella no se
  // sentiría distinto de juntar un cucurucho más.
  conitoDorado: 10,
  helado: 10,
  palito: 30,
  estrella: 50,
  letra: 60,
  /** Las cinco letras de GRIDO en una misma partida. */
  gridoCompleto: 600,

  /**
   * Puntos por cada 100 px recorridos.
   *
   * El documento pide diferenciar puntaje por distancia, coleccionables y
   * entregas, así que la distancia ahora puntúa — pero poco a propósito:
   * a 400 px/s son 8 puntos por segundo, unos 600 en una partida larga,
   * contra los 6.000 y pico que hace un jugador promedio entregando. El
   * juego es de repartir, no de aguantar; si la distancia pagara como en
   * un runner clásico, la estrategia ganadora sería esquivar sucursales.
   */
  porCienPx: 2,

  /** El multiplicador sube de a uno por entrega acertada seguida. */
  comboMaximo: 8,
};

/** Aparición de cosas en el mundo. Los valores son segundos entre spawns. */
export const SPAWN = {
  /**
   * Segundos entre sucursales.
   *
   * La cuenta manda al revés que antes: el largo de la partida lo fija
   * Grido en cuatro minutos, y de ahí sale cuántos locales entran. A
   * 8,2–9,2 s por local, 240 segundos dan los 28 de
   * {@link RECORRIDO.sucursales}, medidos con `npm run balance`.
   */
  sucursalInicial: 8.2,
  sucursalFinal: 9.2,
  pickupConos: 7.5,
  conitoDorado: 1.8,
  /**
   * Segundos entre letras de GRIDO (más hasta 4 al azar).
   *
   * Espaciadas a propósito: juntar las cinco tiene que costar una partida
   * entera. Si salieran seguido serían un coleccionable más.
   */
  letraGrido: 9,
  rampaSegundos: 200,
};

/**
 * Espacio entre obstáculos, en **píxeles**.
 *
 * Grido pidió en el punto 4 "ventanas de reacción que aumenten en
 * distancia al subir la velocidad". Antes esto era tiempo: el intervalo
 * bajaba de 2,6 s a 1,1 s mientras la velocidad subía de 320 a 560 px/s,
 * así que el hueco se achicaba por los dos lados y al final de la partida
 * quedaban 600 px entre obstáculos. Ahora se fija la distancia y el
 * tiempo sale de dividirla por la velocidad: el hueco crece, y lo que se
 * acorta es sólo el tiempo que la velocidad te deja para usarlo
 * (2,6 s al principio, 1,8 s al final).
 *
 * Y el ritmo: adentro de una ráfaga los obstáculos vienen más apretados
 * y después viene un respiro de más del doble. El promedio queda igual
 * que una lluvia pareja, pero una lluvia pareja cansa y lo que se
 * recuerda de un runner son las ráfagas.
 */
export const ESPACIO = {
  obstaculoInicial: 840,
  obstaculoFinal: 900,
  /** Cuántos obstáculos seguidos antes de un respiro. */
  rafaga: [5, 7],
  /**
   * Multiplicadores sobre el hueco base.
   *
   * Elegidos para que el promedio quede en 1: la cantidad total de
   * obstáculos por partida no cambia, cambia cómo están repartidos. Y el
   * respiro es corto a propósito — el documento pide "tramos **breves**
   * de descanso", no una pausa en la que el jugador suelte el teléfono.
   */
  apreton: 0.82,
  respiro: 1.9,
};

/**
 * Recorrido por departamentos.
 *
 * Ya no hay cuota: una partida es la vuelta entera al país y manda **todos**
 * los locales de cada departamento, que es lo que pidió Grido. Un
 * departamento se da por abastecido cuando se repartió en todos sus locales
 * de ese tramo, y eso es lo que pinta el mapa de la colección.
 */
export const DEPARTAMENTO = {
  /** Puntos por abastecer todas las sucursales de un departamento. */
  bonus: 250,
};

/**
 * Duración de la partida: el recorrido dura unos cuatro minutos.
 *
 * `duracionMaxima` es el techo, no el objetivo: una vuelta limpia cierra
 * las 98 sucursales cerca del minuto 14 y la partida termina ahí, con el
 * final de recorrido completo. El techo existe para el que choca mucho y
 * se queda sin locales por repartir.
 */
export const PARTIDA = {
  /**
   * Tope duro, no el largo de la partida.
   *
   * La partida termina al llegar al final del recorrido, que son unos
   * cuatro minutos. Este número existe sólo para que una partida en la
   * que el jugador no hace nada no quede corriendo para siempre: por eso
   * está bastante por encima de los 240 segundos que lleva un recorrido
   * normal, y por eso no se muestra en ningún lado.
   *
   * Hubo un reloj en pantalla cuando la partida duraba quince minutos.
   * Se fue: con cuatro minutos y un destino al final, lo que el jugador
   * necesita saber es cuánto le falta para llegar, y eso ya se lo dice
   * el contador de sucursales del HUD.
   */
  duracionMaxima: 330,
};

/**
 * Qué cuesta un golpe.
 *
 * El juego dejó de matar: chocar no termina la partida, aturde. Durante
 * esos segundos el repartidor no suelta helado, así que los locales que
 * pasan en el medio quedan sin abastecer. Es el único costo, y es el
 * correcto: en una partida de cuatro minutos, perder todo por un error a
 * los catorce sería el mejor motivo para no volver a jugar.
 */
/**
 * Qué cuesta un golpe.
 *
 * Sin vehículo: la partida. Con vehículo puesto: el vehículo, y la
 * partida sigue — es la única forma de sobrevivir a un impacto y es lo
 * que hace que valga la pena ir a buscarlos.
 *
 * Ya no hay aturdimiento. Existió mientras la partida duraba quince
 * minutos, donde perder todo por un error del minuto trece era cruel;
 * con cuatro minutos volver a empezar no duele y el golpe tiene que
 * costar, o esquivar no importa.
 */
export const CHOQUE = {
  /** Invulnerabilidad justo después de romper un vehículo, para que el
   * mismo obstáculo no termine la partida en el frame siguiente. */
  gracia: 1.4,
};

/** Hitboxes: siempre más chicas que el sprite, para que se sienta justo. */
export const HITBOX = {
  /** Factor sobre el tamaño del sprite del jugador. */
  jugador: 0.62,
  obstaculo: 0.78,
  pickup: 1.25, // al revés: los pickups perdonan y se agarran fácil
};

/*
 * Los power-ups se fueron: los reemplazaron las ocho transformaciones del
 * punto 5 del documento de Grido. Todo lo suyo (duraciones, controles,
 * imán, cada cuánto sale una conservadora) vive en vehiculos.js, que es
 * donde se toca el balance de los poderes.
 */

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
  /**
   * Sucursales abastecidas para desbloquearlo.
   *
   * Un recorrido completo son {@link RECORRIDO.sucursales} locales, así
   * que 18 es llegar al final habiendo entregado la mayoría.
   *
   * El número salió de `npm run balance`: con 20, el perfil "flojo"
   * terminaba con exactamente 20 y cualquier jugador apenas peor se
   * quedaba sin cupón por una sucursal. 18 le deja dos de colchón. El
   * novato que se derrite a mitad de camino sigue sin cupón, que es lo
   * que corresponde.
   *
   * Es la perilla de Grido: subirlo hace el cupon más caro de ganar y
   * baja el canje; bajarlo, al revés. Después de tocarlo, correr
   * `npm run balance` y mirar la columna "cupon". El cupón es lo que lleva gente a las heladerías, así que
   * tiene que estar al alcance de cualquiera que juegue una partida en
   * serio; completar las 98 del país es el desafío de quien quiere
   * terminarlo, no el peaje para el descuento.
   *
   * **Tiene que coincidir con `CONFIG.sucursalesCupon` de
   * `apps-script/Codigo.gs`**, que es quien lo valida de verdad.
   */
  sucursales: 18,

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
 * (`verano.grido.com.uy`) conviene fijarla acá, porque la imagen de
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
