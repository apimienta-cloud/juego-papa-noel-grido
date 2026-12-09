import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { T, DEPARTAMENTOS, slugDepartamento } from '../config/texts.js';
import { getDesbloqueados } from '../services/storage.js';
import { DEPTOS_CON_SUCURSAL } from '../services/sucursales.js';
import Boton from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';

/**
 * Práctica: repetir un departamento ya desbloqueado (punto 8).
 *
 * Se desbloquea **llegando**, no abasteciendo: si tuvieras que completar
 * un departamento para poder practicarlo, la práctica no serviría para lo
 * único que sirve, que es aprender el tramo que te está costando.
 *
 * Nada de lo que pase acá cuenta para el récord, el ranking ni el cupón.
 * Está dicho en la bajada, en un cartel durante la partida y otra vez en
 * el fin de partida: es el tipo de cosa que, si se entera al final, el
 * jugador siente que le robaron.
 */
export default class Practica extends Phaser.Scene {
  constructor() {
    super('Practica');
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    fondoNocturno(this, { estrellas: 35, piso: false });

    this.add
      .text(w / 2, h * 0.095, T.practicaTitulo, estilo(38))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(w / 2, h * 0.16, T.practicaBajada, estilo(16, COLOR.blanco, {
        fontStyle: '400',
        align: 'center',
      }))
      .setOrigin(0.5)
      .setAlpha(0.75)
      .setDepth(10);

    // El orden es el de los 19 departamentos, no el de desbloqueo: una
    // lista que se reordena sola es imposible de recorrer con el pulgar.
    const desbloqueados = new Set(getDesbloqueados());
    const lista = DEPARTAMENTOS.filter(
      (d) => desbloqueados.has(d) && DEPTOS_CON_SUCURSAL.includes(d),
    );

    if (lista.length === 0) {
      this.add
        .text(w / 2, h * 0.42, T.practicaVacio, estilo(21, COLOR.blanco, {
          fontStyle: '400',
          align: 'center',
        }))
        .setOrigin(0.5)
        .setAlpha(0.8)
        .setDepth(10);
    } else {
      this.grilla(w, h, lista);
    }

    new Boton(this, w / 2, h * 0.925, T.opcVolver, () => this.scene.start('Menu'), {
      ancho: 220,
      alto: 68,
      tamano: 26,
      fondo: COLOR.blanco,
    }).setDepth(12);
  }

  /**
   * Dos columnas de fichas.
   *
   * Con 19 departamentos una lista de una columna no entra en pantalla y
   * habría que scrollear, que dentro del webview de Instagram es la peor
   * interacción posible: el scroll se lo come el navegador.
   *
   * @param {number} w @param {number} h @param {string[]} lista
   */
  grilla(w, h, lista) {
    const margen = 34;
    const hueco = 14;
    const ancho = (w - margen * 2 - hueco) / 2;
    const y0 = h * 0.245;
    const filas = Math.ceil(lista.length / 2);

    // Las fichas se achican si hacen falta muchas filas. Con los 19
    // departamentos desbloqueados son diez filas, y a 66 px fijos la
    // última quedaba encima del botón Volver: el toque llegaba a la
    // ficha y no se podía salir de la pantalla. El piso es 48 px porque
    // debajo de eso no entra la miniatura del hito.
    //
    // Hasta acá llega la grilla: debajo está Volver, con su zona
    // sensible que arranca ~50 px arriba del centro del botón.
    const fondo = h * 0.86 - y0;
    const alto = Phaser.Math.Clamp(
      Math.floor((fondo - hueco * (filas - 1)) / filas),
      48,
      66,
    );
    const paso = alto + hueco;

    // Velo detrás de toda la grilla. Con los 19 departamentos la última
    // fila cae justo encima de la ciudad del fondo, y sin esto las fichas
    // quedan flotando sobre edificios y luces de Navidad.
    this.add
      .rectangle(
        w / 2,
        y0 + ((filas - 1) * paso) / 2,
        w - margen * 2 + 16,
        (filas - 1) * paso + alto + 24,
        0x0d0838,
        0.78,
      )
      .setDepth(8);

    lista.forEach((depto, i) => {
      const col = i % 2;
      const fila = Math.floor(i / 2);
      const x = margen + ancho / 2 + col * (ancho + hueco);
      const y = y0 + fila * paso;
      this.ficha(x, y, ancho, alto, depto);
    });
  }

  /** @param {number} x @param {number} y @param {number} ancho @param {number} alto @param {string} depto */
  ficha(x, y, ancho, alto, depto) {
    const caja = this.add
      .rectangle(x, y, ancho, alto, 0x000000, 0.42)
      .setStrokeStyle(1, HEX.blanco, 0.3)
      .setDepth(9)
      .setInteractive({ useHandCursor: true });

    // El hito del departamento, chiquito, como miniatura: es más rápido
    // reconocer Los Dedos que leer "Maldonado".
    const clave = `tex-hito-${slugDepartamento(depto)}`;
    if (this.textures.exists(clave)) {
      // La miniatura sigue al alto de la ficha, que es variable.
      const altoHito = Math.min(48, alto - 12);
      this.add
        .image(x - ancho / 2 + 38, y, clave)
        .setDisplaySize((altoHito * 62) / 48, altoHito)
        .setAlpha(0.8)
        .setDepth(10);
    }

    const texto = this.add
      .text(x - ancho / 2 + 72, y, depto, estilo(18, COLOR.blanco))
      .setOrigin(0, 0.5)
      .setDepth(10);

    // Los nombres largos (Treinta y Tres, Tacuarembó) no pueden salirse
    // de la ficha ni taparle el borde.
    const disponible = ancho - 86;
    if (texto.width > disponible) texto.setScale(disponible / texto.width);

    caja.on('pointerover', () => caja.setFillStyle(0xffffff, 0.14));
    caja.on('pointerout', () => caja.setFillStyle(0x000000, 0.42));
    caja.on('pointerup', () => {
      this.scene.start('Game', { practica: true, desde: depto });
    });
  }
}
