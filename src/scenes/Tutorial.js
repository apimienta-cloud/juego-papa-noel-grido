import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { T } from '../config/texts.js';
import { setTutorialVisto } from '../services/storage.js';
import { audio } from '../services/audio.js';
import Boton, { botonTexto } from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';

/**
 * Tutorial de cuatro pasos.
 *
 * Es ilustrado y no jugable a propósito. Un tutorial interactivo dentro
 * del runner suena mejor, pero en una promo que se abre desde una story
 * de Instagram cada segundo antes de la primera partida es gente que se
 * va: cuatro pantallas que se pasan tocando cuesta unos ocho segundos y
 * se puede saltear desde la primera.
 *
 * Se muestra una sola vez (queda marcado en localStorage) y se puede
 * volver a ver desde el menú.
 */

/** Cada paso dice qué dibujar además del texto. */
const PASOS = [
  { titulo: 'Volar', texto: T.tutVolar, dibujo: 'izquierda' },
  { titulo: 'Bajar', texto: T.tutSoltar, dibujo: 'soltar' },
  { titulo: 'Entregar', texto: T.tutTirar, dibujo: 'derecha' },
  { titulo: 'Calor', texto: T.tutDerretido, dibujo: 'calor' },
];

export default class Tutorial extends Phaser.Scene {
  constructor() {
    super('Tutorial');
  }

  /** @param {{volverA?:string}} datos a dónde ir al terminar */
  init(datos) {
    this.volverA = datos?.volverA ?? 'Game';
    this.paso = 0;
  }

