/**
 * Marca Grido: colores, tipografias y nombres de assets.
 *
 * TODO lo visual pasa por aca. Si manana cambia la paleta de campana o
 * llegan los renders definitivos, se toca este archivo y nada mas.
 *
 * Los colores salieron de samplear los archivos originales de
 * materiales/ (logo oficial y renders del personaje), no de ojo.
 */

/** Colores como string CSS, para HTML y para estilos de texto de Phaser. */
export const COLOR = {
  azul: '#10069F', // azul del wordmark Grido
  azulClaro: '#2A1ECC',
  noche: '#0B0540', // fondo de cielo nocturno
  nocheProfunda: '#06022A',
  rojo: '#E62A29', // rojo del traje del personaje
  rojoSonrisa: '#CE0037', // rojo de la sonrisa del logo
  blanco: '#FFFFFF',
  crema: '#FFF6E5',
  dorado: '#FFC72C', // estrella del arbol, conitos dorados
  doradoOscuro: '#E09C00',
  celeste: '#5AB4F0', // ojotas, aire frio
  verde: '#2FA84F', // "perfecta", arbol
  gris: '#9AA3B2',
};

/** Los mismos colores como numero, que es lo que piden las APIs de Phaser. */
export const HEX = Object.fromEntries(
  Object.entries(COLOR).map(([k, v]) => [k, parseInt(v.slice(1), 16)]),
);

export const FUENTE = {
  familia: '"Gotham Rounded", system-ui, -apple-system, sans-serif',
  bold: '700',
  book: '400',
};

/**
 * Helper para estilos de texto de Phaser, para no repetir la familia
 * en cada `this.add.text(...)`.
 */
/**
 * ¿Este color es claro?
 *
 * Se usa para decidir si el texto lleva sombra. La cuenta es la
 * luminancia percibida de toda la vida (el verde pesa más que el azul
 * porque el ojo lo ve más), no el promedio de los tres canales, que
 * daría que el azul de marca es tan claro como el dorado.
 *
 * @param {string} hex color en formato `#rrggbb`
 */
function esClaro(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  if (Number.isNaN(n)) return true;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55;
}

export function estilo(tamano, color = COLOR.blanco, opciones = {}) {
  const base = {
    fontFamily: FUENTE.familia,
    fontSize: `${tamano}px`,
    fontStyle: FUENTE.bold,
    color,
  };

  /**
   * Sombra suave, sólo debajo del texto claro.
   *
   * El juego se dibujó sobre una noche y casi toda la tipografía es
   * blanca. Al pasar a verano de día, ese blanco quedó sobre cielo
   * celeste y edificios claros: legible en el monitor del que lo hizo,
   * ilegible en un celular al sol, que es donde se va a jugar.
   *
   * Va acá y no escena por escena porque `estilo()` es la única puerta
   * por la que pasa todo el texto del juego: así no queda un cartel sin
   * arreglar en una pantalla que nadie miró.
   *
   * Pero sólo si el texto es claro. Sobre el azul de marca de un botón
   * dorado, las sombras de las letras se juntaban en una banda oscura
   * que parecía un tachado. Ese texto no necesita ayuda: ya va oscuro
   * sobre un fondo que elegimos nosotros.
   *
   * No se usa `stroke`, que engorda la letra y le come la redondez a la
   * Gotham Rounded; una sombra despegada un píxel alcanza.
   */
  if (esClaro(color) && !opciones.stroke) {
    base.shadow = {
      offsetX: 0,
      offsetY: 2,
      color: '#0b2b3d',
      blur: 6,
      stroke: true,
      fill: true,
    };
  }

  return { ...base, ...opciones };
}

/**
 * Assets que se descargan. Las claves son las que usa el juego;
 * los valores, el archivo dentro de public/assets/.
 *
 * Para reemplazar un asset por el definitivo: dejá el archivo nuevo con
 * el mismo nombre en public/assets/ (o cambiá el nombre acá). No hace
 * falta tocar ninguna escena.
 */
