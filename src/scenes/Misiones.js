import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { T } from '../config/texts.js';
import { getMisiones, RECOMPENSA } from '../services/misiones.js';
import { getConitos } from '../services/storage.js';
import Boton, { botonTexto } from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';

/**
 * Misiones del día.
 *
 * Tres, iguales para todo el mundo, y se renuevan a medianoche. La barra
 * de progreso importa más que el número: de un vistazo tiene que quedar
 * claro cuál está por salir.
 */
export default class Misiones extends Phaser.Scene {
  constructor() {
    super('Misiones');
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    fondoNocturno(this, { estrellas: 35, piso: false });

    this.add
      .text(w / 2, h * 0.12, T.misionesTitulo, estilo(38))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(w / 2, h * 0.17, T.misionesBajada, estilo(16, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.75)
      .setDepth(10);

    this.add
      .text(w / 2, h * 0.215, T.skinsConitos(getConitos()), estilo(22, COLOR.dorado))
      .setOrigin(0.5)
      .setDepth(10);

    const { lista } = getMisiones();

    lista.forEach((m, i) => {
      const y = h * 0.3 + i * 180;
      this.tarjeta(w, y, m);
    });

    // Las misiones son de hoy; los récords y las medallas, de siempre.
    // Van juntas porque las dos son "lo que te falta", y el enganche de
    // una pantalla es el de la otra.
    // Velo: a esta altura empiezan los edificios del fondo y el enlace,
    // que es texto chico, se pierde contra las ventanas.
    this.add
      .rectangle(w / 2, h * 0.755, w - 40, 58, 0x0d0838, 0.78)
      .setOrigin(0.5)
      .setDepth(11);

    botonTexto(
      this,
      w / 2,
      h * 0.755,
      T.recordsVerTodo,
      () => this.scene.start('Records'),
      18,
    ).setDepth(12);

    new Boton(this, w / 2, h * 0.9, T.opcVolver, () => this.scene.start('Menu'), {
      ancho: 220,
      alto: 68,
      tamano: 26,
      fondo: COLOR.blanco,
    }).setDepth(12);
  }

  /** @param {number} w @param {number} y @param {any} m */
  tarjeta(w, y, m) {
    const margen = 40;
    const ancho = w - margen * 2;

    this.add
      .rectangle(w / 2, y, ancho, 140, 0x000000, 0.42)
      .setStrokeStyle(m.completada ? 3 : 1, m.completada ? HEX.verde : HEX.blanco, m.completada ? 1 : 0.3)
      .setDepth(9);

    this.add
      .text(margen + 26, y - 44, m.texto, estilo(23, COLOR.blanco, {
        fontStyle: '400',
        wordWrap: { width: ancho - 120 },
      }))
      .setOrigin(0, 0)
      .setDepth(10);

    // Progreso: barra + números. Se recorta a la meta para que una misión
    // de tipo 'suma' ya cumplida no muestre 53 / 40.
    const hecho = Math.min(m.progreso, m.meta);
    const t = Phaser.Math.Clamp(m.meta > 0 ? hecho / m.meta : 0, 0, 1);
    const barraW = ancho - 52;
    const barraX = margen + 26;
    const barraY = y + 24;

    this.add
      .rectangle(barraX, barraY, barraW, 14, 0xffffff, 0.18)
      .setOrigin(0, 0.5)
      .setDepth(10);

    this.add
      .rectangle(barraX, barraY, Math.max(2, barraW * t), 14, m.completada ? HEX.verde : HEX.dorado)
      .setOrigin(0, 0.5)
      .setDepth(11);

    this.add
      .text(barraX, barraY + 20, T.misionesProgreso(hecho, m.meta), estilo(15, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0, 0)
      .setAlpha(0.8)
      .setDepth(10);

    this.add
      .text(
        w - margen - 26,
        barraY + 20,
        m.completada ? T.misionesCompleta : T.misionesPremio(RECOMPENSA),
        estilo(15, m.completada ? COLOR.verde : COLOR.dorado),
      )
      .setOrigin(1, 0)
      .setDepth(10);
  }
}
