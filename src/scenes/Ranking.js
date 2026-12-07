import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { RANKING } from '../config/config.js';
import { T } from '../config/texts.js';
import { getAlias } from '../services/storage.js';
import { getRanking, hayBackend } from '../services/api.js';
import Boton, { botonTexto } from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';

/**
 * Ranking semanal.
 *
 * Top 10 de la semana, más el puesto del jugador aunque esté afuera: esa
 * segunda parte es la que hace que alguien vuelva a jugar. Ver sólo a los
 * diez mejores, cuando uno salió 340º, no mueve a nadie.
 *
 * Si no hay backend configurado, la pantalla lo dice y no finge nada. Un
 * ranking falso sería peor que no tener ranking.
 */
export default class Ranking extends Phaser.Scene {
  constructor() {
    super('Ranking');
  }

  /** @param {{volverA?:string}} datos */
  init(datos) {
    this.volverA = datos?.volverA ?? 'Menu';
  }

  create() {
    this.w = this.scale.width;
    this.h = this.scale.height;

    fondoNocturno(this, { estrellas: 35, piso: false });

    this.add
      .text(this.w / 2, this.h * 0.1, T.rankingTitulo, estilo(34))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(this.w / 2, this.h * 0.145, T.rankingBajada, estilo(15, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.7)
      .setDepth(10);

    this.lista = this.add.container(0, 0).setDepth(10);

    this.estado = this.add
      .text(this.w / 2, this.h * 0.4, T.rankingCargando, estilo(19, COLOR.blanco, {
        fontStyle: '400',
        align: 'center',
        wordWrap: { width: this.w - 110 },
      }))
      .setOrigin(0.5)
      .setDepth(10);

    this.pie = this.add
      .text(this.w / 2, this.h * 0.8, '', estilo(20, COLOR.dorado, { align: 'center' }))
      .setOrigin(0.5)
      .setDepth(10);

    new Boton(this, this.w / 2, this.h * 0.915, T.opcVolver, () => this.scene.start(this.volverA), {
      ancho: 220,
      alto: 68,
      tamano: 26,
      fondo: COLOR.blanco,
    }).setDepth(12);

    this.cargar();
  }

  async cargar() {
    if (!hayBackend()) {
      this.estado.setText(T.rankingSinBackend);
      return;
    }

    const r = await getRanking(getAlias());

    if (!r.ok) {
      this.estado.setText(T.rankingError);
      return;
    }

    if (!r.top.length) {
      this.estado.setText(T.rankingVacio);
      this.ofrecerAlias();
      return;
    }

    this.estado.setVisible(false);
    this.dibujar(r);
  }

  /** @param {{top:any[], yo?:any}} r */
  dibujar(r) {
    const { w, h } = this;
    const y0 = h * 0.2;
    const alto = Math.min(46, (h * 0.55) / RANKING.top);
    const miAlias = getAlias();

    r.top.forEach((fila, i) => {
      const y = y0 + i * alto;
      const esMio = miAlias && fila.alias === miAlias;

      if (esMio) {
        this.lista.add(
          this.add.rectangle(w / 2, y, w - 70, alto - 4, HEX.dorado, 0.16),
        );
      }

      // El podio en dorado, el resto en blanco: la jerarquía tiene que
      // leerse sin tener que leer los números.
      const color = i === 0 ? COLOR.dorado : i < 3 ? COLOR.crema : COLOR.blanco;

      this.lista.add(
        this.add
          .text(52, y, `${fila.puesto}`, estilo(20, color))
          .setOrigin(0, 0.5),
      );

      this.lista.add(
        this.add
          .text(104, y, fila.alias, estilo(21, color))
          .setOrigin(0, 0.5),
      );

      if (fila.departamento) {
        this.lista.add(
          this.add
            .text(104, y + 16, fila.departamento, estilo(12, COLOR.blanco, { fontStyle: '400' }))
            .setOrigin(0, 0.5)
            .setAlpha(0.55),
        );
      }

      this.lista.add(
        this.add
          .text(w - 52, y, String(fila.puntaje), estilo(21, color))
          .setOrigin(1, 0.5),
      );
    });

    if (r.yo && r.yo.puesto > RANKING.top) {
      this.pie.setText(`${T.rankingTuPuesto(r.yo.puesto)} · ${r.yo.puntaje}\n${T.rankingFueraDelTop}`);
      this.pie.setStyle({ fontSize: '18px' });
    } else if (!r.yo) {
      this.ofrecerAlias();
    }
  }

  /**
   * Si todavía no eligió apodo, se lo ofrecemos acá y no en medio de la
   * partida: pedirle un nombre a alguien que recién llega es fricción; a
   * alguien que ya está mirando el ranking es una invitación.
   */
  ofrecerAlias() {
    const { w, h } = this;
    this.pie.setText('');

    botonTexto(
      this,
      w / 2,
      h * 0.84,
      getAlias() ? T.rankingCambiarAlias : T.rankingEntrar,
      () => this.scene.start('Alias', { volverA: 'Ranking' }),
      19,
    ).setDepth(12);
  }
}
