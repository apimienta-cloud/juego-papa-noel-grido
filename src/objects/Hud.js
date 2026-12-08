import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { CALOR, CONOS, VISTA } from '../config/config.js';
import { T } from '../config/texts.js';

/**
 * HUD de la partida.
 *
 * Criterio de diseño: en un celular, jugando con una mano, el jugador mira
 * el centro de la pantalla. Todo lo que el HUD tiene que comunicar tiene que
 * leerse de reojo, así que va arriba, grande y con color como primer canal
 * de información (la barra de calor cambia de celeste a rojo; el número
 * importa menos que el color).
 *
 * El botón de tirar está abajo a la derecha, dentro del alcance del pulgar,
 * pero además toda la mitad derecha de la pantalla dispara: el botón es
 * sobre todo una señal de dónde tocar.
 */
// Extremos de la barra de calor. Se arman una sola vez: `ValueToColor`
// devuelve un objeto nuevo cada llamada y esto se usó a 60 fps.
const COLOR_FRESCO = Phaser.Display.Color.ValueToColor(HEX.celeste);
const COLOR_TIBIO = Phaser.Display.Color.ValueToColor(HEX.dorado);
const COLOR_CALIENTE = Phaser.Display.Color.ValueToColor(HEX.rojo);

export default class Hud {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    this.scene = scene;
    const w = scene.scale.width;
    const h = scene.scale.height;

    this.contenedor = scene.add.container(0, 0).setDepth(100);

    // Velo oscuro arriba, para que el HUD se lea sobre cualquier fondo.
    const velo = scene.add
      .rectangle(0, 0, w, VISTA.techo, 0x000000, 0.32)
      .setOrigin(0);