  create() {
    this.w = this.scale.width;
    this.h = this.scale.height;

    fondoNocturno(this, { estrellas: 40, guirnalda: true });

    this.add
      .text(this.w / 2, this.h * 0.12, T.tutTitulo, estilo(36))
      .setOrigin(0.5)
      .setDepth(10);

    this.contador = this.add
      .text(this.w / 2, this.h * 0.165, '', estilo(16, COLOR.dorado, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setDepth(10);

    // Capa donde vive el dibujo del paso actual: se vacía en cada avance.
    this.lienzo = this.add.container(0, 0).setDepth(8);

    this.subtitulo = this.add
      .text(this.w / 2, this.h * 0.235, '', estilo(18, COLOR.dorado))
      .setOrigin(0.5)
      .setDepth(10);

    this.texto = this.add
      .text(this.w / 2, this.h * 0.285, '', estilo(30, COLOR.blanco, {
        align: 'center',
        fontStyle: '400',
        wordWrap: { width: this.w - 120 },
      }))
      .setOrigin(0.5, 0)
      .setDepth(10);

    this.add
      .text(this.w / 2, this.h * 0.955, T.tutDesktop, estilo(14, COLOR.blanco, {
        align: 'center',
        fontStyle: '400',
      }))
      .setOrigin(0.5)
      .setAlpha(0.55)
      .setDepth(10);

    this.boton = new Boton(this, this.w / 2, this.h * 0.845, T.tutSiguiente, () => this.avanzar(), {
      ancho: 260,
      alto: 76,
      tamano: 30,
    });
    this.boton.setDepth(12);

    // 0,927 y no 0,898: la zona sensible de Boton es 32 px más alta que
    // el dibujo, así que a 0,898 el borde de arriba de "Saltear" caía
    // dentro del botón grande y un toque ahí avanzaba en vez de saltear.
    this.saltear = botonTexto(this, this.w / 2, this.h * 0.927, T.tutSaltear, () => this.terminar(), 18);
    this.saltear.setDepth(12);

    // Toda la pantalla avanza, no sólo el botón: así quien ya entendió
    // pasa los cuatro pasos con cuatro toques en cualquier parte.
    this.input.on('pointerdown', (p) => {
      audio.desbloquear();
      // El botón y el "saltear" manejan su propio toque.
      if (p.y > this.h * 0.79) return;
      this.avanzar();
    });

    this.mostrarPaso();
  }

  mostrarPaso() {
    const paso = PASOS[this.paso];

    this.contador.setText(T.tutPaso(this.paso + 1, PASOS.length));
    this.subtitulo.setText(paso.titulo.toUpperCase());
    this.texto.setText(paso.texto);

    this.boton.etiqueta.setText(
      this.paso === PASOS.length - 1 ? T.tutEmpezar : T.tutSiguiente,
    );

    this.lienzo.removeAll(true);
    this.dibujar(paso.dibujo);
  }

  /** @param {string} cual */
  dibujar(cual) {
    const { w, h } = this;
    const cy = h * 0.55;

    if (cual === 'izquierda' || cual === 'derecha' || cual === 'soltar') {
      // Esquema del celular con la mitad que hay que tocar resaltada.
      const pw = 280;
      const ph = 400;
      const px = w / 2 - pw / 2;
      const py = cy - ph / 2;

      const marco = this.add
        .rectangle(w / 2, cy, pw, ph, 0x000000, 0.45)
        .setStrokeStyle(3, HEX.blanco, 0.6);
      this.lienzo.add(marco);

      if (cual !== 'soltar') {
        const izquierda = cual === 'izquierda';
        const zona = this.add
          .rectangle(
            izquierda ? px : px + pw / 2,
            py,
            pw / 2,
            ph,
            izquierda ? HEX.celeste : HEX.dorado,
            0.3,
          )
          .setOrigin(0, 0);
        this.lienzo.add(zona);

        this.tweens.add({
          targets: zona,
          alpha: 0.62,
          duration: 620,
          yoyo: true,
          repeat: -1,
        });

        const etiqueta = this.add
          .text(
            izquierda ? px + pw / 4 : px + (pw * 3) / 4,
            py + ph - 34,
            izquierda ? T.tutIzquierda : T.tutDerecha,
            estilo(14, COLOR.blanco, { fontStyle: '400', align: 'center' }),
          )
          .setOrigin(0.5);
        this.lienzo.add(etiqueta);
      }

      // Papá Noel adentro del "celular", subiendo o cayendo. La mochila
      // va primero porque dentro de un container el orden de agregado es
      // el orden de dibujado.
      const mochila = this.add
        .image(w / 2 - 68, cy + 14, 'mochilaClasica')
        .setDisplaySize(48, 72);
      this.lienzo.add(mochila);

      const pn = this.add
        .image(w / 2 - 20, cy, cual === 'soltar' ? 'pnChoque' : 'pnVuelo')
        .setDisplaySize(118, 172);
      this.lienzo.add(pn);

      this.tweens.add({
        targets: [pn, mochila],
        y: cual === 'soltar' ? '+=70' : '-=70',
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      if (cual === 'derecha') this.dibujarConoVolando(w / 2 - 20, cy);
      return;
    }

    if (cual === 'calor') {
      // Barra de calor como la del HUD, llenándose, y un cono al lado.
      const barraW = 360;
      const x = w / 2 - barraW / 2;

      const etiqueta = this.add
        .text(w / 2, cy - 136, T.hudCalor, estilo(18, COLOR.blanco, { fontStyle: '400' }))
        .setOrigin(0.5);

      const fondo = this.add
        .rectangle(x, cy - 100, barraW, 22, 0xffffff, 0.2)
        .setOrigin(0, 0.5);

      const barra = this.add
        .rectangle(x, cy - 100, barraW * 0.25, 22, HEX.celeste)
        .setOrigin(0, 0.5);

      this.lienzo.add([etiqueta, fondo, barra]);

      // Sube hasta el rojo y vuelve: muestra el ciclo entero, que es
      // justamente lo que hay que entender (se llena solo, entregar lo baja).
      this.tweens.add({
        targets: barra,
        width: barraW,
        duration: 2200,
        yoyo: true,
        hold: 300,
        repeat: -1,
        ease: 'Sine.easeInOut',
        onUpdate: () => {
          const t = barra.width / barraW;
          barra.setFillStyle(t > 0.72 ? HEX.rojo : t > 0.45 ? HEX.dorado : HEX.celeste);
        },
      });

      const local = this.add
        .image(w / 2, cy + 165, 'tex-sucursal')
        .setOrigin(0.5, 1)
        .setScale(1);
      this.lienzo.add(local);

      this.dibujarConoVolando(w / 2 - 170, cy - 20, w / 2);
    }
  }

  /** Cono cayendo en arco, en loop. Se usa en dos pasos. */
  dibujarConoVolando(x0, y0, xDestino) {
    const cono = this.add.image(x0 + 60, y0 - 10, 'conservadora').setDisplaySize(40, 35);
    this.lienzo.add(cono);

    const destino = xDestino ?? x0 + 220;
    this.tweens.add({
      targets: cono,
      x: destino,
      y: y0 + 120,
      angle: 320,
      duration: 1100,
      repeat: -1,
      repeatDelay: 400,
      ease: 'Quad.easeIn',
      onRepeat: () => {
        cono.setPosition(x0 + 60, y0 - 10).setAngle(0);
      },
    });
  }

  avanzar() {
    audio.sfx('boton');
    if (this.paso >= PASOS.length - 1) {
      this.terminar();
      return;
    }
    this.paso += 1;
    this.mostrarPaso();
  }

  terminar() {
    setTutorialVisto(true);
    this.scene.start(this.volverA);
  }
}
