import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { T } from '../config/texts.js';
import { getConitos } from '../services/storage.js';
import {
  SKINS,
  comprar,
  elegirSkin,
  estaDesbloqueada,
  getSkinElegida,
} from '../services/skins.js';
import { audio } from '../services/audio.js';
import Boton from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';

/**
 * Pantalla de mochilas.
 *
 * Las skins son variantes de la mochila-freezer y no del personaje: el
 * Papá Noel es un render de marca y no se toca. La mochila la dibujamos
 * nosotros, así que ahí sí hay colores para desbloquear.
 *
 * La grilla se redibuja entera después de cada compra. Son cinco tarjetas:
 * no vale la pena hilar más fino.
 */
export default class Skins extends Phaser.Scene {
  constructor() {
    super('Skins');
  }

  create() {
    this.w = this.scale.width;
    this.h = this.scale.height;

    fondoNocturno(this, { estrellas: 35, piso: false });

    this.add
      .text(this.w / 2, this.h * 0.11, T.skinsTitulo, estilo(38))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(this.w / 2, this.h * 0.155, T.skinsBajada, estilo(17, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.8)
      .setDepth(10);

    this.saldo = this.add
      .text(this.w / 2, this.h * 0.2, '', estilo(22, COLOR.dorado))
      .setOrigin(0.5)
      .setDepth(10);

    this.grilla = this.add.container(0, 0).setDepth(10);

    this.aviso = this.add
      .text(this.w / 2, this.h * 0.845, '', estilo(20, COLOR.rojo))
      .setOrigin(0.5)
      .setDepth(11);

    new Boton(this, this.w / 2, this.h * 0.915, T.opcVolver, () => this.scene.start('Menu'), {
      ancho: 220,
      alto: 68,
      tamano: 26,
      fondo: COLOR.blanco,
    }).setDepth(12);

    this.dibujar();
  }

  dibujar() {
    this.grilla.removeAll(true);
    this.saldo.setText(T.skinsConitos(getConitos()));

    const elegida = getSkinElegida().id;
    const cols = 3;
    const anchoCelda = this.w / cols;
    const y0 = this.h * 0.3;
    const altoCelda = 236;

    SKINS.forEach((skin, i) => {
      const col = i % cols;
      const fila = Math.floor(i / cols);
      const cx = anchoCelda * (col + 0.5);
      const cy = y0 + fila * altoCelda;

      const abierta = estaDesbloqueada(skin.id);
      const enUso = abierta && skin.id === elegida;

      const tarjeta = this.add
        .rectangle(cx, cy, anchoCelda - 22, altoCelda - 24, 0x000000, 0.4)
        .setStrokeStyle(enUso ? 4 : 2, enUso ? HEX.dorado : HEX.blanco, enUso ? 1 : 0.35)
        .setInteractive({ useHandCursor: true });

      // Se muestra el personaje de la skin si está dibujado, y si no la
      // mochila suelta. Hoy sólo existe el de la clásica, así que las
      // otras cuatro siguen mostrando su mochila: es menos mentira que
      // mostrar cinco veces el mismo repartidor.
      const hayPersonaje = this.textures.exists(skin.personaje);
      const mochila = this.add
        .image(cx, cy - 34, hayPersonaje ? skin.personaje : skin.textura)
        .setDisplaySize(hayPersonaje ? 113 : 80, 120)
        .setAlpha(abierta ? 1 : 0.3);

      const nombre = this.add
        .text(cx, cy + 46, skin.nombre, estilo(19, abierta ? COLOR.blanco : COLOR.gris))
        .setOrigin(0.5);

      // Debajo del nombre va el estado: en uso, el precio, o el logro
      // que falta. Nunca las tres cosas a la vez.
      let pie = T.skinsElegir;
      let colorPie = COLOR.celeste;
      if (enUso) {
        pie = T.skinsElegida;
        colorPie = COLOR.dorado;
      } else if (!abierta) {
        pie = skin.logro ? T.skinsLogro : T.skinsComprar(skin.precio);
        colorPie = skin.logro ? COLOR.gris : COLOR.dorado;
      }

      const estado = this.add
        .text(cx, cy + 72, pie, estilo(13, colorPie, {
          fontStyle: '400',
          align: 'center',
          wordWrap: { width: anchoCelda - 40 },
        }))
        .setOrigin(0.5, 0);

      if (!abierta) {
        const candado = this.add.text(cx + 62, cy - 80, '🔒', estilo(20)).setOrigin(0.5);
        this.grilla.add(candado);
      }

      tarjeta.on('pointerup', () => this.tocar(skin));

      this.grilla.add([tarjeta, mochila, nombre, estado]);
    });
  }

  /** @param {{id:string, logro?:string}} skin */
  tocar(skin) {
    this.aviso.setText('');

    if (estaDesbloqueada(skin.id)) {
      elegirSkin(skin.id);
      audio.sfx('boton');
      this.dibujar();
      return;
    }

    const r = comprar(skin.id);
    if (r.ok) {
      elegirSkin(skin.id);
      audio.sfx('logro');
      this.dibujar();
      return;
    }

    this.aviso.setText(r.motivo === 'esLogro' ? T.skinsLogro : T.skinsSinConitos);
    audio.sfx('errada');
  }
}
