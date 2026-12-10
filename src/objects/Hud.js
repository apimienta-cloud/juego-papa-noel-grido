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
  /**
   * @param {Phaser.Scene} scene
   * @param {() => void} [alPausar] qué hacer al tocar el botón de pausa
   */
  constructor(scene, alPausar = () => {}) {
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

    // --- reloj de la vuelta ---
    //
    // La partida dura quince minutos y eso hay que verlo: sin reloj, el
    // jugador no sabe si le quedan dos minutos o diez, y no puede decidir
    // si vale la pena arriesgarse a volar bajo.
    this.reloj = scene.add
      .text(w / 2, 26, '15:00', estilo(26, COLOR.blanco))
      .setOrigin(0.5, 0);

    // --- combo ---
    this.combo = scene.add
      .text(w / 2, 66, '', estilo(34, COLOR.dorado))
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
    // `setDisplaySize` deja una escala distinta de 1: el pulso la
    // multiplica, así que hay que guardarla para volver a ella.
    this.escalaIcono = this.iconoCono.scaleX;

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
      this.reloj,
      this.combo,
      this.iconoCono,
      this.conos,
      fondoBarra,
      this.barraCalor,
      this.etiquetaCalor,
    ]);

    this.crearBotonPausa(w, alPausar);
    this.crearLetrasGrido();
    this.crearPanelDepartamento(w);
    this.crearCartelDepartamento(w, h);
    this.crearIndicadorVehiculo();
  }

  /**
   * Las letras G-R-I-D-O que se van juntando (punto 10).
   *
   * Van adentro de la franja oscura de arriba y no sueltas sobre el
   * juego: es información que se consulta de reojo y que tiene que
   * leerse igual de bien sobre el cielo, sobre la ciudad o sobre un
   * fogonazo. Apagadas quedan casi transparentes; la que se junta
   * prende en dorado y pega un salto, que es el único momento en que
   * esta fila pide que la miren.
   */
  crearLetrasGrido() {
    const x0 = 26;
    const paso = 28;
    const y = 100;

    this.letras = ['G', 'R', 'I', 'D', 'O'].map((letra, i) =>
      this.scene.add
        .text(x0 + i * paso, y, letra, estilo(23, COLOR.blanco))
        .setOrigin(0, 0.5)
        .setAlpha(0.28),
    );
    this.contenedor.add(this.letras);
  }

  /**
   * @param {string[]} juntadas letras que ya tiene el jugador
   */
  setLetras(juntadas) {
    this.letras.forEach((t) => {
      const tiene = juntadas.includes(t.text);
      const yaEstaba = t.alpha > 0.9;

      t.setColor(tiene ? COLOR.dorado : COLOR.blanco);
      t.setAlpha(tiene ? 1 : 0.28);

      // El salto sólo cuando *recién* se junta, no en cada repintado.
      if (tiene && !yaEstaba) {
        this.scene.tweens.add({
          targets: t,
          scale: 1.5,
          duration: 150,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
      }
    });
  }

  /**
   * Indicador del vehículo activo: ícono, nombre y barra que se vacía.
   *
   * Es uno solo y no una fila por poder, porque los vehículos son
   * excluyentes: nunca hay dos puestos a la vez. Grido lo pidió en el
   * punto 9 ("indicador de tiempo") y en el 11 ("poder activo").
   *
   * El nombre va escrito al lado y no sólo el ícono: a 40 px un camión y
   * un reno se parecen bastante, y el nombre es además lo que la gente
   * repite cuando cuenta la partida.
   */
  crearIndicadorVehiculo() {
    const x = 46;
    const y = VISTA.techo + 46;
    const anchoBarra = 132;

    this.icono = this.scene.add
      .image(x, y, 'tex-regalo')
      .setDisplaySize(44, 44)
      .setDepth(100);

    this.nombreVehiculo = this.scene.add
      .text(x + 28, y - 20, '', estilo(20, COLOR.blanco))
      .setOrigin(0, 0.5)
      .setDepth(100);

    this.fondoVehiculo = this.scene.add
      .rectangle(x + 28, y + 10, anchoBarra, 9, 0x000000, 0.55)
      .setOrigin(0, 0.5)
      .setDepth(99);

    this.barraVehiculo = this.scene.add
      .rectangle(x + 28, y + 10, anchoBarra, 9, HEX.dorado)
      .setOrigin(0, 0.5)
      .setDepth(100);

    this.grupoVehiculo = [
      this.icono,
      this.nombreVehiculo,
      this.fondoVehiculo,
      this.barraVehiculo,
    ];
    this.grupoVehiculo.forEach((o) => o.setVisible(false));

    this.anchoBarraVehiculo = anchoBarra;
    this.xIndicador = x;
    this.yIndicador = y;
  }

  /** Dónde está el indicador, para animarle la llegada de la conservadora. */
  posicionIndicador() {
    return { x: this.xIndicador, y: this.yIndicador };
  }

  /**
   * @param {{def: import('../config/vehiculos.js').Vehiculo,
   *          restante: number, duracion: number} | null} estado
   */
  setVehiculo(estado) {
    const visible = !!estado && estado.restante > 0;

    if (!visible) {
      if (this.vehiculoVisible) {
        this.grupoVehiculo.forEach((o) => o.setVisible(false));
        this.vehiculoVisible = false;
      }
      return;
    }

    // Ícono, nombre y color sólo cuando cambia el vehículo: esto se
    // llama en cada frame mientras hay uno puesto, y `setTexture` y
    // `setText` reconstruyen cosas que no hace falta reconstruir.
    if (this.idVehiculo !== estado.def.textura) {
      this.idVehiculo = estado.def.textura;
      this.icono.setTexture(estado.def.textura);
      this.icono.setDisplaySize(44, 44);
      this.nombreVehiculo.setText(estado.def.nombre);
      this.colorVehiculo = parseInt(estado.def.color.slice(1), 16);
    }

    if (!this.vehiculoVisible) {
      this.grupoVehiculo.forEach((o) => o.setVisible(true));
      this.vehiculoVisible = true;
    }

    const t = Phaser.Math.Clamp(estado.restante / estado.duracion, 0, 1);
    this.barraVehiculo.width = Math.max(1, this.anchoBarraVehiculo * t);
    // Se pone roja en el último segundo y medio: avisa que se termina.
    this.barraVehiculo.setFillStyle(estado.restante < 1.5 ? HEX.rojo : this.colorVehiculo);
  }

  /**
   * Pausa.
   *
   * En desktop alcanzan ESC y P, pero en el celular —que es donde se va
   * a jugar— no había forma de pausar a mano: sólo se pausaba sola al
   * perder el foco. El punto 11 del documento de Grido pide pausa en la
   * interfaz, y además hace falta para poder soltar el teléfono sin
   * perder la partida.
   *
   * Va arriba a la derecha, debajo del stock de conservadoras, que es
   * donde la gente la busca. El dibujo es chico para no tapar el juego,
   * pero la zona sensible es de 88 px lógicos (~46 pt en un celular
   * común): es un botón que se toca apurado y con el pulgar.
   *
   * `stopPropagation` es obligatorio: sin eso el mismo toque cae en el
   * handler de la mitad derecha de la pantalla y tira una conservadora
   * al vacío justo antes de pausar.
   *
   * @param {number} w
   * @param {() => void} alPausar
   */
  crearBotonPausa(w, alPausar) {
    const x = w - 50;
    const y = 104;

    const aro = this.scene.add
      .circle(x, y, 23, 0x000000, 0.45)
      .setStrokeStyle(2, HEX.blanco, 0.55);

    const barra = (dx) =>
      this.scene.add.rectangle(x + dx, y, 5, 18, 0xffffff, 0.85).setOrigin(0.5);

    const zona = this.scene.add
      .circle(x, y, 44, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });

    zona.on('pointerdown', (_p, _x, _y, evento) => {
      evento?.stopPropagation();
      alPausar();
    });

    this.contenedor.add([aro, barra(-6), barra(6), zona]);
  }

  /**
   * Pulso al soltar un helado.
   *
   * Antes esto sacudía el botón de tirar. Ese botón se fue con el tiro
   * manual: dejarlo dibujado abajo a la derecha sería invitar al jugador
   * a apretar algo que no hace nada. Ahora pulsa el stock de arriba, que
   * es donde se ve bajar el número.
   */
  pulsarBoton() {
    this.scene.tweens.killTweensOf(this.iconoCono);
    this.iconoCono.setScale(this.escalaIcono * 1.22);
    this.scene.tweens.add({
      targets: this.iconoCono,
      scale: this.escalaIcono,
      duration: 180,
      ease: 'Back.easeOut',
    });
  }

  /**
   * Panel del departamento, arriba a la derecha.
   *
   * Tres renglones, del punto 8: avance del recorrido (01/19), dónde
   * estás, y cuántas sucursales llevás de la cuota. Va a la derecha para
   * hacerle espejo al indicador de vehículo, que está a la izquierda: el
   * centro de la pantalla queda libre, que es donde el jugador mira.
   *
   * El nombre va en una línea sola y se achica si no entra: "Treinta y
   * Tres" es casi el doble de largo que "Salto" y no se puede dejar que
   * se meta debajo del contador de conservadoras.
   */
  crearPanelDepartamento(w) {
    const x = w - 24;
    const y = VISTA.techo + 26;

    this.avance = this.scene.add
      .text(x, y, '', estilo(18, COLOR.dorado))
      .setOrigin(1, 0.5)
      .setDepth(100);

    this.deptoActual = this.scene.add
      .text(x, y + 28, '', estilo(23, COLOR.blanco))
      .setOrigin(1, 0.5)
      .setDepth(100);

    this.cuotaIcono = this.scene.add
      .image(x - 54, y + 58, 'conservadora')
      .setDisplaySize(22, 25)
      .setOrigin(0.5)
      .setDepth(100);

    this.cuotaTexto = this.scene.add
      .text(x, y + 58, '', estilo(24, COLOR.blanco))
      .setOrigin(1, 0.5)
      .setDepth(100);

    this.panelDepto = [this.avance, this.deptoActual, this.cuotaIcono, this.cuotaTexto];
    this.panelDepto.forEach((o) => o.setVisible(false));
    this.anchoMaxDepto = w * 0.42;
  }

  /**
   * @param {string} nombre
   * @param {number} indice 1-based
   * @param {number} total
   */
  setDepartamento(nombre, indice, total) {
    this.panelDepto.forEach((o) => o.setVisible(true));
    this.avance.setText(T.hudAvance(indice, total));

    this.deptoActual.setScale(1).setText(nombre.toUpperCase());
    // Si el nombre no entra, se achica en vez de cortarse: un
    // "TREINTA Y TR…" se lee peor que el nombre entero más chico.
    if (this.deptoActual.width > this.anchoMaxDepto) {
      this.deptoActual.setScale(this.anchoMaxDepto / this.deptoActual.width);
    }
  }

  /**
   * @param {number} hechas
   * @param {number} cuota
   */
  setCuota(hechas, cuota) {
    this.cuotaTexto.setText(T.hudCuota(hechas, cuota));
    const completo = hechas >= cuota;
    this.cuotaTexto.setColor(completo ? COLOR.dorado : COLOR.blanco);
    if (!hechas) return;

    // Un pulso en cada entrega: confirma que esa contó para la cuota.
    this.scene.tweens.killTweensOf(this.cuotaTexto);
    this.cuotaTexto.setScale(1.3);
    this.scene.tweens.add({
      targets: this.cuotaTexto,
      scale: 1,
      duration: 220,
      ease: 'Back.easeOut',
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

  /**
   * Cartel al cruzar de ambientación.
   *
   * Sale más grande y más lento que el del departamento: cambiar de
   * ciudad a campo es el hito del recorrido, y el jugador tiene que
   * registrar que pasó algo aunque esté esquivando.
   *
   * @param {'ciudad'|'campo'|'playa'} amb
   */
  anunciarAmbiente(amb) {
    const texto = T.hudAmbiente[amb];
    if (!texto) return;

    this.cartel.setText(texto);
    this.cartel.setScale(0.7);
    this.scene.tweens.killTweensOf(this.cartel);
    this.scene.tweens.add({
      targets: this.cartel,
      alpha: 1,
      scale: 1.25,
      duration: 420,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: this.cartel,
          alpha: 0,
          duration: 520,
          delay: 1100,
        });
      },
    });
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
    this.iconoCono.setAlpha(sinStock ? 0.35 : 1);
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
  /**
   * Reloj de la vuelta, en minutos y segundos restantes.
   *
   * Último minuto en rojo y latiendo: es cuando conviene dejar de
   * arriesgar y asegurar los locales que quedan.
   *
   * @param {number} restante segundos
   */
  setReloj(restante) {
    const seg = Math.max(0, Math.ceil(restante));
    const mm = Math.floor(seg / 60);
    const ss = String(seg % 60).padStart(2, '0');
    this.reloj.setText(`${mm}:${ss}`);

    const apurado = seg <= 60;
    this.reloj.setColor(apurado ? COLOR.rojo : COLOR.blanco);
    if (apurado === this.relojApurado) return;
    this.relojApurado = apurado;

    this.scene.tweens.killTweensOf(this.reloj);
    this.reloj.setScale(1);
    if (!apurado) return;
    this.scene.tweens.add({
      targets: this.reloj,
      scale: 1.12,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /**
   * Aturdido tras un golpe: el repartidor no suelta helado.
   *
   * Se avisa en el stock de conservadoras, que es donde el jugador ya
   * mira para saber si puede repartir, y no con un cartel nuevo.
   *
   * @param {boolean} activo
   */
  setAturdido(activo) {
    this.iconoCono.setAlpha(activo ? 0.3 : 1);
    this.conos.setAlpha(activo ? 0.3 : 1);
    this.scene.tweens.killTweensOf(this.iconoCono);
    if (!activo) return;
    this.scene.tweens.add({
      targets: this.iconoCono,
      alpha: 0.75,
      duration: 180,
      yoyo: true,
      repeat: -1,
    });
  }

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
