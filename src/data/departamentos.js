/**
 * Posiciones de los 19 departamentos para el mapa de la colección.
 *
 * Las coordenadas son **normalizadas y esquemáticas**: x de 0 (oeste) a 1
 * (este), y de 0 (norte) a 1 (sur), dentro del recuadro del mapa. Respetan
 * la ubicación relativa real de cada departamento, que es lo que hace que
 * un uruguayo encuentre el suyo de una mirada, pero no son centroides
 * geográficos exactos ni pretenden serlo: es un mapa de marcadores, no una
 * carta náutica.
 *
 * Si en algún momento se quiere el mapa con los límites reales, hay que
 * traer un GeoJSON y reemplazar `CONTORNO` y estas posiciones.
 */

/** @type {Record<string, {x:number, y:number}>} */
export const POSICION = {
  Artigas: { x: 0.22, y: 0.06 },
  Rivera: { x: 0.52, y: 0.15 },
  Salto: { x: 0.17, y: 0.23 },
  'Cerro Largo': { x: 0.74, y: 0.31 },
  Tacuarembó: { x: 0.45, y: 0.31 },
  Paysandú: { x: 0.16, y: 0.39 },
  'Treinta y Tres': { x: 0.77, y: 0.48 },
  'Río Negro': { x: 0.23, y: 0.51 },
  Durazno: { x: 0.47, y: 0.52 },
  Soriano: { x: 0.22, y: 0.64 },
  Flores: { x: 0.38, y: 0.63 },
  Florida: { x: 0.53, y: 0.66 },
  Lavalleja: { x: 0.68, y: 0.66 },
  Rocha: { x: 0.86, y: 0.71 },
  'San José': { x: 0.38, y: 0.78 },
  Colonia: { x: 0.21, y: 0.80 },
  Canelones: { x: 0.53, y: 0.82 },
  Maldonado: { x: 0.70, y: 0.84 },
  Montevideo: { x: 0.46, y: 0.91 },
};

/**
 * Silueta del país, también normalizada y simplificada.
 * Angosto arriba (la punta de Artigas), ancho al sur, con la costa
 * atlántica marcada al sudeste.
 */
export const CONTORNO = [
  { x: 0.19, y: 0.00 },
  { x: 0.38, y: 0.07 },
  { x: 0.55, y: 0.09 },
  { x: 0.63, y: 0.21 },
  { x: 0.80, y: 0.29 },
  { x: 0.89, y: 0.43 },
  { x: 0.96, y: 0.58 },
  { x: 0.99, y: 0.70 },
  { x: 0.87, y: 0.81 },
  { x: 0.72, y: 0.89 },
  { x: 0.55, y: 0.96 },
  { x: 0.41, y: 0.95 },
  { x: 0.27, y: 0.86 },
  { x: 0.17, y: 0.75 },
  { x: 0.09, y: 0.61 },
  { x: 0.07, y: 0.45 },
  { x: 0.12, y: 0.29 },
  { x: 0.10, y: 0.15 },
];
