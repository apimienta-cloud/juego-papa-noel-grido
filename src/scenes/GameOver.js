import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { CUPON, VISTA } from '../config/config.js';
import { T, DEPARTAMENTOS } from '../config/texts.js';
import {
  guardarRecord,
  getRecord,
  sumarDepartamentos,
  sumarConitos,
} from '../services/storage.js';
import Boton, { botonTexto } from '../objects/Boton.js';

const MOTIVOS = {
  choque: T.finChoque,
  derretido: T.finDerretido,
  amanecer: T.finAmanecer,
};

export default class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  /** @param {{puntaje:number, motivo:string, entregas:number, perfectas:number, conitos:number, departamentos:string[], duracion:number}} datos */
  init(datos) {
    this.datos = datos;
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;
    const d = this.datos;

    // Persistimos antes de dibujar, así lo que se muestra ya es lo guardado.
    const esRecord = guardarRecord(d.puntaje);
    const totalDeptos = sumarDepartamentos(d.departamentos).length;
    if (d.conitos > 0) sumarConitos(d.conitos);

    this.fondo(w, h);

    // --- motivo ---
    this.add
      .text(w / 2, h * 0.13, MOTIVOS[d.motivo] ?? T.finChoque, estilo(26, COLOR.blanco, {
        fontStyle: '400',
      }))
      .setOrigin(0.5)
      .setAlpha(0.85)
      .setDepth(10);

    // --- puntaje ---
    const puntaje = this.add
      .text(w / 2, h * 0.21, '0', estilo(84, COLOR.dorado))
      .setOrigin(0.5)
      .setDepth(10);

    // Contador animado: el número subiendo da una pequeña recompensa.
    this.tweens.addCounter({
      from: 0,
      to: d.puntaje,
      duration: 700,
      ease: 'Cubic.easeOut',
      onUpdate: (tw) => puntaje.setText(String(Math.round(tw.getValue()))),
    });

    this.add
      .text(w / 2, h * 0.265, T.finPuntaje.toUpperCase(), estilo(14, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.6)
      .setDepth(10);

    if (esRecord) {
      const r = this.add
        .text(w / 2, h * 0.305, T.finRecordNuevo, estilo(24, COLOR.verde))
        .setOrigin(0.5)
        .setDepth(10);
      this.tweens.add({ targets: r, scale: 1.12, duration: 520, yoyo: true, repeat: -1 });
    } else {
      this.add
        .text(w / 2, h * 0.305, `${T.finRecord}: ${getRecord()}`, estilo(20, COLOR.blanco, {
          fontStyle: '400',
        }))
        .setOrigin(0.5)
        .setAlpha(0.7)
        .setDepth(10);
    }

    this.estadisticas(w, h, d, totalDeptos);
    this.bloqueCupon(w, h, d);

    // --- botones ---
    new Boton(this, w / 2, h * 0.845, T.finDeNuevo, () => this.scene.start('Game'), {
      ancho: 300,
      alto: 80,
      tamano: 30,
    }).setDepth(10);

    botonTexto(this, w / 2, h * 0.915, T.finMenu, () => this.scene.start('Menu'), 20).setDepth(10);
  }

  fondo(w, h) {
    const cielo = this.add.graphics().setDepth(0);
    cielo.fillGradientStyle(HEX.nocheProfunda, HEX.nocheProfunda, HEX.azul, HEX.azulClaro, 1);
    cielo.fillRect(0, 0, w, h);

    for (let i = 0; i < 40; i++) {
      this.add
        .image(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h), 'tex-estrella')
        .setScale(Phaser.Math.FloatBetween(0.5, 1.4))
        .setAlpha(Phaser.Math.FloatBetween(0.2, 0.8))
        .setDepth(1);
    }

    this.add
      .image(w / 2, 0, 'guirnalda')
      .setDisplaySize(w + 40, 86)
      .setOrigin(0.5, 0)
      .setDepth(4);

    this.add
      .tileSprite(0, h - VISTA.margenSuelo + 60, w, 180, 'tex-suelo')
      .setOrigin(0, 0)
      .setDepth(2);
  }

  estadisticas(w, h, d, totalDeptos) {
    const y = h * 0.38;
    const filas = [
      [String(d.entregas), 'entregas'],
      [String(d.perfectas), 'perfectas'],
      [String(d.departamentos.length), 'deptos'],
    ];

    filas.forEach(([valor, etiqueta], i) => {
      const x = w * (0.22 + i * 0.28);
      this.add.text(x, y, valor, estilo(38)).setOrigin(0.5).setDepth(10);
      this.add
        .text(x, y + 34, etiqueta.toUpperCase(), estilo(13, COLOR.blanco, { fontStyle: '400' }))
        .setOrigin(0.5)
        .setAlpha(0.6)
        .setDepth(10);
    });

    this.add
      .text(
        w / 2,
        y + 76,
        `Colección: ${totalDeptos} de ${DEPARTAMENTOS.length} departamentos`,
        estilo(16, COLOR.blanco, { fontStyle: '400' }),
      )
      .setOrigin(0.5)
      .setAlpha(0.65)
      .setDepth(10);
  }

  /**
   * Bloque del cupón.
   *
   * En esta fase sólo muestra si se alcanzó el puntaje; el formulario, el
   * código único y el backend llegan en la fase 3. El código del cupón
   * nunca se va a generar acá: siempre lo emite el servidor.
   */
  bloqueCupon(w, h, d) {
    const y = h * 0.6;
    const alcanzado = d.puntaje >= CUPON.umbral;

    if (alcanzado) {
      const caja = this.add
        .rectangle(w / 2, y, w - 70, 104, HEX.dorado)
        .setDepth(9);
      this.tweens.add({ targets: caja, scaleY: 1.04, duration: 900, yoyo: true, repeat: -1 });

      this.add
        .text(w / 2, y - 16, T.cuponGanaste, estilo(26, COLOR.noche, { align: 'center' }))
        .setOrigin(0.5)
        .setDepth(10);

      this.add
        .text(w / 2, y + 22, 'El formulario del cupón llega en la próxima entrega', estilo(14, COLOR.noche, {
          fontStyle: '400',
          align: 'center',
        }))
        .setOrigin(0.5)
        .setAlpha(0.75)
        .setDepth(10);
    } else {
      this.add
        .text(w / 2, y, T.cuponFalta(CUPON.umbral - d.puntaje), estilo(18, COLOR.blanco, {
          fontStyle: '400',
          align: 'center',
          wordWrap: { width: w - 110 },
        }))
        .setOrigin(0.5)
        .setAlpha(0.8)
        .setDepth(10);
    }
  }
}
