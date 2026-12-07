import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { VISTA } from '../config/config.js';
import { T, DEPARTAMENTOS } from '../config/texts.js';
import { getRecord, getDepartamentos, getSonido, setSonido } from '../services/storage.js';
import Boton, { botonTexto } from '../objects/Boton.js';

export default class Menu extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    this.fondo(w, h);

    // Papá Noel festejando, bien grande: es el personaje de la campaña y
    // lo primero que tiene que reconocer la gente al abrir el link.
    const pn = this.add
      .image(w / 2 + 10, h * 0.52, 'pnFestejo')
      .setOrigin(0.5)
      .setDisplaySize(255 * 0.95, 420 * 0.95)
      .setDepth(5);

    this.tweens.add({
      targets: pn,
      y: pn.y - 14,
      duration: 1900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Título de campaña.
    this.add
      .image(w / 2, h * 0.17, 'tituloFiestas')
      .setOrigin(0.5)
      .setDisplaySize(Math.min(600, w - 60), Math.min(600, w - 60) * (145 / 680))
      .setDepth(6);

    this.add
      .text(w / 2, h * 0.245, T.menuBajada, estilo(21, COLOR.blanco, {
        align: 'center',
        fontStyle: '400',
      }))
      .setOrigin(0.5)
      .setAlpha(0.9)
      .setDepth(6);

    // Botón principal.
    new Boton(this, w / 2, h * 0.775, T.menuJugar, () => this.scene.start('Game'), {
      ancho: 300,
      alto: 86,
      tamano: 36,
    }).setDepth(10);

    this.marcadores(w, h);
    this.botoneraSecundaria(w, h);
    this.panelAyuda(w, h);
  }

  fondo(w, h) {
    const cielo = this.add.graphics().setDepth(0);
    cielo.fillGradientStyle(HEX.nocheProfunda, HEX.nocheProfunda, HEX.azul, HEX.azulClaro, 1);
    cielo.fillRect(0, 0, w, h);

    for (let i = 0; i < 60; i++) {
      this.add
        .image(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h * 0.75), 'tex-estrella')
        .setScale(Phaser.Math.FloatBetween(0.5, 1.5))
        .setAlpha(Phaser.Math.FloatBetween(0.25, 0.9))
        .setDepth(1);
    }

    this.add
      .tileSprite(0, h - VISTA.margenSuelo - 200, w, 260, 'tex-skyline')
      .setOrigin(0, 0)
      .setDepth(2)
      .setAlpha(0.75);

    this.add
      .tileSprite(0, h - VISTA.margenSuelo + 40, w, 180, 'tex-suelo')
      .setOrigin(0, 0)
      .setDepth(3);

    this.add
      .image(w / 2, 0, 'guirnalda')
      .setDisplaySize(w + 40, 86)
      .setOrigin(0.5, 0)
      .setDepth(4);
  }

  marcadores(w, h) {
    const record = getRecord();
    const visitados = getDepartamentos().length;

    const y = h * 0.912;

    if (record > 0) {
      this.add
        .text(w / 2, y, `${T.finRecord}: ${record}`, estilo(22, COLOR.dorado))
        .setOrigin(0.5)
        .setDepth(10);
    }

    this.add
      .text(
        w / 2,
        y + (record > 0 ? 32 : 0),
        `${visitados} de ${DEPARTAMENTOS.length} departamentos`,
        estilo(17, COLOR.blanco, { fontStyle: '400' }),
      )
      .setOrigin(0.5)
      .setAlpha(0.75)
      .setDepth(10);
  }

  botoneraSecundaria(w, h) {
    // Sonido: se recuerda entre sesiones.
    this.sonidoActivo = getSonido();
    this.sound.mute = !this.sonidoActivo;

    const icono = this.add
      .text(w - 44, VISTA.techo + 10, this.sonidoActivo ? '♪' : '✕', estilo(30))
      .setOrigin(0.5)
      .setPadding(16, 16, 16, 16)
      .setDepth(12)
      .setInteractive({ useHandCursor: true });

    icono.on('pointerup', () => {
      this.sonidoActivo = !this.sonidoActivo;
      setSonido(this.sonidoActivo);
      this.sound.mute = !this.sonidoActivo;
      icono.setText(this.sonidoActivo ? '♪' : '✕');
    });

    botonTexto(this, w / 2, h * 0.845, T.menuComoSeJuega, () => this.mostrarAyuda(true), 19)
      .setDepth(10);
  }

  panelAyuda(w, h) {
    const c = this.add.container(0, 0).setDepth(50).setVisible(false);

    const fondo = this.add
      .rectangle(0, 0, w, h, 0x000000, 0.86)
      .setOrigin(0)
      .setInteractive();

    const lineas = [
      ['Volar', T.tutVolar.replace('\n', ' ')],
      ['Bajar', T.tutSoltar],
      ['Entregar', T.tutTirar.replace('\n', ' ')],
      ['Calor', T.tutDerretido.replace('\n', ' ')],
    ];

    const titulo = this.add
      .text(w / 2, h * 0.24, T.menuComoSeJuega, estilo(34))
      .setOrigin(0.5);

    const items = lineas.map(([clave, texto], i) => {
      const y = h * 0.34 + i * 86;
      const t1 = this.add.text(70, y, clave.toUpperCase(), estilo(16, COLOR.dorado)).setOrigin(0, 0);
      const t2 = this.add
        .text(70, y + 24, texto, estilo(23, COLOR.blanco, {
          fontStyle: '400',
          wordWrap: { width: w - 140 },
        }))
        .setOrigin(0, 0);
      return [t1, t2];
    });

    const cerrar = new Boton(this, w / 2, h * 0.78, T.tutEmpezar, () => this.mostrarAyuda(false), {
      ancho: 220,
      alto: 68,
      tamano: 28,
    });

    c.add([fondo, titulo, ...items.flat(), cerrar]);
    this.ayuda = c;
  }

  mostrarAyuda(visible) {
    this.ayuda.setVisible(visible);
  }
}
