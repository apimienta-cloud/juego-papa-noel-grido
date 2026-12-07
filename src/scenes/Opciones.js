import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { T } from '../config/texts.js';
import {
  getSonido,
  getEfectosReducidos,
  setEfectosReducidos,
  getVibracion,
  setVibracion,
  vibrar,
} from '../services/storage.js';
import { getConsentimiento, setConsentimiento } from '../services/storage.js';
import { audio } from '../services/audio.js';
import { hayMedicion, arrancarMedicion, pararMedicion } from '../services/analitica.js';
import Boton, { botonTexto } from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';

/**
 * Opciones y accesibilidad.
 *
 * Tres interruptores, nada más: sonido, efectos reducidos y vibración.
 * Los tres se guardan en localStorage y los lee el resto del juego.
 *
 * "Efectos reducidos" arranca prendido solo si el sistema operativo pide
 * `prefers-reduced-motion`, así quien ya lo configuró no tiene que
 * pedirlo de nuevo acá.
 */
export default class Opciones extends Phaser.Scene {
  constructor() {
    super('Opciones');
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    fondoNocturno(this, { estrellas: 30, piso: false });

    this.add
      .text(w / 2, h * 0.13, T.opcionesTitulo, estilo(38))
      .setOrigin(0.5)
      .setDepth(10);

    const soportaVibracion = typeof navigator !== 'undefined' && 'vibrate' in navigator;

    const filas = [
      {
        titulo: T.opcSonido,
        ayuda: '',
        valor: () => getSonido(),
        set: (v) => audio.setMute(!v),
      },
      {
        titulo: T.opcEfectos,
        ayuda: T.opcEfectosAyuda,
        valor: () => getEfectosReducidos(),
        set: (v) => setEfectosReducidos(v),
      },
      {
        titulo: T.opcVibracion,
        ayuda: T.opcVibracionAyuda,
        valor: () => getVibracion(),
        set: (v) => {
          setVibracion(v);
          if (v) vibrar(30);
        },
        disponible: soportaVibracion,
      },
    ];

    // Cuarta fila sólo si hay algo que medir. Si Grido todavía no puso los
    // IDs, un interruptor de medición que no mide nada confunde.
    if (hayMedicion()) {
      filas.push({
        titulo: T.consentCambiar,
        ayuda: T.consentOpcAyuda,
        valor: () => getConsentimiento() === 'si',
        set: (v) => {
          setConsentimiento(v ? 'si' : 'no');
          if (v) arrancarMedicion();
          else pararMedicion();
        },
      });
    }

    // Con cuatro filas el paso se achica para que no se coman los enlaces
    // de abajo en las pantallas más cortas (alto lógico 1150).
    const paso = filas.length > 3 ? 126 : 140;
    filas.forEach((fila, i) => this.interruptor(w, h * 0.25 + i * paso, fila));

    // Dos atajos que no son interruptores pero tampoco merecen pantalla
    // propia en el menú: el tutorial, que ya se mostró solo la primera vez,
    // y los legales, que casi nadie abre pero tienen que estar a un toque.
    botonTexto(
      this,
      w / 2,
      h * 0.705,
      T.menuComoSeJuega,
      () => this.scene.start('Tutorial', { volverA: 'Opciones' }),
      20,
    ).setDepth(12);

    botonTexto(
      this,
      w / 2,
      h * 0.765,
      T.menuLegales,
      () => this.scene.start('Legales', { volverA: 'Opciones' }),
      20,
    ).setDepth(12);

    new Boton(this, w / 2, h * 0.87, T.opcVolver, () => this.scene.start('Menu'), {
      ancho: 220,
      alto: 68,
      tamano: 26,
      fondo: COLOR.blanco,
    }).setDepth(12);
  }

  /**
   * @param {number} w
   * @param {number} y
   * @param {{titulo:string, ayuda:string, valor:() => boolean, set:(v:boolean) => void, disponible?:boolean}} fila
   */
  interruptor(w, y, fila) {
    const margen = 50;
    const disponible = fila.disponible ?? true;
    let valor = fila.valor();

    this.add
      .rectangle(w / 2, y, w - margen * 2, 110, 0x000000, 0.4)
      .setStrokeStyle(1, HEX.blanco, 0.25)
      .setDepth(9);

    this.add
      .text(margen + 28, y - (fila.ayuda ? 26 : 12), fila.titulo, estilo(24, disponible ? COLOR.blanco : COLOR.gris))
      .setOrigin(0, 0)
      .setDepth(10);

    if (fila.ayuda) {
      this.add
        .text(margen + 28, y + 8, fila.ayuda, estilo(15, COLOR.blanco, { fontStyle: '400' }))
        .setOrigin(0, 0)
        .setAlpha(0.6)
        .setDepth(10);
    }

    // Interruptor dibujado a mano: una pastilla y un círculo que se corre.
    const cx = w - margen - 72;
    const pastilla = this.add
      .rectangle(cx, y, 96, 46, valor ? HEX.verde : 0x555566)
      .setDepth(10)
      .setAlpha(disponible ? 1 : 0.4);

    const perilla = this.add
      .circle(cx + (valor ? 22 : -22), y, 19, 0xffffff)
      .setDepth(11)
      .setAlpha(disponible ? 1 : 0.4);

    const estado = this.add
      .text(cx, y + 36, valor ? T.opcSi : T.opcNo, estilo(13, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.7)
      .setDepth(10);

    if (!disponible) return;

    // La zona sensible cubre toda la fila, no sólo el interruptor.
    const zona = this.add
      .rectangle(w / 2, y, w - margen * 2, 110, 0x000000, 0)
      .setDepth(12)
      .setInteractive({ useHandCursor: true });

    zona.on('pointerup', () => {
      valor = !valor;
      fila.set(valor);
      pastilla.setFillStyle(valor ? HEX.verde : 0x555566);
      estado.setText(valor ? T.opcSi : T.opcNo);
      this.tweens.add({
        targets: perilla,
        x: cx + (valor ? 22 : -22),
        duration: 140,
        ease: 'Quad.easeOut',
      });
      audio.desbloquear();
      audio.sfx('boton');
    });
  }
}
