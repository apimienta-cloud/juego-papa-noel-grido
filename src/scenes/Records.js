import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { T } from '../config/texts.js';
import {
  RECORDS,
  MEDALLAS,
  PREMIO_MEDALLA,
  getRecords,
  getMedallas,
} from '../services/records.js';
import { getRecord } from '../services/storage.js';
import Boton from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';

/**
 * Récords personales y medallas.
 *
 * La prioridad **Baja** del punto 13 del documento de Grido. Es la
 * pantalla de largo plazo: las misiones te dan algo para hacer hoy, esto
 * te da algo para superar.
 *
 * Entra entera sin scrollear incluso en el alto mínimo que soporta el
 * juego (1150 px lógicos). Las medallas son botones chicos y el detalle
 * de cada una se lee abajo al tocarla: once medallas con su nombre y su
 * pista al lado no entran en ninguna pantalla de celular.
 */
export default class Records extends Phaser.Scene {
  constructor() {
    super('Records');
  }

  /**
   * @param {{encima?:boolean}} [datos] `encima` la abre como capa arriba
   *        del fin de partida, en vez de reemplazar la pantalla.
   */
  init(datos) {
    this.encima = !!datos?.encima;

    // Phaser no limpia los datos de la escena: un `scene.start('Records')`
    // sin argumentos hereda los de la vez anterior y la pantalla se
    // creería una capa cuando ya no hay nada debajo.
    this.scene.settings.data = {};
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    fondoNocturno(this, { estrellas: 35, piso: false });

    this.add
      .text(w / 2, h * 0.085, T.recordsTitulo, estilo(34))
      .setOrigin(0.5)
      .setDepth(10);

    this.mejorPuntaje(w, h);
    this.listaRecords(w, h);
    this.grillaMedallas(w, h);

    new Boton(this, w / 2, h * 0.925, T.opcVolver, () => this.volver(), {
      ancho: 220,
      alto: 68,
      tamano: 26,
      fondo: COLOR.blanco,
    }).setDepth(12);
  }

  /**
   * Volver.
   *
   * Si se abrió como capa desde el fin de partida, se cierra y devuelve
   * esa pantalla tal como estaba. Mandarla al menú sería perderle el
   * cupón al jugador por haber tocado un texto con curiosidad.
   */
  volver() {
    if (this.encima) {
      this.scene.resume('GameOver');
      this.scene.stop();
      return;
    }
    this.scene.start('Menu');
  }