    // --- puntaje ---
    this.puntaje = scene.add.text(24, 18, '0', estilo(46)).setOrigin(0, 0);
    const etiquetaPuntos = scene.add
      .text(26, 68, T.hudPuntos, estilo(12, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0, 0)
      .setAlpha(0.65);

    // --- combo ---
    this.combo = scene.add
      .text(w / 2, 44, '', estilo(38, COLOR.dorado))
      .setOrigin(0.5)
      .setAlpha(0);

    // --- stock de conos ---
    this.iconoCono = scene.add
      .image(w - 94, 42, 'conservadora')
      .setDisplaySize(30, 34)
      .setOrigin(0.5);
    this.conos = scene.add
      .text(w - 24, 20, String(CONOS.inicial), estilo(40))
      .setOrigin(1, 0);

    // --- barra de calor ---
    const barraX = 24;
    const barraW = w - 48;
    const barraY = VISTA.techo - 26;

    const fondoBarra = scene.add
      .rectangle(barraX, barraY, barraW, 14, 0xffffff, 0.2)
      .setOrigin(0, 0.5);

    this.barraCalor = scene.add
      .rectangle(barraX, barraY, 1, 14, HEX.celeste)
      .setOrigin(0, 0.5);

    this.etiquetaCalor = scene.add
      .text(barraX, barraY - 18, T.hudCalor, estilo(11, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0, 1)
      .setAlpha(0.65);

    this.barraX = barraX;
    this.barraW = barraW;

    this.contenedor.add([
      velo,
      this.puntaje,
      etiquetaPuntos,
      this.combo,
      this.iconoCono,
      this.conos,
      fondoBarra,
      this.barraCalor,
      this.etiquetaCalor,
    ]);

    this.crearBotonTirar(w, h);
    this.crearCartelDepartamento(w, h);
    this.crearIndicadoresPowerUp();
  }

  /**
   * Indicadores de power-up activo: ícono + barra que se vacía.
   *
   * Cada power-up tiene su renglón fijo, incluso cuando no está activo.
   * Los renglones no se reordenan a propósito: si se acomodaran, agarrar
   * un power-up movería de lugar a los otros y el jugador perdería de
   * vista cuánto le queda del que le importa.
   */
  crearIndicadoresPowerUp() {
    const x = 46;
    const y0 = VISTA.techo + 44;
    const anchoBarra = 76;

    /** @type {Record<string, any>} */
    this.indicadores = {};

    ['doble', 'turbo', 'iman', 'escudo'].forEach((tipo, i) => {
      const y = y0 + i * 54;

      const icono = this.scene.add
        .image(x, y, `tex-pu-${tipo}`)
        .setDisplaySize(38, 38)
        .setDepth(99);

      const fondo = this.scene.add
        .rectangle(x + 26, y, anchoBarra, 8, 0x000000, 0.5)
        .setOrigin(0, 0.5)
        .setDepth(99);

      const barra = this.scene.add
        .rectangle(x + 26, y, anchoBarra, 8, HEX.celeste)
        .setOrigin(0, 0.5)
        .setDepth(100);

      const grupo = [icono, fondo, barra];
      grupo.forEach((o) => o.setVisible(false));

      this.indicadores[tipo] = { grupo, barra, anchoBarra, x, y };
    });

    this.tiposIndicador = Object.keys(this.indicadores);
  }

  /** Dónde está la fila de un power-up, para animarle la llegada. */
  posicionIndicador(tipo) {
    const ind = this.indicadores[tipo];
    return ind ? { x: ind.x, y: ind.y } : null;
  }

  /**
   * @param {Record<string, {restante:number, duracion:number}>} activos
   */
  setPowerUps(activos) {
    // `Object.entries` arma un array por clave, y esto se llama en cada
    // frame mientras hay un power-up activo. La lista de tipos no cambia
    // nunca, así que se recorre la cacheada.
    for (const tipo of this.tiposIndicador) {
      const ind = this.indicadores[tipo];
      const a = activos[tipo];
      const visible = !!a && a.restante > 0;
      ind.grupo.forEach((o) => o.setVisible(visible));
      if (!visible) continue;

      const t = Phaser.Math.Clamp(a.restante / a.duracion, 0, 1);
      ind.barra.width = Math.max(1, ind.anchoBarra * t);
      // Se pone rojo en el último segundo: avisa que se termina.
      ind.barra.setFillStyle(a.restante < 1 ? HEX.rojo : HEX.celeste);
    }
  }

  crearBotonTirar(w, h) {
    const x = w - 104;
    const y = h - 118;

    this.botonAro = this.scene.add
      .circle(x, y, 58, 0xffffff, 0.14)
      .setStrokeStyle(3, HEX.blanco, 0.5)
      .setDepth(100);

    this.botonCono = this.scene.add
      .image(x, y, 'conservadora')
      .setDisplaySize(54, 62)
      .setDepth(101);

    this.botonX = x;
    this.botonY = y;
  }

  /** Feedback táctil del botón al disparar. */
  pulsarBoton() {
    this.scene.tweens.add({
      targets: [this.botonAro, this.botonCono],
      scale: 0.86,
      duration: 70,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  crearCartelDepartamento(w, h) {
    this.cartel = this.scene.add
      .text(w / 2, h * 0.3, '', estilo(34, COLOR.blanco, {
        align: 'center',
        stroke: COLOR.nocheProfunda,
        strokeThickness: 6,
      }))
      .setOrigin(0.5)
      .setAlpha(0)
      .setDepth(102);
  }

  /** @param {string} nombre */
  anunciarDepartamento(nombre) {
    this.cartel.setText(T.hudDepartamento(nombre));
    this.cartel.setScale(0.8);
    this.scene.tweens.killTweensOf(this.cartel);
    this.scene.tweens.add({
      targets: this.cartel,
      alpha: 1,
      scale: 1,
      duration: 260,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: this.cartel,
          alpha: 0,
          delay: 1300,
          duration: 400,
        });
      },
    });
  }

  setPuntaje(valor) {
    this.puntaje.setText(String(Math.round(valor)));
  }

  setConos(valor) {
    this.conos.setText(String(valor));
    const sinStock = valor === 0;
    this.conos.setColor(sinStock ? COLOR.rojo : COLOR.blanco);
    this.botonAro.setAlpha(sinStock ? 0.35 : 1);
    this.botonCono.setAlpha(sinStock ? 0.35 : 1);
  }

  setCombo(valor) {
    if (valor <= 1) {
      this.combo.setAlpha(0);
      return;
    }
    this.combo.setText(T.hudCombo(valor));
    this.combo.setAlpha(1);
    this.combo.setScale(1.35);
    this.scene.tweens.add({
      targets: this.combo,
      scale: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });
  }

  /** @param {number} valor 0..CALOR.max */
  setCalor(valor) {
    const t = Phaser.Math.Clamp(valor / CALOR.max, 0, 1);
    this.barraCalor.width = Math.max(1, this.barraW * t);

    // El color es el canal principal: de celeste (fresco) a rojo (al horno).
    //
    // Esto corre 60 veces por segundo, así que no se arma un Color nuevo
    // cada vez: los extremos están precalculados y el tinte se redondea a
    // 64 pasos. Entre dos frames el cambio no se ve, pero sin redondear
    // `setFillStyle` ensucia el rectángulo en cada frame.
    const paso = Math.round(t * 63);
    if (paso !== this.pasoColorCalor) {
      this.pasoColorCalor = paso;
      const u = paso / 63;
      const color =
        u < 0.5
          ? Phaser.Display.Color.Interpolate.ColorWithColor(
              COLOR_FRESCO,
              COLOR_TIBIO,
              100,
              u * 200,
            )
          : Phaser.Display.Color.Interpolate.ColorWithColor(
              COLOR_TIBIO,
              COLOR_CALIENTE,
              100,
              (u - 0.5) * 200,
            );
      this.barraCalor.setFillStyle(
        Phaser.Display.Color.GetColor(color.r, color.g, color.b),
      );
    }

    const enAviso = valor >= CALOR.umbralAviso;
    if (enAviso && !this.parpadeando) {
      this.parpadeando = true;
      this.tweenAviso = this.scene.tweens.add({
        targets: [this.barraCalor, this.etiquetaCalor],
        alpha: 0.35,
        duration: 260,
        yoyo: true,
        repeat: -1,
      });
    } else if (!enAviso && this.parpadeando) {
      this.parpadeando = false;
      this.tweenAviso?.stop();
      this.barraCalor.setAlpha(1);
      this.etiquetaCalor.setAlpha(0.65);
    }
  }

  /**
   * Texto flotante de feedback ("¡PERFECTA!", "+150"…).
   * @param {number} x
   * @param {number} y
   * @param {string} texto
   * @param {string} color
   */
  flotante(x, y, texto, color = COLOR.blanco) {
    const t = this.scene.add
      .text(x, y, texto, estilo(30, color, {
        stroke: COLOR.nocheProfunda,
        strokeThickness: 5,
      }))
      .setOrigin(0.5)
      .setDepth(103);

    // Estos textos salen en la posición del jugador, que vuela pegado al
    // borde izquierdo. Un aviso largo se comía las primeras letras contra
    // el borde, así que se corre lo justo para que entre entero.
    const margen = 12;
    const mitad = t.displayWidth / 2;
    t.x = Phaser.Math.Clamp(x, margen + mitad, this.scene.scale.width - margen - mitad);

    this.scene.tweens.add({
      targets: t,
      y: y - 70,
      alpha: 0,
      duration: 800,
      ease: 'Quad.easeOut',
      onComplete: () => t.destroy(),
    });
  }
}
