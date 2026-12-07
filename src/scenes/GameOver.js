import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { CUPON } from '../config/config.js';
import { T } from '../config/texts.js';
import {
  guardarRecord,
  getRecord,
  sumarDepartamentos,
  sumarConitos,
} from '../services/storage.js';
import { registrarPartida } from '../services/misiones.js';
import { estaDesbloqueada } from '../services/skins.js';
import { audio } from '../services/audio.js';
import Boton, { botonTexto } from '../objects/Boton.js';
import MapaUruguay from '../objects/MapaUruguay.js';
import { fondoNocturno } from '../objects/fondo.js';

const MOTIVOS = {
  choque: T.finChoque,
  derretido: T.finDerretido,
  amanecer: T.finAmanecer,
};

export default class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  /**
   * @param {{puntaje:number, motivo:string, entregas:number, perfectas:number,
   *          conitos:number, departamentos:string[], duracion:number,
   *          comboMax:number, powerups:number}} datos
   */
  init(datos) {
    this.datos = datos;
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;
    const d = this.datos;

    // Persistimos antes de dibujar, así lo que se muestra ya es lo guardado.
    // El orden importa: los 19 departamentos se chequean después de sumar
    // los de esta partida, si no el logro se vería una partida tarde.
    const esRecord = guardarRecord(d.puntaje);
    const antesLos19 = estaDesbloqueada('celeste');
    const todosLosDeptos = sumarDepartamentos(d.departamentos);
    if (d.conitos > 0) sumarConitos(d.conitos);

    // Las misiones se evalúan con el resumen de la partida y pagan sus
    // conitos ahí mismo.
    const misiones = registrarPartida({
      perfectas: d.perfectas,
      entregas: d.entregas,
      departamentos: d.departamentos.length,
      comboMax: d.comboMax ?? 1,
      conitos: d.conitos,
      puntaje: d.puntaje,
      powerups: d.powerups ?? 0,
      duracion: d.duracion,
    });

    const logroNuevo = !antesLos19 && estaDesbloqueada('celeste');

    fondoNocturno(this, { estrellas: 40, piso: false });

    this.encabezado(w, h, d, esRecord);
    this.estadisticas(w, h, d);

    // --- mapa de la colección ---
    // El mapa se agrega solo a la escena en su constructor; acá sólo hay
    // que decirle en qué capa va.
    const anchoMapa = Math.min(300, w * 0.42);
    new MapaUruguay(this, w / 2, h * 0.49, anchoMapa, todosLosDeptos, d.departamentos)
      .setDepth(9);

    this.recompensas(w, h, d, misiones);
    this.bloqueCupon(w, h, d);

    // --- botones ---
    new Boton(this, w / 2, h * 0.862, T.finDeNuevo, () => this.scene.start('Game'), {
      ancho: 300,
      alto: 80,
      tamano: 30,
    }).setDepth(10);

    botonTexto(this, w * 0.32, h * 0.928, T.finMenu, () => this.scene.start('Menu'), 20).setDepth(10);
    botonTexto(this, w * 0.68, h * 0.928, T.menuSkins, () => this.scene.start('Skins'), 20).setDepth(10);

    if (logroNuevo) this.celebrarLogro(w, h);
    else if (misiones.completadas.length > 0) audio.sfx('logro');
  }

  encabezado(w, h, d, esRecord) {
    this.add
      .text(w / 2, h * 0.085, MOTIVOS[d.motivo] ?? T.finChoque, estilo(26, COLOR.blanco, {
        fontStyle: '400',
      }))
      .setOrigin(0.5)
      .setAlpha(0.85)
      .setDepth(10);

    const puntaje = this.add
      .text(w / 2, h * 0.155, '0', estilo(78, COLOR.dorado))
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
      .text(w / 2, h * 0.198, T.finPuntaje.toUpperCase(), estilo(14, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.6)
      .setDepth(10);

    if (esRecord) {
      const r = this.add
        .text(w / 2, h * 0.232, T.finRecordNuevo, estilo(24, COLOR.verde))
        .setOrigin(0.5)
        .setDepth(10);
      this.tweens.add({ targets: r, scale: 1.12, duration: 520, yoyo: true, repeat: -1 });
    } else {
      this.add
        .text(w / 2, h * 0.232, `${T.finRecord}: ${getRecord()}`, estilo(20, COLOR.blanco, {
          fontStyle: '400',
        }))
        .setOrigin(0.5)
        .setAlpha(0.7)
        .setDepth(10);
    }
  }

  estadisticas(w, h, d) {
    const y = h * 0.295;
    const filas = [
      [String(d.entregas), 'entregas'],
      [String(d.perfectas), 'perfectas'],
      [`x${d.comboMax ?? 1}`, 'combo'],
    ];

    filas.forEach(([valor, etiqueta], i) => {
      const x = w * (0.22 + i * 0.28);
      this.add.text(x, y, valor, estilo(34)).setOrigin(0.5).setDepth(10);
      this.add
        .text(x, y + 30, etiqueta.toUpperCase(), estilo(13, COLOR.blanco, { fontStyle: '400' }))
        .setOrigin(0.5)
        .setAlpha(0.6)
        .setDepth(10);
    });
  }

  /**
   * Lo que te llevás de la partida: conitos (los juntados más los que
   * pagaron las misiones) y las misiones que se completaron.
   *
   * La colección de departamentos no se repite acá: ya la dice el
   * contador que el propio mapa dibuja justo arriba.
   */
  recompensas(w, h, d, misiones) {
    const y = h * 0.7;

    const total = d.conitos + misiones.conitosGanados;
    this.add
      .text(w / 2, y, T.finConitos(total), estilo(22, COLOR.dorado))
      .setOrigin(0.5)
      .setDepth(10);

    if (!misiones.completadas.length) return;

    const linea =
      misiones.completadas.length === 1
        ? `${T.misionCumplida} ${misiones.completadas[0].texto}`
        : `${misiones.completadas.length} misiones cumplidas`;

    this.add
      .text(w / 2, y + 28, linea, estilo(16, COLOR.verde, {
        fontStyle: '400',
        align: 'center',
        wordWrap: { width: w - 100 },
      }))
      .setOrigin(0.5)
      .setDepth(10);
  }

  /** Cartel del logro de los 19 departamentos. Pasa una sola vez por jugador. */
  celebrarLogro(w, h) {
    audio.sfx('logro');

    const c = this.add.container(0, 0).setDepth(150);

    const velo = this.add.rectangle(0, 0, w, h, 0x000000, 0.78).setOrigin(0).setInteractive();

    const titulo = this.add
      .text(w / 2, h * 0.4, T.logroLos19, estilo(34, COLOR.dorado, {
        align: 'center',
        wordWrap: { width: w - 120 },
      }))
      .setOrigin(0.5);

    const premio = this.add
      .text(w / 2, h * 0.47, T.logroLos19Premio, estilo(22, COLOR.blanco, {
        fontStyle: '400',
        align: 'center',
      }))
      .setOrigin(0.5);

    const mochila = this.add
      .image(w / 2, h * 0.58, 'mochilaCeleste')
      .setDisplaySize(120, 180);

    this.tweens.add({
      targets: mochila,
      angle: 6,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const cerrar = new Boton(this, w / 2, h * 0.72, T.tutEmpezar, () => c.destroy(), {
      ancho: 220,
      alto: 68,
      tamano: 28,
    });

    c.add([velo, titulo, premio, mochila, cerrar]);
  }

  /**
   * Bloque del cupón.
   *
   * En esta fase sólo muestra si se alcanzó el puntaje; el formulario, el
   * código único y el backend llegan en la fase 3. El código del cupón
   * nunca se va a generar acá: siempre lo emite el servidor.
   */
  bloqueCupon(w, h, d) {
    const y = h * 0.78;
    const alcanzado = d.puntaje >= CUPON.umbral;

    if (alcanzado) {
      const caja = this.add.rectangle(w / 2, y, w - 70, 92, HEX.dorado).setDepth(9);
      this.tweens.add({ targets: caja, scaleY: 1.04, duration: 900, yoyo: true, repeat: -1 });

      this.add
        .text(w / 2, y - 14, T.cuponGanaste, estilo(25, COLOR.noche, { align: 'center' }))
        .setOrigin(0.5)
        .setDepth(10);

      this.add
        .text(w / 2, y + 20, 'El formulario del cupón llega en la próxima entrega', estilo(13, COLOR.noche, {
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