  /** El puntaje va arriba y grande: es el récord que todo el mundo mira. */
  mejorPuntaje(w, h) {
    this.add
      .text(w / 2, h * 0.145, T.recordsMejorPuntaje, estilo(15, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.75)
      .setDepth(10);

    this.add
      .text(w / 2, h * 0.185, String(getRecord()), estilo(52, COLOR.dorado))
      .setOrigin(0.5)
      .setDepth(10);
  }

  /** Los otros récords, en dos columnas. */
  listaRecords(w, h) {
    const guardados = getRecords();
    const hayAlguno = RECORDS.some((r) => (guardados[r.id] ?? 0) > 0);

    if (!hayAlguno && getRecord() === 0) {
      this.add
        .text(w / 2, h * 0.3, T.recordsVacio, estilo(17, COLOR.blanco, {
          fontStyle: '400',
          align: 'center',
          wordWrap: { width: w - 120 },
        }))
        .setOrigin(0.5)
        .setAlpha(0.8)
        .setDepth(10);
      return;
    }

    const y0 = h * 0.25;
    const paso = 56;

    RECORDS.forEach((def, i) => {
      const col = i % 2;
      const fila = Math.floor(i / 2);
      const x = col === 0 ? w * 0.27 : w * 0.73;
      const y = y0 + fila * paso;

      const valor = guardados[def.id] ?? 0;
      const texto = valor > 0
        ? `${def.prefijo ?? ''}${valor}${def.sufijo ?? ''}`
        : '—';

      this.add
        .text(x, y, def.nombre, estilo(13, COLOR.blanco, {
          fontStyle: '400',
          align: 'center',
          wordWrap: { width: w * 0.42 },
        }))
        .setOrigin(0.5, 1)
        .setAlpha(0.7)
        .setDepth(10);

      this.add
        .text(x, y + 6, texto, estilo(26, valor > 0 ? COLOR.dorado : COLOR.blanco))
        .setOrigin(0.5, 0)
        .setAlpha(valor > 0 ? 1 : 0.35)
        .setDepth(10);
    });
  }

  /**
   * Las medallas, como fichas redondas.
   *
   * Seis por fila y sin nombre debajo: el nombre y la pista de la que se
   * toca se leen en el renglón de abajo, que es fijo. Así la grilla no
   * crece con el catálogo y once medallas entran en dos filas.
   */
  grillaMedallas(w, h) {
    const ganadas = new Set(getMedallas());

    // Un solo panel detrás de todo el bloque de medallas. De esta altura
    // para abajo el fondo tiene edificios y la guirnalda de luces, que
    // pasa justo por la segunda fila de fichas: sin el panel, las
    // medallas apagadas se confunden con las lamparitas.
    this.add
      .rectangle(w / 2, h * 0.655, w - 40, h * 0.43, 0x0d0838, 0.72)
      .setOrigin(0.5)
      .setDepth(8);

    const yTitulo = h * 0.47;
    this.add
      .text(w / 2, yTitulo, T.recordsMedallas, estilo(22))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(w / 2, yTitulo + 28, T.recordsMedallasCuenta(ganadas.size, MEDALLAS.length), estilo(15, COLOR.dorado))
      .setOrigin(0.5)
      .setDepth(10);

    const porFila = 6;
    const paso = 104;
    const radio = 29;
    const y0 = h * 0.57;

    MEDALLAS.forEach((m, i) => {
      const col = i % porFila;
      const fila = Math.floor(i / porFila);
      // Las filas incompletas van centradas: la última fila con cinco
      // medallas pegada a la izquierda se ve como un error de maqueta.
      const enEstaFila = Math.min(porFila, MEDALLAS.length - fila * porFila);
      const x = w / 2 + (col - (enEstaFila - 1) / 2) * paso;
      const y = y0 + fila * 92;

      this.ficha(x, y, radio, m, ganadas.has(m.id));
    });

    // Renglón de detalle. Arranca mostrando la primera que falta, que es
    // la que conviene que el jugador lea.
    const primeraQueFalta = MEDALLAS.find((m) => !ganadas.has(m.id)) ?? MEDALLAS[0];

    this.detalleNombre = this.add
      .text(w / 2, h * 0.775, '', estilo(21, COLOR.dorado, { align: 'center' }))
      .setOrigin(0.5)
      .setDepth(10);

    this.detallePista = this.add
      .text(w / 2, h * 0.808, '', estilo(16, COLOR.blanco, {
        fontStyle: '400',
        align: 'center',
        wordWrap: { width: w - 110 },
      }))
      .setOrigin(0.5, 0)
      .setAlpha(0.8)
      .setDepth(10);

    this.mostrarDetalle(primeraQueFalta, ganadas.has(primeraQueFalta.id));
  }

  /**
   * Una ficha de medalla.
   * @param {number} x @param {number} y @param {number} radio
   * @param {any} m @param {boolean} ganada
   */
  ficha(x, y, radio, m, ganada) {
    const color = parseInt(m.color.slice(1), 16);

    const aro = this.add
      .circle(x, y, radio, ganada ? color : 0x000000, ganada ? 1 : 0.35)
      .setStrokeStyle(2, ganada ? 0xffffff : HEX.blanco, ganada ? 0.9 : 0.25)
      .setDepth(10);

    // La inicial dentro, oscura sobre el color cuando está ganada: una
    // medalla apagada tiene que leerse como apagada de lejos.
    const letra = this.add
      .text(x, y, m.nombre.slice(0, 1).toUpperCase(), estilo(24, ganada ? COLOR.noche : COLOR.blanco))
      .setOrigin(0.5)
      .setAlpha(ganada ? 1 : 0.3)
      .setDepth(11);

    // Zona sensible más grande que la ficha: 58 px de diámetro es chico
    // para un dedo.
    const toque = this.add
      .circle(x, y, radio + 12, 0xffffff, 0)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);

    toque.on('pointerup', () => {
      this.tweens.add({ targets: [aro, letra], scale: 1.12, duration: 90, yoyo: true });
      this.mostrarDetalle(m, ganada);
    });
  }

  /** @param {any} m @param {boolean} ganada */
  mostrarDetalle(m, ganada) {
    this.detalleNombre.setText(m.nombre);
    this.detallePista.setText(
      ganada ? m.pista : `${T.medallaBloqueada} · ${m.pista} · ${T.medallaPremio(PREMIO_MEDALLA)}`,
    );
    this.detalleNombre.setColor(ganada ? COLOR.dorado : COLOR.blanco);
    this.detalleNombre.setAlpha(ganada ? 1 : 0.65);
  }
}