export const IMAGENES = {
  // --- el repartidor -------------------------------------------------
  // Las cuatro poses dibujadas por el diseñador. Boot las sigue dibujando
  // por código bajo estas mismas claves: Preload baja la imagen con un
  // nombre temporal y recién al final reemplaza el dibujo, así que si una
  // no baja queda el dibujo de código y el juego sigue andando.
  pnVuelo: 'pn-vuelo.webp',
  pnChoque: 'pn-choque.webp',
  pnFestejo: 'pn-festejo.webp',
  pnHot: 'pn-hot.webp',

  // --- las ocho transformaciones -------------------------------------
  'tex-veh-camion': 'veh-camion.webp',
  'tex-veh-tabla': 'veh-tabla.webp',
  'tex-veh-patineta': 'veh-patineta.webp',
  'tex-veh-carrito': 'veh-carrito.webp',
  'tex-veh-pelota': 'veh-pelota.webp',
  'tex-veh-cohete': 'veh-cohete.webp',
  'tex-veh-bolsa': 'veh-bolsa.webp',
  'tex-veh-hielo': 'veh-hielo.webp',

  // --- obstáculos ----------------------------------------------------
  'tex-antena': 'obs-antena.webp',
  'tex-avioneta': 'obs-avioneta.webp',
  'tex-chimenea': 'obs-chimenea.webp',
  'tex-cometa': 'obs-cometa.webp',
  'tex-dron': 'obs-dron.webp',
  'tex-gaviota': 'obs-gaviota.webp',
  'tex-globo': 'obs-globo.webp',
  'tex-banderines': 'obs-banderines.webp',
  'tex-coco': 'obs-coco.webp',
  'tex-pelota': 'obs-pelota.webp',

  // --- coleccionables ------------------------------------------------
  'tex-conito-dorado': 'pick-conito.webp',
  'tex-caja-conos': 'pick-caja.webp',
  'tex-regalo': 'pick-nevera.webp',
  'tex-palito': 'pick-palito.webp',
  'tex-helado-0': 'pick-helado-0.webp',
  'tex-helado-1': 'pick-helado-1.webp',
  'tex-helado-2': 'pick-helado-2.webp',
  'tex-helado-3': 'pick-helado-3.webp',
  'tex-estrella-grande': 'pick-estrella.webp',
  'tex-palmera': 'pick-palmera.webp',

  // --- fondos ---------------------------------------------------------
  // Faltan las tres costas y los tres suelos. Hasta que lleguen los sigue
  // dibujando Boot, y conviven sin problema: cada capa es su propia
  // textura, así que el fondo puede estar medio dibujado y medio no.
  'tex-nubes-dia': 'fondo-nubes.webp',
  'tex-lejania-ciudad': 'fondo-lejania-ciudad.webp',
  'tex-lejania-campo': 'fondo-lejania-campo.webp',
  'tex-lejania-playa': 'fondo-lejania-playa.webp',

  // Una mochila por skin desbloqueable (ver src/services/skins.js).
  mochilaClasica: 'mochila-clasica.webp',
  mochilaRoja: 'mochila-roja.webp',
  mochilaVerano: 'mochila-verano.webp',
  mochilaDorada: 'mochila-dorada.webp',
  mochilaCeleste: 'mochila-celeste.webp',
  sucursal: 'sucursal.webp',
  conservadora: 'conservadora.webp',
  // arbol, guirnalda y tituloFiestas se fueron con la Navidad: el
  // arbolito es ahora una palmera dibujada por código y el título se
  // escribe con la tipografía de marca, que además se puede cambiar sin
  // pedirle un render a nadie. Los .webp siguen en public/assets/.
  logo: 'logo-grido.png',
  prodFrutilla: 'prod-palito-frutilla.webp',
  prodNaranja: 'prod-palito-naranja.webp',
  prodBombon: 'prod-bombon.webp',
};
