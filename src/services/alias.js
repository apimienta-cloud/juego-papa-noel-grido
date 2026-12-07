/**
 * Validación y filtro de alias para el ranking.
 *
 * El que manda es el servidor (`limpiarAlias_` en `apps-script/Codigo.gs`),
 * porque este archivo se lee con F12 y el ranking es lo que después se
 * publica en redes. Esta copia existe sólo para darle aviso inmediato al
 * jugador en vez de hacerle completar y esperar un viaje al servidor.
 *
 * Si se agrega una palabra acá, hay que agregarla allá también.
 */

import { RANKING } from '../config/config.js';

/**
 * Raíces, no palabras completas: buscamos "conch" para pescar también
 * "concha", "conchudo" y "conchetumare" sin listarlas una por una.
 */
const PALABRAS = [
  'puta', 'puto', 'conch', 'verga', 'pija', 'pene', 'culi', 'culo', 'mierd',
  'joder', 'carajo', 'boludo', 'pelotud', 'forro', 'gil', 'tarad', 'idiot',
  'imbecil', 'estupid', 'maric', 'trava', 'negrat', 'judio', 'nazi', 'hitler',
  'violad', 'coger', 'garch', 'orto', 'teta', 'poronga', 'chupala', 'sorete',
  'cagad', 'pendej', 'fuck', 'shit', 'bitch', 'cunt', 'dick', 'nigg',
  'rape', 'sexo', 'porno',
];

/**
 * Aplana el alias para comparar: saca tildes y deshace las sustituciones
 * típicas con las que se esquivan estos filtros (put4, p0to, m13rda).
 */
function aplanar(alias) {
  return alias
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[4@]/g, 'a')
    .replace(/3/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/0/g, 'o')
    .replace(/[5$]/g, 's')
    .replace(/[^a-z]/g, '');
}

/**
 * @param {string} valor
 * @returns {{ok:boolean, alias:string, error?:'corto'|'caracteres'|'feo'}}
 */
export function revisarAlias(valor) {
  const alias = String(valor || '').trim().slice(0, RANKING.aliasMaximo);

  if (alias.length < 2) return { ok: false, alias, error: 'corto' };

  // Letras (con tildes y ñ), números, espacio, punto, guion y guion bajo.
  // Nada de emojis: rompen el renderizado del ranking y son una puerta de
  // entrada a caracteres de control.
  if (!/^[\p{L}0-9 ._-]+$/u.test(alias)) return { ok: false, alias, error: 'caracteres' };

  const plano = aplanar(alias);
  if (PALABRAS.some((p) => plano.includes(p))) return { ok: false, alias, error: 'feo' };

  return { ok: true, alias };
}
