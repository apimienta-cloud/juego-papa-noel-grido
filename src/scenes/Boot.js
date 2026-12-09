import Phaser from 'phaser';
import { HEX } from '../config/brand.js';

/**
 * Boot: genera por código todas las texturas que no vienen de un archivo.
 *
 * Por qué dibujarlas acá en vez de bajarlas:
 *  - peso de descarga cero (y tenemos presupuesto de 3 MB);
 *  - se iteran sin pasar por el diseñador ni por el pipeline de assets;
 *  - a la hora de reemplazarlas por arte final, alcanza con cargar una
 *    imagen con la misma clave en Preload: el resto del juego no se entera.
 *
 * Nomenclatura: todas las claves generadas acá arrancan con `tex-`.
 */
export default class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    this.texSuelo();
    this.texSkyline();
    this.texEstrella();
    this.texAntena();
    this.texChimenea();
    this.texGlobo();
    this.texGaviota();
    this.texNube();
    this.texConitoDorado();
    this.texCajaConos();
    this.texVehiculos();
    this.texAviso();
    this.texCohete();
    this.texBrillo();
    this.texGota();
    this.texBocha();
    this.texPixel();

    this.scene.start('Preload');
  }

  /** @returns {Phaser.GameObjects.Graphics} */
  g() {
    return this.make.graphics({ x: 0, y: 0, add: false });
  }

  // ------------------------------------------------------------------
  // Fondo
  // ------------------------------------------------------------------

  /** Franja de suelo, tileable en horizontal. */
  texSuelo() {
    const W = 720;
    const H = 180;
    const g = this.g();

    g.fillStyle(0x123524, 1);
    g.fillRect(0, 0, W, H);
    g.fillStyle(0x1a4a32, 1);
    g.fillRect(0, 0, W, 16);

    // Vereda y cordón: dan referencia de dónde cae el cono.
    g.fillStyle(0x2b2f45, 1);
    g.fillRect(0, 16, W, 26);
    g.fillStyle(0x3b4160, 1);
    for (let x = 0; x < W; x += 60) g.fillRect(x, 16, 2, 26);

    // Pastito, para que el suelo no sea una barra plana.
    g.fillStyle(0x1f5e3d, 1);
    for (let x = 4; x < W; x += 23) {
      g.fillTriangle(x, 42, x + 5, 30, x + 10, 42);
    }

    g.generateTexture('tex-suelo', W, H);
    g.destroy();
  }

  /** Silueta de ciudad para el parallax, tileable. */
  texSkyline() {
    const W = 720;
    const H = 260;
    const g = this.g();

    // Alturas elegidas a mano para que el tile cierre sin salto feo.
    const edificios = [
      [0, 150, 86], [86, 96, 64], [150, 190, 72], [222, 120, 58],
      [280, 164, 80], [360, 110, 54], [414, 200, 70], [484, 140, 62],
      [546, 176, 66], [612, 108, 56], [668, 150, 52],
    ];

    for (const [x, alto, ancho] of edificios) {
      g.fillStyle(0x090633, 1);
      g.fillRect(x, H - alto, ancho, alto);

      // Ventanas encendidas: la ciudad se siente viva de noche.
      g.fillStyle(0xffd98a, 0.75);
      for (let vy = H - alto + 14; vy < H - 16; vy += 22) {
        for (let vx = x + 10; vx < x + ancho - 12; vx += 18) {
          if ((vx + vy) % 7 < 4) g.fillRect(vx, vy, 7, 10);
        }
      }
    }

    g.generateTexture('tex-skyline', W, H);
    g.destroy();
  }

  texEstrella() {
    const g = this.g();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 2.2);
    g.fillStyle(0xffffff, 0.35);
    g.fillCircle(4, 4, 4);
    g.generateTexture('tex-estrella', 8, 8);
    g.destroy();
  }

  /**
   * Gota de transpiración. Se usa cuando la barra de calor está alta:
   * el personaje no se puede teñir (es el render de marca), así que el
   * aviso visual tiene que venir por afuera del sprite.
   */
  texGota() {
    const W = 18;
    const H = 26;
    const g = this.g();
    g.fillStyle(0xbfe6ff, 0.95);
    g.fillCircle(W / 2, H - 8, 8);
    g.fillTriangle(W / 2 - 6, H - 11, W / 2 + 6, H - 11, W / 2, 0);
    g.fillStyle(0xffffff, 0.8);
    g.fillCircle(W / 2 - 2, H - 11, 3);
    g.generateTexture('tex-gota', W, H);
    g.destroy();
  }

  /**
   * Bocha de helado: lo que escupe el jetpack en vez de fuego.
   *
   * Grido lo pidió explícitamente y además tiene sentido de marca: un
   * helado que larga llamas es una contradicción. Se dibuja blanca y el
   * emisor la tiñe con el color de la skin, así una sola textura sirve
   * para los cinco jetpacks.
   */
  texBocha() {
    const D = 20;
    const g = this.g();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(D / 2, D / 2, D / 2 - 1);
    // Un brillo arriba a la izquierda, para que se lea como bola y no
    // como círculo plano.
    g.fillStyle(0xffffff, 1);
    g.fillCircle(D * 0.36, D * 0.34, D * 0.16);
    g.generateTexture('tex-bocha', D, D);
    g.destroy();
  }

  // ------------------------------------------------------------------
  // Obstáculos
  // ------------------------------------------------------------------

  /** Antena de comunicaciones. Se apoya en el suelo. */
  texAntena() {
    const W = 78;
    const H = 330;
    const g = this.g();

    g.lineStyle(7, 0x55607a, 1);
    g.beginPath();
    g.moveTo(8, H);
    g.lineTo(W / 2 - 5, 16);
    g.moveTo(W - 8, H);
    g.lineTo(W / 2 + 5, 16);
    g.strokePath();

    // Travesaños
    g.lineStyle(4, 0x6d7892, 1);
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      const y = 24 + t * (H - 34);
      const ancho = 10 + t * (W - 26);
      g.beginPath();
      g.moveTo(W / 2 - ancho / 2, y);
      g.lineTo(W / 2 + ancho / 2, y);
      g.strokePath();
    }

    // Baliza roja
    g.fillStyle(HEX.rojo, 1);
    g.fillCircle(W / 2, 12, 9);
    g.fillStyle(0xff8a88, 0.5);
    g.fillCircle(W / 2, 12, 15);

    g.generateTexture('tex-antena', W, H);
    g.destroy();
  }

  /** Chimenea de ladrillo. Se apoya en el suelo. */
  texChimenea() {
    const W = 96;
    const H = 240;
    const g = this.g();

    g.fillStyle(0x8c4a35, 1);
    g.fillRect(10, 22, W - 20, H - 22);
    g.fillStyle(0xa85c43, 1);
    g.fillRoundedRect(0, 0, W, 26, 5);

    // Ladrillos
    g.fillStyle(0x7a3e2c, 1);
    for (let y = 36, fila = 0; y < H; y += 20, fila++) {
      for (let x = 10 + (fila % 2 ? 0 : 16); x < W - 20; x += 32) {
        g.fillRect(x, y, 28, 14);
      }
    }

    g.generateTexture('tex-chimenea', W, H);
    g.destroy();
  }

  /** Globo que flota a media altura. */
  texGlobo() {
    const W = 92;
    const H = 132;
    const g = this.g();

    g.fillStyle(HEX.rojo, 1);
    g.fillEllipse(W / 2, 52, 84, 94);
    g.fillStyle(0xffffff, 0.3);
    g.fillEllipse(W / 2 - 18, 34, 22, 30);
    g.fillStyle(0xb81f1e, 1);
    g.fillTriangle(W / 2 - 9, 96, W / 2 + 9, 96, W / 2, 112);
    g.lineStyle(3, 0xffffff, 0.6);
    g.beginPath();
    g.moveTo(W / 2, 112);
    g.lineTo(W / 2 - 6, H);
    g.strokePath();

    g.generateTexture('tex-globo', W, H);
    g.destroy();
  }

  /** Gaviota. Viene de frente, así que se lee como una "M". */
  texGaviota() {
    const W = 96;
    const H = 52;
    const g = this.g();

    g.lineStyle(9, 0xf2f5ff, 1);
    g.beginPath();
    g.moveTo(4, 34);
    g.lineTo(26, 12);
    g.lineTo(48, 32);
    g.lineTo(70, 12);
    g.lineTo(92, 34);
    g.strokePath();

    g.fillStyle(0xf2f5ff, 1);
    g.fillEllipse(48, 34, 26, 15);
    g.fillStyle(HEX.dorado, 1);
    g.fillTriangle(58, 32, 70, 35, 58, 38);

    g.generateTexture('tex-gaviota', W, H);
    g.destroy();
  }

  /** Nube de tormenta. */
  texNube() {
    const W = 230;
    const H = 120;
    const g = this.g();

    g.fillStyle(0x3a3f63, 1);
    g.fillCircle(62, 56, 42);
    g.fillCircle(118, 44, 52);
    g.fillCircle(176, 58, 38);
    g.fillRoundedRect(28, 56, 176, 36, 18);

    g.fillStyle(0x4b5180, 1);
    g.fillCircle(104, 38, 34);

    // Rayo
    g.fillStyle(HEX.dorado, 1);
    g.fillTriangle(112, 84, 136, 84, 112, 116);
    g.fillTriangle(104, 100, 128, 84, 120, 104);

    g.generateTexture('tex-nube', W, H);
    g.destroy();
  }

  // ------------------------------------------------------------------
  // Coleccionables
  // ------------------------------------------------------------------

  /** Conito dorado: la moneda del juego. */
  texConitoDorado() {
    const W = 52;
    const H = 66;
    const g = this.g();

    g.fillStyle(HEX.doradoOscuro, 1);
    g.fillTriangle(12, 26, 40, 26, 26, H - 4);
    g.fillStyle(HEX.dorado, 1);
    g.fillTriangle(14, 26, 38, 26, 26, H - 10);
    g.fillStyle(HEX.dorado, 1);
    g.fillCircle(18, 22, 12);
    g.fillCircle(34, 22, 12);
    g.fillCircle(26, 14, 13);
    g.fillStyle(0xfff0b8, 1);
    g.fillCircle(22, 12, 5);

    g.generateTexture('tex-conito-dorado', W, H);
    g.destroy();
  }

  /** Caja de reposición de conos. */
  texCajaConos() {
    const W = 84;
    const H = 72;
    const g = this.g();

    g.fillStyle(HEX.azul, 1);
    g.fillRoundedRect(2, 14, W - 4, H - 16, 10);
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(0, 4, W, 20, 8);
    g.fillStyle(HEX.rojoSonrisa, 1);
    g.fillRoundedRect(14, 44, W - 28, 12, 6);

    // Tres conitos asomando
    g.fillStyle(0xffe9c7, 1);
    for (const cx of [22, 42, 62]) {
      g.fillTriangle(cx - 7, 24, cx + 7, 24, cx, 42);
      g.fillCircle(cx, 22, 8);
    }

    g.generateTexture('tex-caja-conos', W, H);
    g.destroy();
  }

  // ------------------------------------------------------------------
  // Transformaciones
  // ------------------------------------------------------------------

  /**
   * Los ocho vehículos del punto 5, dibujados por código.
   *
   * Seis de ellos **reemplazan** al sprite del personaje mientras están
   * activos, así que cada uno trae su propio Papá Noel dibujado adentro
   * (`noelito`). Los otros dos no lo reemplazan: la bolsa mágica cambia
   * la mochila y el escudo de hielo prende el aura que ya existía, así
   * que de esos dos lo único que se dibuja acá es la pieza que cambia.
   *
   * Todos miran a la derecha, que es hacia donde avanza la partida.
   *
   * Son dibujos simples a propósito. A 90–160 px de alto y pasando a
   * 300 px/s lo que se lee es la silueta y el color, no el detalle; y si
   * mañana Grido manda ilustraciones definitivas se reemplaza la textura
   * y no se toca ni la física ni el control.
   */
  texVehiculos() {
    this.texTrineo();
    this.texRudolph();
    this.texDuende();
    this.texCascanueces();
    this.texBola();
    this.texCoheteGrido();
    this.texBolsa();
    this.texHielo();
    this.texRegalo();
  }

  /**
   * Papá Noel chiquito, para meterlo adentro de cada vehículo.
   *
   * @param {Phaser.GameObjects.Graphics} g
   * @param {number} x centro de la cabeza
   * @param {number} y centro de la cabeza
   * @param {number} [e] escala
   */
  noelito(g, x, y, e = 1) {
    // Barba primero: va por detrás de la cara.
    g.fillStyle(HEX.blanco, 1);
    g.fillCircle(x - 2 * e, y + 15 * e, 19 * e);

    g.fillStyle(0xf6c9a4, 1);
    g.fillCircle(x, y, 16 * e);

    // Gorro: cono inclinado hacia atrás, vivo blanco y pompón.
    g.fillStyle(HEX.rojo, 1);
    g.fillTriangle(x - 18 * e, y - 5 * e, x + 18 * e, y - 5 * e, x - 13 * e, y - 40 * e);
    g.fillStyle(HEX.blanco, 1);
    g.fillRect(x - 19 * e, y - 12 * e, 38 * e, 8 * e);
    g.fillCircle(x - 13 * e, y - 40 * e, 7 * e);

    // Ojos sobre el lado derecho: mira hacia donde va.
    g.fillStyle(0x3a2a20, 1);
    g.fillCircle(x + 4 * e, y + 1 * e, 2.4 * e);
    g.fillCircle(x + 12 * e, y + 1 * e, 2.4 * e);
  }

  /** Trineo supersónico: patines dorados, caja roja y regalos atrás. */
  texTrineo() {
    const W = 300;
    const H = 150;
    const g = this.g();

    // Patines. La curva de adelante es lo que lo hace leer como trineo.
    g.lineStyle(11, HEX.dorado, 1);
    g.beginPath();
    g.moveTo(24, 138);
    g.lineTo(240, 138);
    g.strokePath();
    g.beginPath();
    g.arc(240, 114, 24, Math.PI / 2, -0.2, false);
    g.strokePath();

    g.fillStyle(HEX.doradoOscuro, 1);
    g.fillRect(66, 98, 14, 40);
    g.fillRect(188, 98, 14, 40);

    // Caja: respaldo alto atrás y filete dorado al medio.
    g.fillStyle(HEX.rojo, 1);
    g.fillRoundedRect(34, 54, 212, 50, { tl: 40, tr: 10, bl: 12, br: 12 });
    g.fillStyle(HEX.rojoSonrisa, 1);
    g.fillRoundedRect(34, 18, 52, 78, { tl: 28, tr: 6, bl: 6, br: 6 });
    g.fillStyle(HEX.dorado, 1);
    g.fillRect(42, 74, 198, 8);

    // Regalos asomando del respaldo.
    g.fillStyle(HEX.verde, 1);
    g.fillRect(96, 26, 34, 30);
    g.fillStyle(HEX.dorado, 1);
    g.fillRect(110, 26, 7, 30);
    g.fillRect(96, 38, 34, 7);

    this.noelito(g, 158, 42, 1);

    // Líneas de velocidad: es el vehículo más rápido del juego.
    g.lineStyle(5, HEX.celeste, 0.75);
    for (const [y, largo] of [[48, 26], [70, 34], [94, 22]]) {
      g.beginPath();
      g.moveTo(4, y);
      g.lineTo(4 + largo, y);
      g.strokePath();
    }

    g.generateTexture('tex-veh-trineo', W, H);
    g.destroy();
  }

  /** Rudolph: reno con la nariz encendida y Papá Noel montado. */
  texRudolph() {
    const W = 300;
    const H = 170;
    const g = this.g();

    const marron = 0x8a5a33;
    const marronOscuro = 0x6b4426;

    // Patas: dos atrás más oscuras, para que se lea la profundidad.
    g.fillStyle(marronOscuro, 1);
    g.fillRect(84, 112, 17, 50);
    g.fillRect(186, 112, 17, 50);
    g.fillStyle(marron, 1);
    g.fillRect(64, 116, 18, 46);
    g.fillRect(166, 116, 18, 46);

    // Cuerpo y cuello.
    g.fillStyle(marron, 1);
    g.fillEllipse(140, 100, 166, 72);
    g.fillTriangle(196, 122, 214, 54, 246, 86);

    // Cabeza, hocico y oreja.
    g.fillEllipse(246, 66, 70, 50);
    g.fillStyle(marronOscuro, 1);
    g.fillEllipse(272, 76, 40, 32);
    g.fillEllipse(222, 46, 24, 18);

    // Astas.
    g.lineStyle(7, HEX.crema, 1);
    for (const base of [226, 242]) {
      g.beginPath();
      g.moveTo(base, 46);
      g.lineTo(base - 10, 14);
      g.strokePath();
      g.beginPath();
      g.moveTo(base - 7, 26);
      g.lineTo(base + 12, 16);
      g.strokePath();
    }

    // La nariz: halo primero, bocha después. Es su marca registrada.
    g.fillStyle(HEX.rojo, 0.3);
    g.fillCircle(292, 78, 24);
    g.fillStyle(HEX.rojo, 1);
    g.fillCircle(292, 78, 13);
    g.fillStyle(HEX.blanco, 0.75);
    g.fillCircle(288, 74, 4);

    // Cola.
    g.fillStyle(HEX.blanco, 1);
    g.fillCircle(58, 86, 13);

    this.noelito(g, 118, 46, 1);

    g.generateTexture('tex-veh-rudolph', W, H);
    g.destroy();
  }

  /** Duende saltarín: botas de duende con resorte. No vuela, salta. */
  texDuende() {
    const W = 150;
    const H = 220;
    const g = this.g();

    const verdeOscuro = 0x1e7a38;

    // Torso con cinturón.
    g.fillStyle(HEX.rojo, 1);
    g.fillRoundedRect(42, 66, 66, 72, 20);
    g.fillStyle(0x2a2a2a, 1);
    g.fillRect(40, 108, 70, 14);
    g.fillStyle(HEX.dorado, 1);
    g.fillRect(66, 106, 18, 18);

    // Brazos pegados al cuerpo, las manos adelante.
    g.fillStyle(HEX.rojo, 1);
    g.fillRoundedRect(96, 76, 30, 18, 9);
    g.fillStyle(HEX.blanco, 1);
    g.fillCircle(126, 85, 11);

    // Piernas verdes, de duende.
    g.fillStyle(verdeOscuro, 1);
    g.fillRect(52, 134, 18, 26);
    g.fillRect(82, 134, 18, 26);

    // Resortes: la pieza que explica el salto doble.
    g.lineStyle(7, HEX.gris, 1);
    for (const cx of [61, 91]) {
      g.beginPath();
      for (let i = 0; i <= 3; i++) {
        const y = 160 + i * 14;
        g.moveTo(cx - 13, y);
        g.lineTo(cx + 13, y + 7);
        g.moveTo(cx + 13, y + 7);
        g.lineTo(cx - 13, y + 14);
      }
      g.strokePath();
    }

    // Botas con la punta enrulada.
    g.fillStyle(HEX.verde, 1);
    for (const cx of [61, 91]) {
      g.fillRoundedRect(cx - 20, 202, 46, 16, 8);
      g.fillCircle(cx + 26, 204, 7);
    }
    g.fillStyle(HEX.dorado, 1);
    for (const cx of [61, 91]) g.fillCircle(cx + 26, 200, 4);

    this.noelito(g, 74, 44, 1);

    g.generateTexture('tex-veh-duende', W, H);
    g.destroy();
  }

  /** Megacascanueces: el robot de juguete. Corre, salta y golpea el piso. */
  texCascanueces() {
    const W = 160;
    const H = 220;
    const g = this.g();

    // Piernas y botas.
    g.fillStyle(0x1b1b2a, 1);
    g.fillRect(48, 150, 24, 44);
    g.fillRect(90, 150, 24, 44);
    g.fillRoundedRect(38, 188, 48, 22, 8);
    g.fillRoundedRect(84, 188, 48, 22, 8);

    // Casaca azul con botonadura dorada.
    g.fillStyle(HEX.azul, 1);
    g.fillRoundedRect(38, 62, 84, 94, 14);
    g.fillStyle(HEX.dorado, 1);
    for (let i = 0; i < 4; i++) g.fillCircle(68, 78 + i * 20, 6);
    for (let i = 0; i < 4; i++) g.fillCircle(92, 78 + i * 20, 6);

    // Hombreras y brazos.
    g.fillStyle(HEX.rojo, 1);
    g.fillRoundedRect(26, 60, 30, 22, 10);
    g.fillRoundedRect(104, 60, 30, 22, 10);
    g.fillStyle(HEX.azulClaro, 1);
    g.fillRoundedRect(22, 80, 22, 58, 10);
    g.fillRoundedRect(116, 80, 22, 58, 10);
    g.fillStyle(HEX.blanco, 1);
    g.fillCircle(33, 142, 12);
    g.fillCircle(127, 142, 12);

    // Cinturón.
    g.fillStyle(HEX.blanco, 1);
    g.fillRect(36, 128, 88, 12);

    // Cabezón de madera con bigote y mandíbula.
    g.fillStyle(0xe8b98c, 1);
    g.fillRoundedRect(46, 20, 68, 48, 10);
    g.fillStyle(HEX.rojo, 1);
    g.fillRect(46, 56, 68, 12);
    g.fillStyle(HEX.blanco, 1);
    g.fillEllipse(80, 52, 46, 12);
    g.fillStyle(0x2a2a2a, 1);
    g.fillCircle(66, 38, 4.5);
    g.fillCircle(94, 38, 4.5);

    // Gorro de granadero, que es lo que lo hace leer como cascanueces.
    g.fillStyle(0x1b1b2a, 1);
    g.fillRect(48, 0, 64, 24);
    g.fillStyle(HEX.rojo, 1);
    g.fillRect(48, 18, 64, 8);
    g.fillStyle(HEX.dorado, 1);
    g.fillCircle(80, 6, 7);

    g.generateTexture('tex-veh-cascanueces', W, H);
    g.destroy();
  }

  /** Bola de nieve: rueda, crece y atraviesa todo. */
  texBola() {
    const W = 210;
    const H = 210;
    const g = this.g();

    // La bola. El gris de abajo le da volumen sin sombra aparte.
    g.fillStyle(0xdfe9f5, 1);
    g.fillCircle(105, 130, 78);
    g.fillStyle(HEX.blanco, 1);
    g.fillCircle(96, 118, 68);
    g.fillStyle(0xc3d4e8, 0.9);
    g.fillEllipse(130, 170, 70, 26);

    // Grumos: sin esto al rotar no se nota que gira.
    g.fillStyle(0xc3d4e8, 1);
    for (const [x, y, r] of [[70, 96, 11], [128, 100, 8], [86, 158, 9], [146, 134, 7]]) {
      g.fillCircle(x, y, r);
    }

    this.noelito(g, 104, 46, 1);

    g.generateTexture('tex-veh-bola', W, H);
    g.destroy();
  }

  /** Cohete Grido: el helado gigante. Sube a impulsos. */
  texCoheteGrido() {
    const W = 150;
    const H = 300;
    const g = this.g();

    // Aletas.
    g.fillStyle(HEX.rojoSonrisa, 1);
    g.fillTriangle(40, 150, 40, 214, 8, 222);
    g.fillTriangle(110, 150, 110, 214, 142, 222);

    // Cucurucho, con el rayado de la galleta.
    g.fillStyle(0xd9a05b, 1);
    g.fillTriangle(42, 150, 108, 150, 75, 268);
    g.lineStyle(3, 0xb8813f, 0.9);
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      g.beginPath();
      g.moveTo(42 + 33 * t, 150 + 118 * t);
      g.lineTo(108 - 33 * t, 150 + 118 * t);
      g.strokePath();
    }

    // Bochas: dulce de leche, frutilla y crema, de abajo hacia arriba.
    g.fillStyle(0xe0a85a, 1);
    g.fillCircle(75, 146, 38);
    g.fillStyle(0xf79aae, 1);
    g.fillCircle(75, 108, 34);
    g.fillStyle(HEX.crema, 1);
    g.fillCircle(75, 76, 30);

    // Punta: la que hace que se lea como cohete y no como helado quieto.
    g.fillStyle(HEX.rojo, 1);
    g.fillTriangle(50, 70, 100, 70, 75, 14);
    g.fillStyle(HEX.dorado, 1);
    g.fillCircle(75, 20, 7);

    // Chorro de bochas por abajo.
    g.fillStyle(HEX.celeste, 0.85);
    g.fillCircle(75, 282, 13);
    g.fillStyle(HEX.blanco, 0.7);
    g.fillCircle(56, 292, 8);
    g.fillCircle(94, 290, 7);

    this.noelito(g, 76, 118, 0.72);

    g.generateTexture('tex-veh-cohete', W, H);
    g.destroy();
  }

  /**
   * Bolsa mágica.
   *
   * Esta no reemplaza al personaje: reemplaza a la mochila. Por eso el
   * lienzo es chico y la silueta tiene que leerse a 60 px.
   */
  texBolsa() {
    const W = 130;
    const H = 160;
    const g = this.g();

    g.fillStyle(HEX.rojo, 1);
    g.fillEllipse(65, 100, 112, 108);
    g.fillStyle(HEX.rojoSonrisa, 1);
    g.fillEllipse(86, 118, 60, 60);

    // Boca de la bolsa, atada con cinta dorada.
    g.fillStyle(HEX.rojo, 1);
    g.fillRoundedRect(38, 22, 54, 40, 14);
    g.fillStyle(HEX.dorado, 1);
    g.fillRect(34, 44, 62, 13);
    g.fillTriangle(30, 44, 30, 70, 54, 56);
    g.fillTriangle(100, 44, 100, 70, 76, 56);

    // Chispas: es el único power-up que se nota por lo que hace, no por
    // cómo se ve, así que el brillo es la pista.
    g.fillStyle(HEX.dorado, 1);
    for (const [x, y, r] of [[26, 26, 6], [104, 32, 5], [94, 10, 4], [16, 70, 4]]) {
      g.fillCircle(x, y, r);
    }

    g.generateTexture('tex-veh-bolsa', W, H);
    g.destroy();
  }

  /**
   * Escudo de hielo.
   *
   * Tampoco reemplaza al personaje: en la partida es el aura celeste que
   * ya existía. Esta textura es sólo el ícono del indicador del HUD.
   */
  texHielo() {
    const W = 110;
    const H = 110;
    const g = this.g();
    const r = 55;

    // Hexágono: hielo, no burbuja.
    const puntos = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      puntos.push({ x: r + Math.cos(a) * 48, y: r + Math.sin(a) * 48 });
    }
    g.fillStyle(HEX.celeste, 0.95);
    g.fillPoints(puntos, true);
    g.fillStyle(0xbfe4ff, 1);
    g.fillPoints(
      puntos.map((p) => ({ x: r + (p.x - r) * 0.72, y: r + (p.y - r) * 0.72 })),
      true,
    );

    g.lineStyle(5, HEX.blanco, 1);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      g.beginPath();
      g.moveTo(r - Math.cos(a) * 24, r - Math.sin(a) * 24);
      g.lineTo(r + Math.cos(a) * 24, r + Math.sin(a) * 24);
      g.strokePath();
    }

    g.generateTexture('tex-veh-hielo', W, H);
    g.destroy();
  }

  /**
   * Caja de regalo dorada: el objeto que activa una transformación.
   *
   * Es dorada y es la única cosa dorada grande del juego aparte de los
   * cucuruchos: Grido pidió en el punto 9 que se vea venir y que no se
   * confunda con un coleccionable común.
   */
  texRegalo() {
    const W = 120;
    const H = 120;
    const g = this.g();

    // Halo, para que se despegue del cielo.
    g.fillStyle(HEX.dorado, 0.26);
    g.fillCircle(60, 62, 58);

    // Caja.
    g.fillStyle(HEX.dorado, 1);
    g.fillRoundedRect(16, 40, 88, 66, 8);
    g.fillStyle(HEX.doradoOscuro, 1);
    g.fillRect(16, 40, 88, 12);

    // Moño rojo cruzado.
    g.fillStyle(HEX.rojo, 1);
    g.fillRect(52, 40, 16, 66);
    g.fillRect(16, 64, 88, 14);
    g.fillCircle(44, 36, 15);
    g.fillCircle(76, 36, 15);
    g.fillStyle(HEX.rojoSonrisa, 1);
    g.fillCircle(60, 38, 10);

    // Brillos.
    g.fillStyle(HEX.blanco, 0.85);
    g.fillCircle(26, 52, 5);
    g.fillCircle(100, 92, 4);

    g.generateTexture('tex-regalo', W, H);
    g.destroy();
  }

  // ------------------------------------------------------------------
  // Fuegos artificiales
  // ------------------------------------------------------------------

  /** Cartelito de aviso que anuncia el cohete antes de que entre. */
  texAviso() {
    const S = 76;
    const g = this.g();

    g.fillStyle(HEX.rojo, 1);
    g.fillTriangle(S / 2, 6, S - 6, S - 10, 6, S - 10);
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(S / 2 - 4, 24, 8, 24, 4);
    g.fillCircle(S / 2, 58, 5);

    g.generateTexture('tex-aviso', S, S);
    g.destroy();
  }

  /** Cohete de fuegos artificiales, apuntando a la derecha. */
  texCohete() {
    const W = 92;
    const H = 34;
    const g = this.g();

    g.fillStyle(0xe8e8f0, 1);
    g.fillRoundedRect(8, 9, 62, 16, 8);
    g.fillStyle(HEX.rojo, 1);
    g.fillTriangle(66, 4, 92, 17, 66, 30);
    g.fillStyle(HEX.azul, 1);
    g.fillTriangle(8, 9, 8, 25, 0, 17);
    g.fillStyle(HEX.dorado, 1);
    g.fillRect(28, 9, 8, 16);

    g.generateTexture('tex-cohete', W, H);
    g.destroy();
  }

  // ------------------------------------------------------------------
  // Efectos y utilidades
  // ------------------------------------------------------------------

  /** Destello radial para la entrega perfecta y los impactos. */
  texBrillo() {
    const S = 128;
    const g = this.g();
    for (let i = 10; i > 0; i--) {
      g.fillStyle(0xffffff, 0.06);
      g.fillCircle(S / 2, S / 2, (S / 2) * (i / 10));
    }
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(S / 2, S / 2, 10);
    g.generateTexture('tex-brillo', S, S);
    g.destroy();
  }

  /** 1x1 blanco: base de barras y rectángulos teñidos. */
  texPixel() {
    const g = this.g();
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 1, 1);
    g.generateTexture('tex-pixel', 1, 1);
    g.destroy();
  }
}
