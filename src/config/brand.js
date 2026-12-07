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
export function estilo(tamano, color = COLOR.blanco, opciones = {}) {
  return {
    fontFamily: FUENTE.familia,
    fontSize: `${tamano}px`,
    fontStyle: FUENTE.bold,
    color,
    ...opciones,
  };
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
  pnVuelo: 'pn-vuelo.webp',
  pnChoque: 'pn-choque.webp',
  pnFestejo: 'pn-festejo.webp',
  pnHot: 'pn-hot.webp',
  // Una mochila por skin desbloqueable (ver src/services/skins.js).
  mochilaClasica: 'mochila-clasica.webp',
  mochilaRoja: 'mochila-roja.webp',
  mochilaVerano: 'mochila-verano.webp',
  mochilaDorada: 'mochila-dorada.webp',
  mochilaCeleste: 'mochila-celeste.webp',
  sucursal: 'sucursal.webp',
  cono: 'cono.webp',
  copo: 'copo.webp',
  arbol: 'arbol.webp',
  guirnalda: 'guirnalda.webp',
  tituloFiestas: 'titulo-fiestas.webp',
  logo: 'logo-grido.png',
  prodFrutilla: 'prod-palito-frutilla.webp',
  prodNaranja: 'prod-palito-naranja.webp',
  prodBombon: 'prod-bombon.webp',
};
