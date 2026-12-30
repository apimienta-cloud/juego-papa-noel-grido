import Phaser from 'phaser';
import { COLOR, FUENTE, HEX } from '../config/brand.js';
import { slugDepartamento } from '../config/texts.js';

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
/**
 * Hojas de una palmera, como desplazamientos desde la copa.
 *
 * Lo que hace que una palmera se lea como palmera es que las hojas
 * **caen**: salen de la copa, se abren y las puntas terminan más abajo
 * que el arranque. Con las puntas para arriba quedaba un moño verde
 * flotando, que fue exactamente lo que pasó la primera vez.
 */
const HOJAS_PALMERA = [
  [-56, 6], [-44, -16], [-20, -30], [20, -30], [44, -16], [56, 6],
];

export default class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    this.texSuelo();
    this.texRepartidor();
    this.texCapasFondo();
    this.texAmbientes();
    this.texHitos();
    this.texEstrella();
    this.texAntena();
    this.texChimenea();
    this.texGaviota();
    this.texTormenta();
    this.texRayo();
    this.texGranizo();
    this.texConitoDorado();
    this.texCajaConos();
    this.texColeccionables();
    this.texObstaculosNuevos();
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

  /**
   * Nube de tormenta, con la lluvia colgando.
   *
   * Antes se llamaba `nube` y traia el rayo adentro. El rayo se fue a su
   * propio obstaculo, que entra desde arriba y pide otra cosa del
   * jugador; aca queda la nube con el chaparron, que es lo que se ve
   * venir de frente.
   */
  texTormenta() {
    const W = 230;
    const H = 150;
    const g = this.g();

    g.fillStyle(0x3a3f63, 1);
    g.fillCircle(62, 56, 42);
    g.fillCircle(118, 44, 52);
    g.fillCircle(176, 58, 38);
    g.fillRoundedRect(28, 56, 176, 36, 18);

    g.fillStyle(0x4b5180, 1);
    g.fillCircle(104, 38, 34);

    // Panza mas oscura: es lo que la separa de las nubes del fondo, que
    // son blancas y no hacen nada.
    g.fillStyle(0x2b2f4d, 1);
    g.fillRoundedRect(34, 76, 164, 18, 9);

    // Lluvia. Es la mitad de la silueta y es por donde el jugador va a
    // pasar raspando, asi que tiene que leerse sobre el cielo celeste
    // claro: va en dos pasadas, una gruesa del azul de la nube que hace
    // de contorno y una fina celeste adentro. En celeste solo se perdia.
    for (const [grosor, color] of [[9, 0x2b2f4d], [4, HEX.celeste]]) {
      g.lineStyle(grosor, color, 1);
      for (let i = 0; i < 6; i++) {
        const x = 44 + i * 29;
        const largo = 26 + ((i * 17) % 24);
        g.beginPath();
        g.moveTo(x + 9, 94);
        g.lineTo(x - 3, 94 + largo);
        g.strokePath();
      }
    }

    g.generateTexture('tex-tormenta', W, H);
    g.destroy();
  }

  /**
   * El rayo: cuelga desde arriba y obliga a bajar.
   *
   * El obstaculo lo estira a un largo al azar, asi que el dibujo no
   * puede tener detalle que se note deformado.
   *
   * Son tres tramos rectos, cada uno un cuadrilatero, y no un poligono
   * de rayo "de verdad": a 78 px de ancho por 400 de alto, un zigzag
   * fino se lee como dos rayas paralelas y no como un rayo. Con tres
   * quiebres grandes la silueta se entiende de una.
   */
  texRayo() {
    const W = 86;
    const H = 400;
    const g = this.g();

    // (x, y) de los quiebres, de arriba a abajo.
    const quiebres = [[60, 0], [22, 150], [64, 250], [20, 400]];

    const tramos = (ancho) => {
      for (let i = 0; i < quiebres.length - 1; i++) {
        const [ax, ay] = quiebres[i];
        const [bx, by] = quiebres[i + 1];
        g.fillPoints([
          { x: ax - ancho, y: ay }, { x: ax + ancho, y: ay },
          { x: bx + ancho, y: by }, { x: bx - ancho, y: by },
        ], true);
      }
    };

    g.fillStyle(HEX.doradoOscuro, 1);
    tramos(17);
    g.fillStyle(HEX.dorado, 1);
    tramos(10);

    g.generateTexture('tex-rayo', W, H);
    g.destroy();
  }

  /**
   * Granizo: el frio que cae.
   *
   * Cae igual que el coco, pero se lee al reves —claro, celeste y
   * anguloso— asi que no se confunden aunque entren los dos seguidos.
   *
   * Son hexagonos y no circulos: con circulos y relleno claro parecian
   * burbujas de jabon. El contorno grueso y oscuro es el mismo recurso
   * que usa todo el arte del juego para despegarse del cielo.
   */
  texGranizo() {
    const S = 104;
    const g = this.g();

    const hexagono = (cx, cy, r, giro) => {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = giro + (i * Math.PI) / 3;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
      return pts;
    };

    // (x, y, radio, giro en radianes)
    const piedras = [[36, 40, 25, 0.3], [74, 32, 18, 0.9], [60, 70, 23, 0.1], [26, 76, 15, 0.6]];

    for (const [x, y, r, giro] of piedras) {
      const pts = hexagono(x, y, r, giro);
      g.fillStyle(0x16203c, 1);
      g.fillPoints(hexagono(x, y, r + 4, giro), true);
      g.fillStyle(0x8fd3f7, 1);
      g.fillPoints(pts, true);
      // Cara clara arriba a la izquierda: le da volumen sin degrade.
      g.fillStyle(0xe6f7ff, 1);
      g.fillPoints([pts[2], pts[3], pts[4], { x, y }], true);
    }

    g.generateTexture('tex-granizo', S, S);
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

  /**
   * Los seis obstáculos que pidió Grido en el punto 4.
   *
   * Cada uno tiene una silueta distinta a propósito: a 400 px/s el
   * jugador no lee el dibujo, lee la forma y el color, y si dos
   * obstáculos se parecen va a esquivar el que no era.
   */
  texObstaculosNuevos() {
    this.texCometa();
    this.texDron();
    this.texPelota();
    this.texAvioneta();
    this.texPalmera();
    this.texBanderines();
    this.texCoco();
  }

  /** Cometa: rombo con cola. Oscila mucho, así que se lee por el movimiento. */
  texCometa() {
    const W = 120;
    const H = 230;
    const g = this.g();

    // Rombo en cuatro cuartos, como las cometas de papel.
    const cx = 60;
    const cy = 64;
    const ax = 44;
    const ay = 58;
    g.fillStyle(HEX.rojo, 1);
    g.fillTriangle(cx, cy - ay, cx - ax, cy, cx, cy);
    g.fillStyle(HEX.dorado, 1);
    g.fillTriangle(cx, cy - ay, cx + ax, cy, cx, cy);
    g.fillStyle(HEX.celeste, 1);
    g.fillTriangle(cx, cy + ay, cx - ax, cy, cx, cy);
    g.fillStyle(HEX.blanco, 1);
    g.fillTriangle(cx, cy + ay, cx + ax, cy, cx, cy);

    // Varillas.
    g.lineStyle(3, 0x6b4426, 0.9);
    g.beginPath();
    g.moveTo(cx, cy - ay); g.lineTo(cx, cy + ay);
    g.moveTo(cx - ax, cy); g.lineTo(cx + ax, cy);
    g.strokePath();

    // Cola con moñitos: es lo que la distingue del globo de lejos.
    g.lineStyle(4, HEX.crema, 0.95);
    g.beginPath();
    g.moveTo(cx, cy + ay);
    for (let i = 1; i <= 7; i++) {
      g.lineTo(cx + (i % 2 ? 16 : -16), cy + ay + i * 14);
    }
    g.strokePath();
    g.fillStyle(HEX.rojoSonrisa, 1);
    for (let i = 2; i <= 6; i += 2) {
      g.fillCircle(cx + (i % 2 ? 16 : -16), cy + ay + i * 14, 6);
    }

    g.generateTexture('tex-cometa', W, H);
    g.destroy();
  }

  /** Dron: cuatro hélices y una luz. Cambia de altura a saltos. */
  texDron() {
    const W = 160;
    const H = 90;
    const g = this.g();

    // Brazos.
    g.lineStyle(7, 0x3b4160, 1);
    g.beginPath();
    g.moveTo(34, 30); g.lineTo(126, 58);
    g.moveTo(126, 30); g.lineTo(34, 58);
    g.strokePath();

    // Hélices: óvalos aplastados, como se ven girando.
    g.fillStyle(0x9aa3b2, 0.85);
    for (const [x, y] of [[30, 26], [130, 26], [30, 62], [130, 62]]) {
      g.fillEllipse(x, y, 52, 12);
    }
    g.fillStyle(0x2b2f45, 1);
    for (const [x, y] of [[30, 26], [130, 26], [30, 62], [130, 62]]) {
      g.fillCircle(x, y, 7);
    }

    // Cuerpo.
    g.fillStyle(HEX.azul, 1);
    g.fillRoundedRect(54, 28, 52, 32, 10);
    g.fillStyle(HEX.rojo, 1);
    g.fillCircle(80, 68, 8);
    g.fillStyle(HEX.blanco, 0.9);
    g.fillRect(62, 34, 36, 7);

    g.generateTexture('tex-dron', W, H);
    g.destroy();
  }

  /** Pelota de playa: franjas de colores. Rebota contra el piso. */
  texPelota() {
    const S = 120;
    const g = this.g();
    const r = 56;

    g.fillStyle(HEX.blanco, 1);
    g.fillCircle(60, 60, r);

    // Gajos. Se dibujan como triángulos desde el centro: a esta escala
    // se leen igual que los gajos curvos y cuestan la mitad.
    const colores = [HEX.rojo, HEX.dorado, HEX.celeste, HEX.verde];
    for (let i = 0; i < 8; i += 2) {
      g.fillStyle(colores[(i / 2) % colores.length], 1);
      const a0 = (i * Math.PI) / 4;
      const a1 = ((i + 1) * Math.PI) / 4;
      g.fillTriangle(
        60, 60,
        60 + Math.cos(a0) * r, 60 + Math.sin(a0) * r,
        60 + Math.cos(a1) * r, 60 + Math.sin(a1) * r,
      );
    }

    g.fillStyle(HEX.blanco, 1);
    g.fillCircle(60, 60, 13);
    g.fillStyle(0xffffff, 0.45);
    g.fillCircle(42, 40, 11);

    g.generateTexture('tex-pelota', S, S);
    g.destroy();
  }

  /** Avioneta: viene rápido y de frente, por eso lleva aviso previo. */
  texAvioneta() {
    const W = 200;
    const H = 90;
    const g = this.g();

    // Alas primero, para que el fuselaje las tape al medio.
    g.fillStyle(0xd23b3b, 1);
    g.fillTriangle(96, 44, 142, 10, 150, 44);
    g.fillTriangle(96, 46, 142, 80, 150, 46);

    // Fuselaje, apuntando a la izquierda (viene de frente).
    g.fillStyle(HEX.crema, 1);
    g.fillRoundedRect(22, 32, 150, 28, 14);
    g.fillStyle(HEX.rojo, 1);
    g.fillTriangle(164, 10, 190, 46, 164, 46);

    // Cabina y ventanas.
    g.fillStyle(HEX.azulClaro, 1);
    g.fillRoundedRect(38, 36, 44, 16, 8);
    g.fillStyle(0x2b2f45, 1);
    for (let i = 0; i < 3; i++) g.fillCircle(100 + i * 18, 44, 5);

    // Hélice.
    g.fillStyle(0x3b4160, 1);
    g.fillRect(16, 16, 7, 60);
    g.fillCircle(20, 46, 9);

    g.generateTexture('tex-avioneta', W, H);
    g.destroy();
  }

  /**
   * Banderines colgados, de los que cruzan una calle en verano.
   *
   * Ocupan el lugar que tenía la guirnalda de luces: cuelgan del techo y
   * obligan a bajar, que es lo contrario de lo que pide el resto del
   * juego. Se fueron con la Navidad, pero el obstáculo servía, así que
   * lo que cambió es el dibujo y no la mecánica.
   */
  /**
   * La palmera del suelo.
   *
   * Reemplaza al arbolito de Navidad, que era un `.webp` y era lo más
   * fuera de lugar que quedaba en un juego de verano. Cumple la misma
   * función: un bulto de adorno que pasa por delante del fondo y le da
   * profundidad al piso.
   */
  texPalmera() {
    const W = 170;
    const H = 260;
    const g = this.g();

    // Tronco, curvado hacia la derecha como los de la rambla.
    g.fillStyle(0x8a6239, 1);
    g.beginPath();
    g.moveTo(68, H);
    g.lineTo(88, H);
    g.lineTo(104, 92);
    g.lineTo(84, 92);
    g.closePath();
    g.fillPath();
    // Anillos.
    g.lineStyle(3, 0x6d4c2a, 1);
    for (let y = H - 14; y > 100; y -= 20) {
      g.lineBetween(70 + (H - y) * 0.09, y, 88 + (H - y) * 0.09, y);
    }

    // Hojas: seis, en abanico, dos tonos para que no sea una mancha.
    const hojas = [
      [-78, -6, 0x2f7d3f], [-58, -48, 0x3c9a4e],
      [0, -62, 0x3c9a4e], [58, -48, 0x2f7d3f],
      [78, -4, 0x3c9a4e], [-20, -70, 0x2f7d3f],
    ];
    for (const [dx, dy, col] of hojas) {
      g.fillStyle(col, 1);
      g.beginPath();
      g.moveTo(94, 92);
      g.lineTo(94 + dx * 0.55, 92 + dy * 0.9 - 10);
      g.lineTo(94 + dx, 92 + dy + 26);
      g.lineTo(94 + dx * 0.6, 92 + dy * 0.8 + 16);
      g.closePath();
      g.fillPath();
    }

    // Cocos.
    g.fillStyle(0x6b4423, 1);
    g.fillCircle(84, 96, 9);
    g.fillCircle(102, 100, 8);

    g.generateTexture('tex-palmera', W, H);
    g.destroy();
  }

  texBanderines() {
    const W = 170;
    const H = 420;
    const g = this.g();

    // Cable con panza, como cuelga una soga de verdad.
    g.lineStyle(5, 0xf2efe6, 1);
    g.beginPath();
    g.moveTo(0, 10);
    g.lineTo(W / 2, 34);
    g.lineTo(W, 10);
    g.strokePath();

    // Banderines de a pares, alternando los colores de la marca.
    const colores = [HEX.azul, HEX.blanco, HEX.dorado, HEX.rojo, 0x4fb6e8];
    let i = 0;
    for (let y = 46; y < H - 40; y += 54) {
      for (const lado of [-1, 1]) {
        const x = W / 2 + lado * (28 + ((i % 3) * 14));
        const col = colores[i % colores.length];
        g.fillStyle(col, 1);
        g.fillTriangle(x - 20, y, x + 20, y, x, y + 40);
        // Dobladillo arriba, que es lo que lo hace leer como tela.
        g.fillStyle(0x000000, 0.12);
        g.fillRect(x - 20, y, 40, 5);
        i += 1;
      }
      // La soga sigue bajando entre fila y fila.
      g.lineStyle(4, 0xf2efe6, 1);
      g.lineBetween(W / 2 - 34, y, W / 2 + 34, y);
      g.lineBetween(W / 2, y, W / 2, y + 54);
    }

    g.generateTexture('tex-banderines', W, H);
    g.destroy();
  }

  /**
   * Regalo que cae.
   *
   * Importante: **no** se parece a la caja de regalo dorada que da una
   * transformación. Esta es verde y roja, sin halo ni brillos, y cae
   * girando. La dorada late en el lugar y tiene halo. Si alguna vez se
   * confunden, lo primero que hay que tocar es esto.
   */
  /**
   * El coco que cae.
   *
   * Reemplaza a la caja de regalo que caía girando. Importa que no se
   * parezca a la conservadora que da una transformación: aquélla es
   * blanca y azul con brillo, y ésta marrón y opaca. Si alguna vez se
   * confunden, hay que separarlos más todavía.
   */
  texCoco() {
    const S = 110;
    const g = this.g();

    // Cuerpo.
    g.fillStyle(0x6b4423, 1);
    g.fillCircle(S / 2, S / 2, 44);
    g.fillStyle(0x875933, 1);
    g.fillCircle(S / 2 - 8, S / 2 - 10, 34);

    // Fibra: unas pocas rayas, no una textura entera, que a este tamaño
    // se convierte en ruido.
    g.lineStyle(3, 0x4e3119, 0.8);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.lineBetween(
        S / 2 + Math.cos(a) * 16, S / 2 + Math.sin(a) * 16,
        S / 2 + Math.cos(a) * 40, S / 2 + Math.sin(a) * 40,
      );
    }

    // Los tres ojos del coco, que es lo que lo hace reconocible.
    g.fillStyle(0x3a2412, 1);
    g.fillCircle(S / 2 + 14, S / 2 - 12, 6);
    g.fillCircle(S / 2 + 22, S / 2 + 2, 6);
    g.fillCircle(S / 2 + 10, S / 2 + 12, 6);

    g.generateTexture('tex-coco', S, S);
    g.destroy();
  }

  // ------------------------------------------------------------------
  // Coleccionables
  // ------------------------------------------------------------------

  /**
   * Lo que se junta volando, del punto 10.
   *
   * El cucurucho dorado sigue siendo la moneda del juego. Lo que se suma
   * acá es variedad con jerarquía: el bastón y la estrella valen más y
   * salen menos, los helados de sabores valen lo mismo que el cucurucho y
   * están para que una formación no sea una fila de clones, y las letras
   * G-R-I-D-O son el premio gordo — juntar las cinco en una partida es un
   * objetivo que se persigue, no algo que pasa.
   */
  texColeccionables() {
    this.texPalito();
    this.texHelados();
    this.texEstrellaGrande();
    this.texLetrasGrido();
  }

  /** Bastón de caramelo. Vale más que un cucurucho y sale menos. */
  /**
   * El palito de agua, que ocupa el lugar del bastón de caramelo.
   *
   * Es el coleccionable del medio: vale más que un cucurucho y menos que
   * una estrella, así que tiene que distinguirse de los dos de un
   * vistazo. Lo hace por forma, no por color: es el único rectangular.
   */
  texPalito() {
    const W = 90;
    const H = 130;
    const g = this.g();

    // El palo de madera.
    g.fillStyle(0xe8c9a0, 1);
    g.fillRoundedRect(W / 2 - 7, 86, 14, 38, 6);

    // El helado: dos capas de sabor y el brillo.
    g.fillStyle(0xe5245c, 1);
    g.fillRoundedRect(W / 2 - 28, 10, 56, 84, 16);
    g.fillStyle(0xff7aa2, 1);
    g.fillRoundedRect(W / 2 - 28, 10, 56, 34, 16);
    g.fillStyle(HEX.blanco, 0.75);
    g.fillRoundedRect(W / 2 - 20, 20, 10, 52, 5);

    g.generateTexture('tex-palito', W, H);
    g.destroy();
  }

  /**
   * Cucuruchos de sabores.
   *
   * Mismo valor que el dorado: están para que una fila de coleccionables
   * no sea una fila de clones. Los sabores son los de Grido.
   */
  texHelados() {
    const sabores = [
      [0xf2a65a, 0xd98236], // dulce de leche
      [0xf06b8a, 0xd44a6b], // frutilla
      [0x8fd4a8, 0x5fae7e], // menta granizada
      [0x7a4a2e, 0x5c3420], // chocolate
    ];

    sabores.forEach(([claro, oscuro], i) => {
      const S = 90;
      const g = this.g();

      // Barquillo.
      g.fillStyle(0xd9a35f, 1);
      g.fillTriangle(27, 46, 63, 46, 45, 84);
      g.lineStyle(2, 0xb07f3f, 0.8);
      for (let k = -2; k <= 2; k++) {
        g.beginPath();
        g.moveTo(45 + k * 9, 46);
        g.lineTo(45 + k * 4, 80);
        g.strokePath();
      }

      // Dos bochas, la de abajo más oscura para que se separen.
      g.fillStyle(oscuro, 1);
      g.fillCircle(45, 42, 20);
      g.fillStyle(claro, 1);
      g.fillCircle(45, 26, 17);
      g.fillStyle(0xffffff, 0.35);
      g.fillCircle(39, 20, 6);

      g.generateTexture(`tex-helado-${i}`, S, S);
      g.destroy();
    });
  }

  /** Estrella de juntar. Más grande y más sólida que las del cielo. */
  texEstrellaGrande() {
    const S = 90;
    const g = this.g();
    const puntas = 5;
    const cx = 45;
    const cy = 45;

    const estrella = (radio, interior, color, alfa) => {
      g.fillStyle(color, alfa);
      g.beginPath();
      for (let i = 0; i < puntas * 2; i++) {
        const r = i % 2 ? interior : radio;
        const a = (i * Math.PI) / puntas - Math.PI / 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
      g.fillPath();
    };

    estrella(42, 19, HEX.dorado, 0.28);
    estrella(33, 14, HEX.dorado, 1);
    estrella(20, 8, 0xfff0bd, 1);

    g.generateTexture('tex-estrella-grande', S, S);
    g.destroy();
  }

  /**
   * Las cinco letras de GRIDO.
   *
   * Van por RenderTexture y no por Graphics porque hay que dibujar texto:
   * un Graphics no sabe de tipografías, y dibujar las letras a mano con
   * polígonos sería mucho trabajo para algo que la fuente ya resuelve.
   */
  texLetrasGrido() {
    const S = 96;

    for (const letra of ['G', 'R', 'I', 'D', 'O']) {
      // Disco: el mismo para todas, pero hay que redibujarlo porque cada
      // RenderTexture se queda con su propio dibujo.
      const g = this.g();
      g.fillStyle(HEX.dorado, 0.25);
      g.fillCircle(48, 48, 46);
      g.fillStyle(HEX.rojo, 1);
      g.fillCircle(48, 48, 36);
      g.fillStyle(HEX.dorado, 1);
      g.fillCircle(48, 48, 31);
      g.fillStyle(0xffffff, 0.3);
      g.fillEllipse(40, 32, 30, 16);

      const texto = this.add
        .text(48, 47, letra, {
          fontFamily: FUENTE.familia,
          fontSize: '46px',
          fontStyle: FUENTE.bold,
          color: COLOR.rojo,
        })
        .setOrigin(0.5);

      const rt = this.add.renderTexture(0, 0, S, S).setVisible(false);
      rt.draw(g, 0, 0);
      rt.draw(texto, 48, 47);
      rt.saveTexture(`tex-letra-${letra.toLowerCase()}`);

      texto.destroy();
      g.destroy();
    }
  }

  // ------------------------------------------------------------------
  // Parallax
  // ------------------------------------------------------------------

  /**
   * Las capas del fondo, del punto 7.
   *
   * Grido pidió cinco capas y "Navidad uruguaya y veraniega: sol, playas,
   * cerros, palmeras, luces", sin nieve. El juego pasa de noche porque el
   * reloj de la partida es el calor y Papá Noel se derrite, así que lo
   * veraniego se cuenta con la costa, los médanos y las palmeras, no con
   * un cielo de mediodía.
   *
   * Las tres que se repiten en loop son tileables: el borde derecho tiene
   * que cerrar con el izquierdo o se ve el corte cada vez que da la
   * vuelta. Por eso ninguna forma cruza x=0 ni x=720.
   */
  // ------------------------------------------------------------------
  // Ambientaciones de verano, de día
  // ------------------------------------------------------------------

  /**
   * Las tres ambientaciones del recorrido: ciudad, campo y playa.
   *
   * Grido sacó la noche de Navidad y pidió verano de día, y que el
   * escenario acompañe a la sucursal: Montevideo es ciudad, el interior
   * es campo y los locales de la costa son playa. Cada una genera sus
   * tres capas con las mismas medidas que las viejas (`tex-lejania`,
   * `tex-costa`, `tex-suelo`) para que la escena sólo tenga que cambiar
   * la textura del tileSprite y no rearmar el fondo.
   */
  texAmbientes() {
    this.texNubesDia();
    this.lejaniaCiudad();
    this.lejaniaCampo();
    this.lejaniaPlaya();
    this.costaCiudad();
    this.costaCampo();
    this.costaPlaya();
    this.sueloCiudad();
    this.sueloCampo();
    this.sueloPlaya();
  }

  /** Nubes blancas de verano, la capa más lenta. */
  texNubesDia() {
    const W = 720;
    const H = 200;
    const g = this.g();

    const nube = (x, y, e, alfa) => {
      g.fillStyle(0xffffff, alfa);
      g.fillEllipse(x, y, 160 * e, 38 * e);
      g.fillEllipse(x - 46 * e, y + 7 * e, 96 * e, 28 * e);
      g.fillEllipse(x + 50 * e, y + 6 * e, 108 * e, 26 * e);
      g.fillEllipse(x + 8 * e, y - 13 * e, 104 * e, 30 * e);
      // Sombra abajo: sin esto la nube es una mancha y no un volumen.
      g.fillStyle(0xd3e7f2, alfa * 0.75);
      g.fillEllipse(x - 10 * e, y + 15 * e, 120 * e, 14 * e);
    };

    nube(130, 54, 1, 0.92);
    nube(368, 122, 1.25, 0.8);
    nube(566, 46, 0.85, 0.86);
    nube(252, 170, 0.7, 0.65);
    nube(648, 154, 1, 0.6);

    g.generateTexture('tex-nubes-dia', W, H);
    g.destroy();
  }

  // --- lejanía (capa 2): lo que se ve en el horizonte -----------------

  /** Skyline de Montevideo, lavado por la distancia y el calor. */
  lejaniaCiudad() {
    const W = 720;
    const H = 280;
    const g = this.g();
    const base = 230;

    // Bruma de verano: el horizonte no es una línea nítida al mediodía.
    g.fillStyle(0xbfe0f0, 1);
    g.fillRect(0, base - 6, W, H - base + 6);

    const torres = [
      [10, 92, 46], [62, 140, 38], [108, 70, 52], [168, 164, 42],
      [216, 104, 58], [282, 132, 40], [328, 186, 48], [384, 96, 54],
      [446, 150, 44], [498, 118, 60], [566, 172, 40], [614, 88, 56],
      [676, 126, 44],
    ];
    for (const [x, alto, ancho] of torres) {
      g.fillStyle(0x8fb3cc, 1);
      g.fillRect(x, base - alto, ancho, alto);
      // Cara iluminada: el sol pega de la izquierda en todo el juego.
      g.fillStyle(0xa8c6da, 1);
      g.fillRect(x, base - alto, Math.min(10, ancho), alto);
    }

    // La Torre Antel, que es lo que hace que el skyline sea éste.
    g.fillStyle(0x7ea6c2, 1);
    g.fillRect(246, base - 232, 30, 232);
    g.fillStyle(0x9abdd3, 1);
    g.fillRect(246, base - 232, 7, 232);
    g.fillTriangle(241, base - 232, 281, base - 232, 261, base - 256);

    g.generateTexture('tex-lejania-ciudad', W, H);
    g.destroy();
  }

  /** Cuchillas: lomadas verdes, que es lo que se ve desde la ruta. */
  lejaniaCampo() {
    const W = 720;
    const H = 280;
    const g = this.g();
    const base = 230;

    const loma = (color, amplitud, nivel, fase) => {
      g.fillStyle(color, 1);
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) {
        const y = nivel - Math.sin((x / W) * Math.PI * 2 + fase) * amplitud;
        g.lineTo(x, y);
      }
      g.lineTo(W, H);
      g.closePath();
      g.fillPath();
    };

    loma(0x9cc4a4, 26, base - 56, 0);
    loma(0x7fb084, 22, base - 26, 2.1);
    loma(0x639a69, 18, base, 4.2);

    // Montecitos de eucaliptos en la loma del medio.
    for (const [x, e] of [[90, 1], [210, 0.8], [330, 1.1], [470, 0.9], [600, 1], [680, 0.75]]) {
      g.fillStyle(0x4e8757, 1);
      g.fillEllipse(x, base - 34, 54 * e, 30 * e);
      g.fillEllipse(x + 22 * e, base - 28, 40 * e, 24 * e);
    }

    g.generateTexture('tex-lejania-campo', W, H);
    g.destroy();
  }

  /** Mar abierto y una isla, para que el horizonte no sea una regla. */
  lejaniaPlaya() {
    const W = 720;
    const H = 280;
    const g = this.g();
    const horizonte = 150;

    g.fillStyle(0x3fa3cf, 1);
    g.fillRect(0, horizonte, W, H - horizonte);
    // El mar se aclara hacia el horizonte.
    g.fillStyle(0x6cc0e0, 0.75);
    g.fillRect(0, horizonte, W, 26);

    // Reflejos: rayas cortas, más juntas cerca del horizonte.
    g.fillStyle(0xffffff, 0.45);
    for (let i = 0; i < 46; i++) {
      const y = horizonte + 10 + (i * i) % (H - horizonte - 16);
      const x = (i * 137) % (W - 70);
      g.fillRect(x, y, 34 + (i % 4) * 12, 3);
    }

    // Isla de Flores a lo lejos.
    g.fillStyle(0x5e8fa6, 1);
    g.fillEllipse(540, horizonte + 4, 120, 26);
    g.fillTriangle(512, horizonte + 2, 568, horizonte + 2, 540, horizonte - 18);

    g.generateTexture('tex-lejania-playa', W, H);
    g.destroy();
  }

  // --- costa (capa 4): lo que pasa cerca, por delante de la lejanía ---

  /**
   * Manzana montevideana: edificios bajos, toldos y un árbol de vereda.
   *
   * Va con color saturado y sombra marcada, al revés que la lejanía: es
   * la capa que da la sensación de velocidad, y si fuera pálida el
   * jugador no tendría contra qué medir cuánto se está moviendo.
   */
  costaCiudad() {
    const W = 720;
    const H = 300;
    const g = this.g();
    const base = 268;

    const FACHADAS = [0xe8d3b0, 0xd9b48c, 0xf0e2cd, 0xc9a179, 0xe3cdb4];

    const edificios = [
      [16, 140, 76], [96, 92, 60], [162, 176, 68], [236, 112, 56],
      [298, 158, 80], [384, 100, 52], [442, 188, 70], [518, 130, 60],
      [584, 164, 64], [654, 108, 58],
    ];
    edificios.forEach(([x, alto, ancho], i) => {
      g.fillStyle(FACHADAS[i % FACHADAS.length], 1);
      g.fillRect(x, base - alto, ancho, alto);
      // Medianera en sombra, del lado contrario al sol.
      g.fillStyle(0x000000, 0.14);
      g.fillRect(x + ancho - 9, base - alto, 9, alto);
      // Cornisa.
      g.fillStyle(0xffffff, 0.5);
      g.fillRect(x, base - alto, ancho, 5);

      // Ventanas, con el vidrio reflejando el cielo.
      g.fillStyle(0x7fb8d8, 1);
      for (let fy = base - alto + 18; fy < base - 26; fy += 26) {
        for (let fx = x + 9; fx < x + ancho - 13; fx += 21) {
          g.fillRect(fx, fy, 12, 15);
        }
      }
      // Toldo de planta baja: el detalle que lo hace una calle y no una caja.
      g.fillStyle(i % 2 ? 0xd62828 : 0x1b5e9c, 1);
      g.fillRect(x + 6, base - 30, ancho - 12, 10);
    });

    // Árboles de vereda, por delante de los edificios.
    for (const x of [78, 272, 420, 566, 694]) {
      g.fillStyle(0x6b4a2a, 1);
      g.fillRect(x - 4, base - 54, 9, 54);
      g.fillStyle(0x3f8a44, 1);
      g.fillEllipse(x, base - 68, 62, 52);
      g.fillStyle(0x4fa355, 1);
      g.fillEllipse(x - 10, base - 76, 40, 34);
    }

    g.generateTexture('tex-costa-ciudad', W, H);
    g.destroy();
  }

  /** Chacra: alambrado, molino, galpón y algún eucalipto. */
  costaCampo() {
    const W = 720;
    const H = 300;
    const g = this.g();
    const base = 268;

    // Pastizal alto al fondo de la franja.
    g.fillStyle(0x7cae63, 1);
    g.fillRect(0, base - 34, W, 34);

    // Alambrado: siete hilos de postes que recorren todo el tile.
    g.fillStyle(0x8a6b43, 1);
    for (let x = 12; x < W; x += 58) g.fillRect(x, base - 62, 6, 62);
    g.lineStyle(2, 0xb9a98c, 0.9);
    for (const y of [base - 56, base - 42, base - 28]) {
      g.lineBetween(0, y, W, y);
    }

    // Molino de viento, que es lo que dice "campo uruguayo" de una.
    const mx = 190;
    g.fillStyle(0x9a9a9a, 1);
    g.fillTriangle(mx - 16, base, mx - 7, base - 96, mx + 7, base - 96);
    g.fillTriangle(mx + 16, base, mx + 7, base - 96, mx - 7, base - 96);
    g.fillStyle(0xcfcfcf, 1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.fillTriangle(
        mx, base - 102,
        mx + Math.cos(a) * 26, base - 102 + Math.sin(a) * 26,
        mx + Math.cos(a + 0.5) * 26, base - 102 + Math.sin(a + 0.5) * 26,
      );
    }

    // Galpón de chapa.
    g.fillStyle(0xc0603a, 1);
    g.fillRect(420, base - 66, 130, 66);
    g.fillStyle(0x8f4328, 1);
    g.fillTriangle(410, base - 66, 560, base - 66, 485, base - 100);
    g.fillStyle(0x5d2f1c, 1);
    g.fillRect(472, base - 36, 26, 36);

    // Eucaliptos sueltos.
    for (const [x, e] of [[310, 1], [620, 1.15], [690, 0.8]]) {
      g.fillStyle(0x6b4a2a, 1);
      g.fillRect(x - 5, base - 78 * e, 10, 78 * e);
      g.fillStyle(0x3f7a46, 1);
      g.fillEllipse(x, base - 94 * e, 56 * e, 62 * e);
      g.fillStyle(0x4f9153, 1);
      g.fillEllipse(x - 9 * e, base - 104 * e, 34 * e, 38 * e);
    }

    g.generateTexture('tex-costa-campo', W, H);
    g.destroy();
  }

  /** Rambla: médano con pasto, palmeras y sombrillas. */
  costaPlaya() {
    const W = 720;
    const H = 300;
    const g = this.g();
    const base = 268;

    // Médano: una onda de arena clara que corta la franja.
    g.fillStyle(0xe6cfa0, 1);
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 24) {
      g.lineTo(x, base - 24 - Math.sin((x / W) * Math.PI * 4) * 14);
    }
    g.lineTo(W, H);
    g.closePath();
    g.fillPath();

    // Pasto de médano.
    g.lineStyle(2, 0x9bab62, 0.9);
    for (let x = 6; x < W; x += 17) {
      const y = base - 24 - Math.sin((x / W) * Math.PI * 4) * 14;
      g.lineBetween(x, y, x + 5, y - 16);
      g.lineBetween(x + 3, y, x, y - 13);
    }

    // Palmeras.
    const palmera = (x, e) => {
      g.fillStyle(0x8a6239, 1);
      for (let i = 0; i < 9; i++) {
        g.fillRect(x - 5 * e + i * 0.7 * e, base - 30 - i * 13 * e, 10 * e, 13 * e);
      }
      const cy = base - 30 - 9 * 13 * e;
      g.fillStyle(0x2f8f54, 1);
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        g.fillTriangle(
          x + 5 * e, cy,
          x + Math.cos(a) * 62 * e, cy + Math.sin(a) * 30 * e,
          x + Math.cos(a + 0.33) * 56 * e, cy + Math.sin(a + 0.33) * 34 * e,
        );
      }
      g.fillStyle(0xd8a53c, 1);
      g.fillCircle(x + 5 * e, cy + 6 * e, 6 * e);
    };
    palmera(90, 1);
    palmera(300, 0.82);
    palmera(560, 1.1);

    // Sombrillas, en los colores de Grido.
    const sombrilla = (x, e, color) => {
      g.fillStyle(0xb9a98c, 1);
      g.fillRect(x - 2, base - 56 * e, 4, 56 * e);
      g.fillStyle(color, 1);
      g.fillEllipse(x, base - 56 * e, 86 * e, 30 * e);
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(x - 43 * e, base - 56 * e, x - 14 * e, base - 56 * e, x - 28 * e, base - 70 * e);
      g.fillTriangle(x + 14 * e, base - 56 * e, x + 43 * e, base - 56 * e, x + 28 * e, base - 70 * e);
    };
    sombrilla(196, 1, 0xd62828);
    sombrilla(424, 0.88, 0x1b5e9c);
    sombrilla(656, 1.05, 0xd62828);

    g.generateTexture('tex-costa-playa', W, H);
    g.destroy();
  }

  // --- suelo (capa 8): donde cae el helado -----------------------------

  /**
   * Suelo de ciudad: calle, cordón y vereda.
   *
   * Los tres suelos comparten la misma estructura —una banda de 16 px de
   * borde, después la superficie— porque es contra ese borde que el
   * jugador calcula dónde va a caer el helado. Cambia el color, no la
   * lectura.
   */
  sueloCiudad() {
    const W = 720;
    const H = 180;
    const g = this.g();

    g.fillStyle(0x4b5260, 1);
    g.fillRect(0, 0, W, H);
    g.fillStyle(0x8e98a6, 1);
    g.fillRect(0, 0, W, 16);
    g.fillStyle(0xb6bfc9, 1);
    g.fillRect(0, 16, W, 26);
    for (let x = 0; x < W; x += 60) {
      g.fillStyle(0x97a1ad, 1);
      g.fillRect(x, 16, 2, 26);
    }
    // Línea discontinua del asfalto.
    g.fillStyle(0xe8e2c8, 0.8);
    for (let x = 10; x < W; x += 90) g.fillRect(x, 92, 44, 7);

    g.generateTexture('tex-suelo-ciudad', W, H);
    g.destroy();
  }

  /** Suelo de campo: banquina de tierra y pasto. */
  sueloCampo() {
    const W = 720;
    const H = 180;
    const g = this.g();

    g.fillStyle(0xb98b52, 1);
    g.fillRect(0, 0, W, H);
    g.fillStyle(0x5e9b4a, 1);
    g.fillRect(0, 0, W, 16);
    g.fillStyle(0x6fae57, 1);
    g.fillRect(0, 16, W, 26);
    for (let x = 4; x < W; x += 19) {
      g.fillStyle(0x4f8b3f, 1);
      g.fillTriangle(x, 42, x + 5, 28, x + 10, 42);
    }
    // Huella de la camioneta.
    g.fillStyle(0xa2763f, 1);
    g.fillRect(0, 74, W, 14);
    g.fillRect(0, 108, W, 14);
    // Piedritas.
    g.fillStyle(0xcfa872, 1);
    for (let i = 0; i < 40; i++) g.fillCircle((i * 73) % W, 50 + ((i * 37) % 120), 3);

    g.generateTexture('tex-suelo-campo', W, H);
    g.destroy();
  }

  /** Suelo de playa: arena seca arriba, mojada al borde del agua. */
  sueloPlaya() {
    const W = 720;
    const H = 180;
    const g = this.g();

    g.fillStyle(0xf0dcac, 1);
    g.fillRect(0, 0, W, H);
    g.fillStyle(0xcbb27c, 1);
    g.fillRect(0, 0, W, 16);
    g.fillStyle(0xe4cd98, 1);
    g.fillRect(0, 16, W, 26);
    // Arena mojada y espuma abajo: el agua queda fuera de la zona de juego.
    g.fillStyle(0xd8c089, 1);
    g.fillRect(0, 112, W, H - 112);
    g.fillStyle(0xffffff, 0.55);
    for (let x = 0; x < W; x += 36) {
      g.fillEllipse(x + 18, 116, 40, 10);
    }
    // Huellas y conchillas.
    g.fillStyle(0xd2b980, 1);
    for (let i = 0; i < 26; i++) g.fillEllipse((i * 91) % W, 52 + ((i * 29) % 52), 11, 7);

    g.generateTexture('tex-suelo-playa', W, H);
    g.destroy();
  }

  // ------------------------------------------------------------------
  // El repartidor de Grido
  // ------------------------------------------------------------------

  /**
   * Las cuatro poses del personaje.
   *
   * Grido sacó a Papá Noel y pidió un repartidor de azul con gorra de
   * visera. Las cuatro poses se generan acá, con las mismas claves que
   * usaban los renders viejos (`pnVuelo`, `pnChoque`, `pnFestejo`,
   * `pnHot`), así ni el jugador ni el fin de partida ni el menú se
   * enteran del cambio. Los `.webp` viejos salieron de `IMAGENES`: si
   * siguieran ahí, Preload correría después de Boot y los pisaría.
   *
   * Es dibujo vectorial y no un render, que es un estilo distinto del
   * Papá Noel que había. A favor: el personaje queda hecho del mismo
   * material que los obstáculos, los vehículos y los hitos, que también
   * se dibujan por código, y a 90 px de alto en un celular una silueta
   * limpia se lee mejor que un render con degradés.
   */
  texRepartidor() {
    this.poseRepartidor('pnVuelo', 'vuelo', 220, 320);
    this.poseRepartidor('pnChoque', 'choque', 220, 320);
    this.poseRepartidor('pnFestejo', 'festejo', 256, 400);
    this.poseRepartidor('pnHot', 'calor', 256, 400);
  }

  /**
   * @param {string} clave
   * @param {'vuelo'|'choque'|'festejo'|'calor'} pose
   * @param {number} W
   * @param {number} H
   */
  poseRepartidor(clave, pose, W, H) {
    const g = this.g();
    this.dibujarRepartidor(g, W / 2, H, Math.min(W / 220, H / 320), pose);
    g.generateTexture(clave, W, H);
    g.destroy();
  }

  /**
   * Dibuja el repartidor parado sobre `(x, piso)`, hacia la derecha.
   *
   * El orden importa y es el de siempre: lo que va detrás primero. Brazo
   * de atrás, piernas, pantalón, remera, cabeza, gorra, cara y recién al
   * final el brazo de adelante con el helado, que es lo único que puede
   * taparle el pecho.
   *
   * @param {Phaser.GameObjects.Graphics} g
   * @param {number} x centro horizontal
   * @param {number} piso y donde apoyan los pies
   * @param {number} e escala
   * @param {'vuelo'|'choque'|'festejo'|'calor'} pose
   */
  dibujarRepartidor(g, x, piso, e, pose) {
    const AZUL = 0x10069f; // el del wordmark Grido
    const AZUL_LUZ = 0x3328e0;
    const AZUL_SOMBRA = 0x070342;
    const PIEL = 0xf6c9a4;
    const PIEL_SOMBRA = 0xd79e78;
    const PELO = 0x3a2a20;
    const BLANCO = 0xffffff;

    const u = (n) => n * e;
    const vuela = pose === 'vuelo';
    const choca = pose === 'choque';
    const festeja = pose === 'festejo';
    const calor = pose === 'calor';

    /*
     * Brazos y piernas son trazos gruesos con las puntas redondeadas, no
     * rectángulos. Con rectángulos cada pose nueva obligaba a inventar un
     * ángulo que `fillRoundedRect` no sabe dibujar, y terminaban todas
     * siendo la misma figura parada con el brazo en alto. Un trazo va de
     * un punto a otro y la pose se escribe en las coordenadas.
     */
    const miembro = (x1, y1, x2, y2, grosor, color) => {
      g.lineStyle(grosor, color, 1);
      g.lineBetween(x1, y1, x2, y2);
      g.fillStyle(color, 1);
      g.fillCircle(x1, y1, grosor / 2);
      g.fillCircle(x2, y2, grosor / 2);
    };

    const championes = (px, py, giro) => {
      g.fillStyle(BLANCO, 1);
      g.fillEllipse(px + giro, py, u(38), u(20));
      g.fillStyle(AZUL, 1);
      g.fillEllipse(px + giro, py + u(7), u(38), u(8));
    };

    // Volando se inclina hacia adelante: la cabeza se adelanta y las
    // piernas quedan atrás. Es lo que separa esta pose de las otras tres,
    // que están paradas.
    const incl = vuela ? u(16) : 0;
    const cabezaR = u(44);
    const cabezaY = piso - u(232) + (vuela ? u(6) : 0);
    const hombroY = piso - u(170);
    const caderaY = piso - u(104);
    const cabezaX = x + incl;

    // --- piernas ------------------------------------------------------
    if (vuela) {
      // Las dos atrás, una recogida: está en el aire.
      miembro(x - u(6), caderaY + u(6), x - u(56), caderaY + u(40), u(22), PIEL);
      championes(x - u(62), caderaY + u(42), -u(6));
      miembro(x + u(8), caderaY + u(6), x - u(26), piso - u(26), u(22), PIEL_SOMBRA);
      championes(x - u(32), piso - u(22), -u(4));
    } else if (choca) {
      // Las dos para arriba y abiertas: se le fue el piso.
      miembro(x - u(8), caderaY + u(6), x - u(52), caderaY + u(56), u(22), PIEL);
      championes(x - u(58), caderaY + u(60), -u(8));
      miembro(x + u(10), caderaY + u(6), x + u(48), caderaY + u(48), u(22), PIEL_SOMBRA);
      championes(x + u(54), caderaY + u(52), u(8));
    } else if (festeja) {
      // Saltando: las piernas abiertas y los pies despegados.
      miembro(x - u(12), caderaY + u(4), x - u(34), piso - u(30), u(22), PIEL);
      championes(x - u(38), piso - u(24), -u(6));
      miembro(x + u(12), caderaY + u(4), x + u(34), piso - u(30), u(22), PIEL_SOMBRA);
      championes(x + u(38), piso - u(24), u(6));
    } else {
      // De pie, las piernas juntas y flojas.
      miembro(x - u(12), caderaY + u(4), x - u(16), piso - u(22), u(22), PIEL);
      championes(x - u(18), piso - u(16), -u(4));
      miembro(x + u(12), caderaY + u(4), x + u(16), piso - u(22), u(22), PIEL_SOMBRA);
      championes(x + u(18), piso - u(16), u(4));
    }

    // --- brazo de atrás (antes del torso: va tapado por el cuerpo) -----
    if (choca) {
      miembro(x - u(26), hombroY + u(8), x - u(56), hombroY - u(50), u(19), PIEL_SOMBRA);
    } else if (festeja) {
      miembro(x - u(26), hombroY + u(8), x - u(62), hombroY - u(62), u(19), PIEL_SOMBRA);
    } else if (vuela) {
      // Estirado hacia atrás: corta el aire.
      miembro(x - u(24), hombroY + u(10), x - u(72), hombroY + u(34), u(19), PIEL_SOMBRA);
    } else {
      miembro(x - u(26), hombroY + u(8), x - u(34), hombroY + u(74), u(19), PIEL_SOMBRA);
    }

    // --- short --------------------------------------------------------
    g.fillStyle(AZUL_SOMBRA, 1);
    g.fillRoundedRect(x - u(42), caderaY - u(30), u(84), u(44), u(14));
    g.fillStyle(AZUL, 1);
    g.fillRoundedRect(x - u(42), caderaY - u(34), u(84), u(40), u(14));
    g.fillStyle(BLANCO, 0.9);
    g.fillRect(x + u(29), caderaY - u(30), u(5), u(28));

    // --- remera -------------------------------------------------------
    // Trapecio: hombros anchos arriba, cintura más angosta. Un rectángulo
    // redondeado le daba forma de tubo y el personaje no tenía cuerpo.
    const hombroIzq = x - u(48) + incl * 0.5;
    const hombroDer = x + u(48) + incl * 0.5;
    g.fillStyle(AZUL, 1);
    g.beginPath();
    g.moveTo(hombroIzq, hombroY - u(10));
    g.lineTo(hombroDer, hombroY - u(10));
    g.lineTo(x + u(40), caderaY - u(18));
    g.lineTo(x - u(40), caderaY - u(18));
    g.closePath();
    g.fillPath();
    g.fillRoundedRect(x - u(40), caderaY - u(34), u(80), u(24), u(10));
    // Luz desde la izquierda, que es de donde da el sol en todo el juego.
    g.fillStyle(AZUL_LUZ, 1);
    g.beginPath();
    g.moveTo(hombroIzq, hombroY - u(10));
    g.lineTo(hombroIzq + u(22), hombroY - u(10));
    g.lineTo(x - u(22), caderaY - u(16));
    g.lineTo(x - u(40), caderaY - u(16));
    g.closePath();
    g.fillPath();
    // Hombros redondeados, para que el trapecio no termine en punta.
    g.fillStyle(AZUL, 1);
    g.fillCircle(hombroDer - u(8), hombroY - u(6), u(13));
    g.fillStyle(AZUL_LUZ, 1);
    g.fillCircle(hombroIzq + u(8), hombroY - u(6), u(13));

    // Cuello de polo.
    g.fillStyle(BLANCO, 1);
    g.fillTriangle(
      cabezaX - u(15), hombroY - u(12),
      cabezaX + u(15), hombroY - u(12),
      cabezaX, hombroY + u(16),
    );

    // Vivo blanco en el ruedo de la remera. La remera y el short son del
    // mismo azul, así que sin esta línea el torso y las piernas eran un
    // solo bloque y el personaje perdía la cintura.
    g.fillStyle(BLANCO, 1);
    g.fillRect(x - u(41), caderaY - u(22), u(82), u(5));

    // Logo Grido en el pecho: la sonrisa sola. El wordmark entero, al
    // tamaño al que se ve el personaje en el celular, es una mancha.
    this.sonrisaGrido(g, x + u(4), hombroY + u(30), u(17), u(5), BLANCO);

    // --- cabeza -------------------------------------------------------
    g.fillStyle(PIEL_SOMBRA, 1);
    g.fillCircle(cabezaX - cabezaR + u(8), cabezaY + u(8), u(9));
    g.fillStyle(PIEL, 1);
    g.fillCircle(cabezaX, cabezaY, cabezaR);
    // Pelo asomando por la nuca.
    g.fillStyle(PELO, 1);
    g.fillRoundedRect(cabezaX - cabezaR, cabezaY - u(16), u(16), u(30), u(7));

    // --- gorra --------------------------------------------------------
    // Copa.
    g.fillStyle(AZUL, 1);
    g.beginPath();
    g.arc(cabezaX, cabezaY - u(10), cabezaR + u(4), Math.PI, 0);
    g.closePath();
    g.fillPath();
    g.fillRect(cabezaX - cabezaR - u(4), cabezaY - u(16), (cabezaR + u(4)) * 2, u(10));
    g.fillStyle(AZUL_LUZ, 1);
    g.beginPath();
    g.arc(cabezaX, cabezaY - u(10), cabezaR + u(4), Math.PI, Math.PI * 1.45);
    g.lineTo(cabezaX, cabezaY - u(10));
    g.closePath();
    g.fillPath();
    g.fillStyle(AZUL_SOMBRA, 1);
    g.fillCircle(cabezaX, cabezaY - cabezaR - u(16), u(6));

    /*
     * La visera.
     *
     * Es lo que Grido pidió por su nombre, así que tiene que leerse a 80
     * px de alto: sale bien afuera de la cabeza, va en el azul más
     * oscuro de los tres para despegarse de la copa, y deja una sombra
     * sobre la frente. En el choque va torcida, que es la manera más
     * barata de contar que el golpe lo despeinó.
     */
    const viseraY = cabezaY - u(8) + (choca ? -u(10) : 0);
    g.fillStyle(AZUL_SOMBRA, 1);
    g.fillEllipse(cabezaX + u(36), viseraY, u(86), u(20));
    g.fillStyle(AZUL, 1);
    g.fillEllipse(cabezaX + u(34), viseraY - u(4), u(82), u(16));
    // Sombra de la visera sobre la cara.
    g.fillStyle(0x000000, 0.12);
    g.fillEllipse(cabezaX + u(14), viseraY + u(10), u(60), u(12));

    // Logo en el frente de la gorra.
    this.sonrisaGrido(g, cabezaX + u(10), cabezaY - u(30), u(12), u(4), BLANCO);

    // --- cara ---------------------------------------------------------
    const ojoY = cabezaY + u(10);
    if (choca) {
      g.lineStyle(u(4), PELO, 1);
      for (const dx of [u(4), u(24)]) {
        g.lineBetween(cabezaX + dx - u(6), ojoY - u(6), cabezaX + dx + u(6), ojoY + u(6));
        g.lineBetween(cabezaX + dx + u(6), ojoY - u(6), cabezaX + dx - u(6), ojoY + u(6));
      }
    } else if (calor) {
      g.lineStyle(u(4), PELO, 1);
      g.lineBetween(cabezaX - u(2), ojoY, cabezaX + u(10), ojoY + u(5));
      g.lineBetween(cabezaX + u(18), ojoY + u(5), cabezaX + u(30), ojoY);
      // Gota de transpiración.
      g.fillStyle(0x7fd4f5, 1);
      g.fillCircle(cabezaX + u(38), cabezaY + u(4), u(7));
      g.fillTriangle(
        cabezaX + u(32), cabezaY + u(2),
        cabezaX + u(44), cabezaY + u(2),
        cabezaX + u(38), cabezaY - u(12),
      );
    } else {
      g.fillStyle(PELO, 1);
      g.fillCircle(cabezaX + u(5), ojoY, u(5));
      g.fillCircle(cabezaX + u(24), ojoY, u(5));
      // Brillo: sin esto la mirada queda muerta.
      g.fillStyle(BLANCO, 1);
      g.fillCircle(cabezaX + u(7), ojoY - u(2), u(2));
      g.fillCircle(cabezaX + u(26), ojoY - u(2), u(2));
    }

    // Boca.
    if (calor) {
      g.fillStyle(0x8c3a3a, 1);
      g.fillEllipse(cabezaX + u(14), cabezaY + u(30), u(20), u(16));
    } else {
      g.lineStyle(u(5), 0x8c3a3a, 1);
      g.beginPath();
      g.arc(
        cabezaX + u(14), cabezaY + u(20), festeja ? u(20) : u(14),
        Phaser.Math.DegToRad(festeja ? 0 : 25),
        Phaser.Math.DegToRad(festeja ? 180 : 155),
      );
      g.strokePath();
    }

    g.fillStyle(0xe8836f, calor ? 0.55 : 0.28);
    g.fillCircle(cabezaX + u(34), cabezaY + u(20), u(9));

    // --- brazo de adelante y helado ------------------------------------
    /*
     * El brazo de adelante sale hacia afuera y no hacia arriba. Subiéndolo
     * derecho le pasaba por delante de la cara y tapaba lo único que
     * identifica al personaje, que es la gorra con el logo.
     */
    const hombro = [x + u(30) + incl * 0.5, hombroY];
    let mano;
    if (vuela) {
      mano = [x + u(86), hombroY - u(26)];
    } else if (choca) {
      mano = [x + u(66), hombroY - u(56)];
    } else if (festeja) {
      mano = [x + u(72), hombroY - u(68)];
    } else {
      mano = [x + u(46), hombroY + u(72)];
    }
    miembro(hombro[0], hombro[1], mano[0], mano[1], u(20), PIEL);

    // El helado: lo lleva en alto salvo cuando está derretido, que es
    // justamente cuando ya no puede con él, y cuando choca, que lo suelta.
    if (vuela || festeja) this.conoEnMano(g, mano[0], mano[1] - u(20), e);
    if (choca) {
      // Volando por el aire, dado vuelta.
      this.conoEnMano(g, mano[0] + u(26), mano[1] - u(44), e * 0.8);
    }
  }

  /**
   * La sonrisa del logo de Grido.
   *
   * Es la parte de la marca que sobrevive al achique: el wordmark
   * completo, al tamaño al que se ve el personaje, no se lee. Va en el
   * pecho y en el frente de la gorra, que es donde Grido la pidió.
   *
   * @param {Phaser.GameObjects.Graphics} g
   * @param {number} x
   * @param {number} y centro del arco
   * @param {number} r radio
   * @param {number} grosor
   * @param {number} color
   */
  sonrisaGrido(g, x, y, r, grosor, color) {
    g.lineStyle(grosor, color, 1);
    g.beginPath();
    g.arc(x, y, r, Phaser.Math.DegToRad(15), Phaser.Math.DegToRad(165));
    g.strokePath();
    g.fillStyle(color, 1);
    g.fillCircle(x, y - r * 1.05, grosor * 0.8);
  }

  /**
   * Un cucurucho en la mano, de frutilla.
   *
   * @param {Phaser.GameObjects.Graphics} g
   * @param {number} x
   * @param {number} y punta de arriba de la bocha
   * @param {number} e
   */
  conoEnMano(g, x, y, e) {
    const u = (n) => n * e;
    g.fillStyle(0xd9a05b, 1);
    g.fillTriangle(x - u(13), y + u(14), x + u(13), y + u(14), x, y + u(50));
    g.fillStyle(0xc08944, 1);
    g.fillTriangle(x + u(3), y + u(14), x + u(13), y + u(14), x, y + u(50));
    g.fillStyle(0xf7a8bd, 1);
    g.fillCircle(x - u(6), y + u(6), u(12));
    g.fillCircle(x + u(7), y + u(4), u(11));
    g.fillStyle(0xfff0f4, 1);
    g.fillCircle(x - u(8), y + u(1), u(5));
  }

  texCapasFondo() {
    this.texNubes();
    this.texLejania();
    this.texCosta();
  }

  /** Capa 1: nubes finas de noche. Es la que se mueve más despacio. */
  texNubes() {
    const W = 720;
    const H = 200;
    const g = this.g();

    const nube = (x, y, e, alfa) => {
      g.fillStyle(0x3a2f7a, alfa);
      g.fillEllipse(x, y, 150 * e, 34 * e);
      g.fillEllipse(x - 42 * e, y + 6 * e, 90 * e, 26 * e);
      g.fillEllipse(x + 46 * e, y + 5 * e, 100 * e, 24 * e);
      g.fillStyle(0x4a3d95, alfa * 0.8);
      g.fillEllipse(x + 6 * e, y - 9 * e, 96 * e, 20 * e);
    };

    nube(130, 50, 1, 0.5);
    nube(360, 118, 1.25, 0.38);
    nube(560, 44, 0.85, 0.44);
    nube(250, 166, 0.7, 0.3);
    nube(640, 150, 1, 0.26);

    g.generateTexture('tex-nubes', W, H);
    g.destroy();
  }

  /**
   * Capa 2: el paisaje lejano. Cerros y mar.
   *
   * Va casi plano de color: a esta distancia lo único que tiene que hacer
   * es dar profundidad y no competir con los obstáculos, que son lo que
   * el jugador tiene que ver.
   */
  texLejania() {
    const W = 720;
    const H = 280;
    const g = this.g();

    // Mar, abajo del todo, con unas rayas de reflejo.
    g.fillStyle(0x16125e, 1);
    g.fillRect(0, 196, W, H - 196);
    g.fillStyle(0x241c86, 0.8);
    for (let i = 0; i < 26; i++) {
      const x = (i * 97) % (W - 60);
      g.fillRect(x, 208 + (i % 5) * 13, 46, 3);
    }

    // Cerros: tres tandas, la de atrás más clara.
    const cerro = (x, ancho, alto, color) => {
      g.fillStyle(color, 1);
      g.fillTriangle(x - ancho / 2, 200, x + ancho / 2, 200, x, 200 - alto);
    };

    for (const [x, a, h] of [[90, 230, 92], [300, 280, 118], [520, 250, 96], [690, 200, 74]]) {
      cerro(x, a, h, 0x2a2168);
    }
    for (const [x, a, h] of [[180, 190, 66], [420, 230, 84], [620, 180, 58]]) {
      cerro(x, a, h, 0x1e1856);
    }

    // Médanos: la franja veraniega que pidió el documento.
    g.fillStyle(0x3b3372, 1);
    g.beginPath();
    g.moveTo(0, 200);
    for (let x = 0; x <= W; x += 60) {
      g.lineTo(x, 200 - Math.sin((x / W) * Math.PI * 4) * 9);
    }
    g.lineTo(W, 230);
    g.lineTo(0, 230);
    g.closePath();
    g.fillPath();

    g.generateTexture('tex-lejania', W, H);
    g.destroy();
  }

  /**
   * Capa 4: la costa cercana. Palmeras, ramblas y luces de Navidad.
   *
   * Reemplaza al skyline plano que había: ahí estaba la ciudad y nada
   * más, y el documento pide que se lea la Navidad uruguaya de verano.
   */
  texCosta() {
    const W = 720;
    const H = 300;
    const g = this.g();
    const base = 268;

    // Edificios de la rambla. Alturas a mano para que el tile cierre.
    const edificios = [
      [20, 150, 74], [96, 96, 58], [160, 186, 66], [232, 120, 54],
      [292, 164, 78], [376, 108, 50], [432, 196, 68], [506, 138, 58],
      [570, 172, 62], [638, 112, 52],
    ];
    for (const [x, alto, ancho] of edificios) {
      g.fillStyle(0x191263, 1);
      g.fillRect(x, base - alto, ancho, alto);
      // Ventanas encendidas: son las que dan vida al fondo de noche.
      g.fillStyle(0xffd98a, 0.75);
      for (let fy = base - alto + 14; fy < base - 16; fy += 22) {
        for (let fx = x + 9; fx < x + ancho - 10; fx += 18) {
          if ((fx + fy) % 3) g.fillRect(fx, fy, 7, 9);
        }
      }
    }

    // Palmeras entre los edificios.
    const palmera = (x, alto) => {
      // Tronco en un tono que despegue de los edificios: en el azul más
      // oscuro desaparecía y las hojas quedaban flotando solas.
      g.fillStyle(0x4a4170, 1);
      for (let i = 0; i < alto; i += 11) {
        g.fillRect(x - 6 + Math.sin(i / 26) * 5, base - alto + i, 12, 10);
      }
      g.fillStyle(0x1b6b43, 1);
      for (const [dx, dy] of HOJAS_PALMERA) {
        g.fillTriangle(
          x - 4, base - alto - 2,
          x + dx, base - alto + dy,
          x + dx * 0.78, base - alto + dy + 20,
        );
      }
      g.fillStyle(0x2fa84f, 0.9);
      g.fillEllipse(x, base - alto - 4, 22, 14);
      g.fillStyle(0xe0a85a, 1);
      g.fillCircle(x - 8, base - alto + 10, 5);
      g.fillCircle(x + 6, base - alto + 13, 5);
    };

    palmera(72, 104);
    palmera(266, 122);
    palmera(356, 96);
    palmera(486, 116);
    palmera(676, 104);

    // Rambla y arena.
    g.fillStyle(0x2b2f45, 1);
    g.fillRect(0, base, W, 14);
    g.fillStyle(0x4a4170, 1);
    g.fillRect(0, base + 14, W, H - base - 14);

    // Guirnalda de luces colgada de punta a punta.
    const colores = [0xe62a29, 0xffc72c, 0x5ab4f0, 0x2fa84f];
    g.lineStyle(3, 0x120d4a, 0.9);
    g.beginPath();
    g.moveTo(0, 26);
    for (let x = 0; x <= W; x += 40) {
      g.lineTo(x, 26 + Math.sin((x / W) * Math.PI * 6) * 14);
    }
    g.strokePath();
    for (let x = 20; x < W; x += 40) {
      const y = 26 + Math.sin((x / W) * Math.PI * 6) * 14;
      const c = colores[(x / 20) % colores.length];
      g.fillStyle(c, 0.35);
      g.fillCircle(x, y + 10, 11);
      g.fillStyle(c, 1);
      g.fillCircle(x, y + 10, 5.5);
    }

    g.generateTexture('tex-costa', W, H);
    g.destroy();
  }

  // ------------------------------------------------------------------
  // Hitos departamentales
  // ------------------------------------------------------------------

  /**
   * Un paisaje reconocible por departamento, del punto 6.
   *
   * Son siluetas, no ilustraciones: van en la tercera capa del parallax,
   * de noche y moviéndose, así que lo único que se lee es el contorno.
   * Por eso cada departamento tiene **una forma que no se parece a
   * ninguna otra** — el Palacio Salvo tiene su cúpula escalonada, Los
   * Dedos son cinco dedos saliendo de la arena, el Anglo es una chimenea
   * larguísima. Si hiciera falta mirar dos veces para saber dónde estás,
   * la silueta está mal.
   *
   * Si mañana Grido encarga ilustraciones de verdad, se reemplaza la
   * textura `tex-hito-<departamento>` y no se toca nada más.
   */
  texHitos() {
    // Paleta de día. Los hitos viven entre el skyline lejano (lavado) y
    // la capa de adelante (saturada), así que van en el medio: si fueran
    // tan claros como el fondo desaparecerían, y tan oscuros como antes
    // se leerían como un agujero de noche en una tarde de verano.
    const PIEDRA = 0x7d9fb8;
    const PIEDRA_OSCURA = 0x5f829c;
    /** Las ventanas ya no están prendidas: reflejan el cielo. */
    const LUZ = 0xd4ecf7;
    const AGUA = 0x4aa6cf;
    const VERDE = 0x4e9159;

    const W = 300;
    const H = 230;
    const BASE = 206;

    /** @param {string} nombre @param {(g:any, h:any)=>void} dibujo */
    const hito = (nombre, dibujo) => {
      const g = this.g();

      // Herramientas compartidas. Cada departamento es una combinación
      // de estas pocas formas, que es lo que les da aire de familia.
      const h = {
        cerro: (x, ancho, alto, color = PIEDRA) => {
          g.fillStyle(color, 1);
          g.fillTriangle(x - ancho / 2, BASE, x + ancho / 2, BASE, x, BASE - alto);
        },
        loma: (x, ancho, alto, color = PIEDRA) => {
          g.fillStyle(color, 1);
          g.fillEllipse(x, BASE, ancho, alto * 2);
          g.fillRect(x - ancho / 2, BASE - 2, ancho, 4);
        },
        torre: (x, ancho, alto, color = PIEDRA) => {
          g.fillStyle(color, 1);
          g.fillRect(x - ancho / 2, BASE - alto, ancho, alto);
        },
        ventanas: (x, ancho, alto, paso = 20) => {
          g.fillStyle(LUZ, 0.7);
          for (let fy = BASE - alto + 12; fy < BASE - 12; fy += paso) {
            for (let fx = x - ancho / 2 + 7; fx < x + ancho / 2 - 8; fx += 16) {
              if ((fx + fy) % 3) g.fillRect(fx, fy, 6, 8);
            }
          }
        },
        palmera: (x, alto) => {
          g.fillStyle(0x8a6239, 1);
          for (let i = 0; i < alto; i += 10) {
            g.fillRect(x - 5 + Math.sin(i / 24) * 4, BASE - alto + i, 10, 9);
          }
          g.fillStyle(VERDE, 1);
          for (const [dx, dy] of HOJAS_PALMERA) {
            g.fillTriangle(
              x - 3, BASE - alto - 2,
              x + dx * 0.82, BASE - alto + dy,
              x + dx * 0.64, BASE - alto + dy + 17,
            );
          }
          g.fillStyle(0x58a865, 0.9);
          g.fillEllipse(x, BASE - alto - 4, 20, 12);
        },
        pino: (x, alto) => {
          g.fillStyle(PIEDRA_OSCURA, 1);
          g.fillRect(x - 3, BASE - 22, 6, 22);
          g.fillStyle(VERDE, 1);
          for (let i = 0; i < 3; i++) {
            const y = BASE - 18 - i * (alto / 4);
            const a = (alto / 3) * (1 - i * 0.22);
            g.fillTriangle(x - a / 2, y, x + a / 2, y, x, y - alto / 2.4);
          }
        },
        agua: (altoAgua = 26) => {
          g.fillStyle(AGUA, 1);
          g.fillRect(0, BASE, W, altoAgua);
          g.fillStyle(0x8a6239, 0.8);
          for (let i = 0; i < 9; i++) {
            g.fillRect((i * 71) % (W - 50), BASE + 6 + (i % 3) * 7, 40, 3);
          }
        },
        // Puente de vigas: tablero, pilares y una ménsula en cada pilar.
        // Nada de arcos — un arco hay que recortarlo del fondo y acá el
        // fondo es el cielo, así que lo único que quedaba era un redondel
        // flotando arriba del tablero.
        puente: (x0, x1, alto, tramos) => {
          const paso = (x1 - x0) / tramos;
          g.fillStyle(PIEDRA, 1);
          g.fillRect(x0, BASE - alto, x1 - x0, 13);
          for (let i = 0; i <= tramos; i++) {
            const x = x0 + i * paso;
            g.fillRect(x - 7, BASE - alto, 14, alto);
            g.fillTriangle(x - 24, BASE - alto + 13, x + 24, BASE - alto + 13, x, BASE - alto + 34);
          }
          // Baranda.
          g.fillStyle(PIEDRA_OSCURA, 1);
          for (let x = x0 + 8; x < x1; x += 16) g.fillRect(x, BASE - alto - 11, 4, 11);
          g.fillStyle(PIEDRA, 1);
          g.fillRect(x0, BASE - alto - 14, x1 - x0, 4);
        },
        faro: (x, alto, ancho = 26) => {
          g.fillStyle(PIEDRA, 1);
          g.fillTriangle(x - ancho / 2 - 5, BASE, x + ancho / 2 + 5, BASE, x, BASE - alto);
          g.fillStyle(PIEDRA_OSCURA, 1);
          g.fillRect(x - ancho / 2 + 3, BASE - alto - 16, ancho - 6, 16);
          g.fillStyle(LUZ, 1);
          g.fillCircle(x, BASE - alto - 8, 7);
          g.fillStyle(LUZ, 0.28);
          g.fillCircle(x, BASE - alto - 8, 22);
        },
        g,
        PIEDRA,
        PIEDRA_OSCURA,
        LUZ,
        AGUA,
        VERDE,
        BASE,
        W,
      };

      dibujo(g, h);
      g.generateTexture(`tex-hito-${slugDepartamento(nombre)}`, W, H);
      g.destroy();
    };

    // --- Montevideo: Palacio Salvo y la Torre de las Telecomunicaciones.
    hito('Montevideo', (g, h) => {
      h.torre(70, 54, 86); h.ventanas(70, 54, 86);
      // Antel: el escalonado de un lado es su marca.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(224, BASE - 150, 46, 150);
      g.fillRect(256, BASE - 118, 26, 118);
      h.ventanas(247, 46, 150);
      // Salvo: cuerpo, cúpula escalonada y aguja.
      h.torre(150, 62, 112);
      h.ventanas(150, 62, 112);
      g.fillStyle(PIEDRA, 1);
      g.fillRect(132, BASE - 136, 36, 26);
      g.fillRect(140, BASE - 156, 20, 22);
      g.fillRect(146, BASE - 184, 8, 30);
      g.fillStyle(LUZ, 1);
      g.fillCircle(150, BASE - 188, 5);
    });

    // --- Canelones: El Águila de Atlántida sobre la costa.
    hito('Canelones', (g, h) => {
      h.agua(24);
      h.loma(60, 150, 40);
      h.pino(28, 70); h.pino(104, 60);
      // Peña y cabeza del águila, mirando al mar.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(170, BASE - 54, 92, 54);
      g.fillEllipse(216, BASE - 78, 86, 56);
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillTriangle(254, BASE - 92, 292, BASE - 76, 254, BASE - 62);
      g.fillStyle(LUZ, 0.9);
      g.fillCircle(240, BASE - 92, 5);
    });

    // --- Maldonado: Los Dedos saliendo de la arena.
    hito('Maldonado', (g, h) => {
      h.agua(24);
      // Edificios de Punta, atrás.
      for (const [x, a] of [[232, 120], [262, 92], [288, 136]]) {
        h.torre(x, 22, a); h.ventanas(x, 22, a, 18);
      }
      // Médano del que salen.
      g.fillStyle(0x3b3372, 1);
      g.fillEllipse(104, BASE + 4, 210, 56);
      // Los cinco dedos: gruesos, separados y con el del medio bien más
      // largo. Flacos parecían un gráfico de barras.
      const largos = [64, 92, 116, 90, 60];
      largos.forEach((largo, i) => {
        const x = 46 + i * 29;
        const inclinacion = (i - 2) * 4;
        g.fillStyle(PIEDRA, 1);
        g.fillRoundedRect(x - 13 + inclinacion, BASE - largo, 26, largo + 16, 13);
        // Uña, para que se lean como dedos y no como columnas.
        g.fillStyle(0x3b3372, 1);
        g.fillEllipse(x + inclinacion, BASE - largo + 13, 15, 11);
      });
    });

    // --- Rocha: el faro de Cabo Polonio, palmares y lobos.
    hito('Rocha', (g, h) => {
      h.agua(26);
      h.faro(96, 128, 30);
      h.palmera(190, 92);
      h.palmera(248, 76);
      // Lobos marinos sobre la roca.
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillEllipse(44, BASE - 12, 70, 30);
      g.fillEllipse(30, BASE - 22, 34, 20);
      g.fillEllipse(58, BASE - 20, 30, 18);
    });

    // --- Lavalleja: el Cerro Arequita y el Salto del Penitente.
    hito('Lavalleja', (g, h) => {
      h.cerro(70, 170, 112, PIEDRA_OSCURA);
      h.loma(196, 210, 78);
      // La corona de piedra del Arequita.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(44, BASE - 118, 54, 20);
      // La cascada.
      g.fillStyle(0x6fb6e8, 0.75);
      g.fillRect(206, BASE - 72, 14, 72);
      g.fillStyle(0x6fb6e8, 0.4);
      g.fillEllipse(213, BASE - 4, 56, 16);
    });

    // --- Treinta y Tres: la Quebrada de los Cuervos.
    hito('Treinta y Tres', (g, h) => {
      // Dos paredones y el río al fondo: la quebrada es el hueco.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(0, BASE - 148, 104, 148);
      g.fillRect(196, BASE - 156, 104, 156);
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillTriangle(104, BASE - 148, 104, BASE, 150, BASE);
      g.fillTriangle(196, BASE - 156, 196, BASE, 150, BASE);
      g.fillStyle(0x2a2168, 1);
      g.fillRect(104, BASE - 60, 92, 60);
      g.fillStyle(0x6fb6e8, 0.5);
      g.fillRect(126, BASE - 18, 48, 6);
      // Cuervos.
      g.fillStyle(PIEDRA_OSCURA, 1);
      for (const [x, y] of [[138, 52], [170, 38], [112, 34]]) {
        g.fillTriangle(x - 10, y, x, y - 6, x + 10, y);
      }
    });

    // --- Cerro Largo: el puente internacional de Río Branco.
    hito('Cerro Largo', (g, h) => {
      h.agua(30);
      h.puente(10, 290, 86, 5);
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillRect(140, BASE - 128, 10, 42);
      g.fillRect(150, BASE - 128, 10, 42);
      g.fillStyle(LUZ, 0.9);
      g.fillCircle(145, BASE - 132, 5);
    });

    // --- Rivera: la Plaza Internacional y los cerros.
    hito('Rivera', (g, h) => {
      h.loma(40, 220, 76);
      h.loma(262, 200, 62);
      // Las dos ciudades pegadas, que es de lo que se trata la frontera:
      // a la izquierda Rivera, a la derecha Santana do Livramento.
      for (const [x, a, an] of [[22, 66, 46], [68, 50, 38], [214, 58, 42], [258, 74, 48]]) {
        g.fillStyle(PIEDRA_OSCURA, 1);
        g.fillRect(x, BASE - a, an, a);
        g.fillStyle(LUZ, 0.65);
        for (let fy = BASE - a + 12; fy < BASE - 12; fy += 18) {
          for (let fx = x + 8; fx < x + an - 8; fx += 14) g.fillRect(fx, fy, 5, 7);
        }
      }
      // El obelisco de la Plaza Internacional, con las dos banderas.
      g.fillStyle(PIEDRA, 1);
      g.fillTriangle(138, BASE - 22, 172, BASE - 22, 155, BASE - 150);
      g.fillRect(118, BASE - 22, 74, 22);
      g.fillRect(104, BASE - 8, 102, 8);
      // Mástiles.
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillRect(96, BASE - 118, 4, 96);
      g.fillRect(210, BASE - 118, 4, 96);
      g.fillStyle(LUZ, 0.9);
      g.fillTriangle(100, BASE - 118, 100, BASE - 86, 136, BASE - 102);
      g.fillTriangle(210, BASE - 118, 210, BASE - 86, 174, BASE - 102);
    });

    // --- Artigas: amatistas.
    hito('Artigas', (g, h) => {
      h.loma(230, 180, 54);
      // Geoda abierta: el hueco morado es lo que la hace reconocible.
      g.fillStyle(PIEDRA, 1);
      g.fillEllipse(110, BASE - 46, 170, 118);
      g.fillStyle(0x5a2a9e, 1);
      g.fillEllipse(118, BASE - 46, 112, 84);
      g.fillStyle(0x8b4fd6, 1);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const x = 118 + Math.cos(a) * 36;
        const y = BASE - 46 + Math.sin(a) * 26;
        g.fillTriangle(x - 10, y + 12, x + 10, y + 12, x, y - 16);
      }
      g.fillStyle(0xc49bf5, 1);
      g.fillTriangle(106, BASE - 36, 130, BASE - 36, 118, BASE - 76);
    });

    // --- Salto: la represa de Salto Grande y los cítricos.
    hito('Salto', (g, h) => {
      h.agua(30);
      // Muro con compuertas.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(20, BASE - 92, 260, 92);
      g.fillStyle(PIEDRA_OSCURA, 1);
      for (let i = 0; i < 6; i++) g.fillRect(36 + i * 42, BASE - 72, 26, 72);
      g.fillStyle(0x6fb6e8, 0.65);
      for (let i = 0; i < 6; i++) g.fillRect(40 + i * 42, BASE - 34, 18, 34);
      g.fillStyle(LUZ, 0.9);
      for (let i = 0; i < 6; i++) g.fillCircle(49 + i * 42, BASE - 84, 4);
      // Naranjo.
      g.fillStyle(VERDE, 1);
      g.fillCircle(286, BASE - 36, 30);
      g.fillStyle(0xe8871e, 1);
      g.fillCircle(276, BASE - 42, 5);
      g.fillCircle(294, BASE - 28, 5);
    });

    // --- Paysandú: la basílica y el puente General Artigas.
    hito('Paysandú', (g, h) => {
      h.agua(24);
      h.puente(176, 300, 70, 3);
      // Basílica: dos torres y la cúpula.
      h.torre(70, 60, 92);
      g.fillStyle(PIEDRA, 1);
      g.fillRect(30, BASE - 118, 22, 118);
      g.fillRect(88, BASE - 118, 22, 118);
      g.fillTriangle(24, BASE - 118, 58, BASE - 118, 41, BASE - 146);
      g.fillTriangle(82, BASE - 118, 116, BASE - 118, 99, BASE - 146);
      g.fillEllipse(70, BASE - 92, 56, 48);
      g.fillStyle(LUZ, 1);
      g.fillCircle(70, BASE - 124, 5);
      h.ventanas(70, 50, 80, 24);
    });

    // --- Río Negro: la chimenea del Frigorífico Anglo.
    hito('Río Negro', (g, h) => {
      h.agua(22);
      // Galpones.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(20, BASE - 56, 130, 56);
      g.fillRect(150, BASE - 42, 90, 42);
      h.ventanas(85, 130, 56, 22);
      // La chimenea: altísima y flaca, no hay otra igual en el juego.
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillRect(186, BASE - 188, 22, 188);
      g.fillRect(180, BASE - 196, 34, 12);
      g.fillStyle(0x3a2f7a, 0.6);
      g.fillEllipse(206, BASE - 212, 54, 26);
      g.fillEllipse(238, BASE - 232, 42, 20);
    });

    // --- Soriano: el Castillo Mauá.
    hito('Soriano', (g, h) => {
      h.torre(140, 150, 76);
      h.ventanas(140, 150, 76, 24);
      // Almenas.
      g.fillStyle(PIEDRA, 1);
      for (let i = 0; i < 7; i++) g.fillRect(68 + i * 22, BASE - 90, 13, 16);
      // Torreón.
      g.fillRect(196, BASE - 124, 42, 124);
      for (let i = 0; i < 3; i++) g.fillRect(198 + i * 15, BASE - 138, 10, 16);
      g.fillStyle(LUZ, 0.8);
      g.fillRect(210, BASE - 110, 10, 14);
      // Viñedo.
      g.fillStyle(VERDE, 1);
      for (let i = 0; i < 4; i++) g.fillCircle(26 + i * 16, BASE - 14, 10);
    });

    // --- Colonia: el faro, la muralla y la Plaza de Toros.
    hito('Colonia', (g, h) => {
      h.agua(22);
      h.faro(72, 96, 32);
      // Muralla.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(104, BASE - 44, 84, 44);
      for (let i = 0; i < 5; i++) g.fillRect(106 + i * 18, BASE - 56, 11, 14);
      // Plaza de Toros: anillo con arcos.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(206, BASE - 70, 88, 70);
      g.fillStyle(PIEDRA_OSCURA, 1);
      for (let i = 0; i < 4; i++) g.fillCircle(222 + i * 21, BASE - 26, 8);
      g.fillStyle(PIEDRA, 1);
      g.fillRect(206, BASE - 82, 88, 14);
    });

    // --- San José: el Teatro Macció.
    hito('San José', (g, h) => {
      h.loma(260, 160, 48);
      // Fachada con columnas y frontón: la silueta de un teatro clásico.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(40, BASE - 104, 150, 104);
      g.fillTriangle(30, BASE - 104, 200, BASE - 104, 115, BASE - 144);
      g.fillStyle(PIEDRA_OSCURA, 1);
      for (let i = 0; i < 5; i++) g.fillRect(56 + i * 28, BASE - 86, 14, 86);
      g.fillStyle(LUZ, 0.75);
      for (let i = 0; i < 4; i++) g.fillCircle(70 + i * 28, BASE - 96, 5);
      g.fillStyle(LUZ, 1);
      g.fillCircle(115, BASE - 124, 6);
    });

    // --- Flores: las Grutas del Palacio.
    hito('Flores', (g, h) => {
      h.loma(250, 180, 50);
      // Techo de piedra apoyado en columnas: así se ven las grutas.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(10, BASE - 104, 210, 34);
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillRect(10, BASE - 70, 210, 70);
      g.fillStyle(PIEDRA, 1);
      for (let i = 0; i < 5; i++) {
        const x = 26 + i * 46;
        g.fillRect(x, BASE - 70, 18, 70);
        g.fillEllipse(x + 9, BASE - 70, 30, 18);
      }
      g.fillStyle(0x0d0838, 1);
      g.fillEllipse(115, BASE - 18, 120, 36);
    });

    // --- Florida: la Piedra Alta y la catedral.
    hito('Florida', (g, h) => {
      h.agua(24);
      // Catedral. Va corrida hacia adentro: pegada al borde se veía
      // cortada cuando el hito entra en pantalla.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(200, BASE - 86, 60, 86);
      g.fillRect(218, BASE - 122, 24, 40);
      g.fillTriangle(212, BASE - 122, 248, BASE - 122, 230, BASE - 150);
      h.ventanas(230, 56, 80, 24);
      g.fillStyle(LUZ, 1);
      g.fillCircle(230, BASE - 154, 5);
      // La Piedra Alta: una laja grande al borde del río.
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillRect(24, BASE - 66, 140, 66);
      g.fillStyle(PIEDRA, 1);
      g.fillRect(24, BASE - 74, 140, 14);
      g.fillRect(40, BASE - 90, 92, 18);
      g.fillStyle(0x3b3372, 0.9);
      g.fillRect(24, BASE - 46, 140, 6);
      g.fillRect(24, BASE - 26, 140, 5);
    });

    // --- Durazno: los puentes sobre el Yí y el monumento a Colón.
    hito('Durazno', (g, h) => {
      h.agua(32);
      h.puente(20, 220, 76, 4);
      // Playa de agua dulce.
      g.fillStyle(0x4a4170, 1);
      g.fillRect(0, BASE, W, 10);
      // Monumento.
      g.fillStyle(PIEDRA, 1);
      g.fillRect(252, BASE - 72, 26, 72);
      g.fillRect(244, BASE - 80, 42, 10);
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillCircle(265, BASE - 96, 15);
      g.fillStyle(LUZ, 0.8);
      g.fillCircle(265, BASE - 112, 4);
    });

    // --- Tacuarembó: el Cerro Batoví y el Toro de Paso de los Toros.
    hito('Tacuarembó', (g, h) => {
      h.loma(70, 200, 52);
      // Batoví: cerro de cima plana, muy particular.
      g.fillStyle(PIEDRA, 1);
      g.fillTriangle(30, BASE, 150, BASE, 118, BASE - 118);
      g.fillTriangle(90, BASE - 118, 146, BASE - 118, 118, BASE - 136);
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillRect(92, BASE - 122, 54, 10);
      // El toro de Paso de los Toros. Grande, con lomo, cogote y cuernos
      // bien abiertos: chico y redondo parecía una oveja.
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillEllipse(218, BASE - 56, 130, 68);
      // Lomo y anca.
      g.fillEllipse(182, BASE - 74, 58, 46);
      // Patas.
      for (const x of [172, 196, 238, 262]) g.fillRect(x, BASE - 34, 15, 34);
      // Pezuñas.
      g.fillStyle(PIEDRA, 1);
      for (const x of [172, 196, 238, 262]) g.fillRect(x, BASE - 8, 15, 8);
      // Cogote y cabeza.
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillTriangle(250, BASE - 92, 288, BASE - 62, 250, BASE - 44);
      g.fillEllipse(282, BASE - 86, 52, 44);
      g.fillEllipse(296, BASE - 72, 34, 26);
      // Cuernos.
      g.fillStyle(PIEDRA, 1);
      g.fillTriangle(262, BASE - 104, 274, BASE - 102, 254, BASE - 128);
      g.fillTriangle(298, BASE - 104, 288, BASE - 102, 300, BASE - 132);
      // Cola y ojo.
      g.fillStyle(PIEDRA_OSCURA, 1);
      g.fillRect(156, BASE - 78, 7, 52);
      g.fillStyle(LUZ, 0.95);
      g.fillCircle(290, BASE - 88, 5);
    });
  }

  // ------------------------------------------------------------------
  // Transformaciones
  // ------------------------------------------------------------------

  /**
   * Los ocho vehículos del punto 5, dibujados por código.
   *
   * Seis de ellos **reemplazan** al sprite del personaje mientras están
   * activos, así que cada uno trae su propio repartidor dibujado adentro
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
    this.texCamion();
    this.texTabla();
    this.texPatineta();
    this.texCarrito();
    this.texPelotaPlaya();
    this.texCoheteGrido();
    this.texBolsa();
    this.texHielo();
    this.texConservadora();
  }

  /**
   * El repartidor chiquito, para meterlo adentro de cada vehículo.
   *
   * @param {Phaser.GameObjects.Graphics} g
   * @param {number} x centro de la cabeza
   * @param {number} y centro de la cabeza
   * @param {number} [e] escala
   */
  noelito(g, x, y, e = 1) {
    // Cabeza.
    g.fillStyle(0xf6c9a4, 1);
    g.fillCircle(x, y, 16 * e);
    // Nuca.
    g.fillStyle(0x3a2a20, 1);
    g.fillRoundedRect(x - 16 * e, y - 6 * e, 7 * e, 13 * e, 3 * e);

    // Gorra de visera, igual que la del personaje grande: copa, visera
    // hacia adelante y la sonrisa del logo. A este tamaño la visera es
    // lo único que distingue una gorra de un gorro, así que va marcada.
    g.fillStyle(0x10069f, 1);
    g.beginPath();
    g.arc(x, y - 4 * e, 17 * e, Math.PI, 0);
    g.closePath();
    g.fillPath();
    g.fillRect(x - 17 * e, y - 8 * e, 34 * e, 5 * e);
    g.fillStyle(0x070342, 1);
    g.fillEllipse(x + 13 * e, y - 4 * e, 32 * e, 8 * e);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x + 3 * e, y - 13 * e, 1.6 * e);

    // Ojos sobre el lado derecho: mira hacia donde va.
    g.fillStyle(0x3a2a20, 1);
    g.fillCircle(x + 4 * e, y + 4 * e, 2.4 * e);
    g.fillCircle(x + 12 * e, y + 4 * e, 2.4 * e);
  }

  /** Trineo supersónico: patines dorados, caja roja y regalos atrás. */
  /**
   * El camión de reparto de Grido.
   *
   * Ocupa el lugar del trineo: es el vehículo que entrega solo y que más
   * rápido va, así que es el que más se parece a lo que hace la marca de
   * verdad. Mira a la derecha, como todo lo que avanza en el juego.
   */
  texCamion() {
    const W = 300;
    const H = 150;
    const g = this.g();

    // Caja refrigerada.
    g.fillStyle(HEX.blanco, 1);
    g.fillRoundedRect(10, 28, 190, 78, 10);
    g.fillStyle(0xdfe7ef, 1);
    g.fillRect(10, 92, 190, 14);
    // Franja y sonrisa de la marca en el costado.
    g.fillStyle(HEX.azul, 1);
    g.fillRect(10, 62, 190, 10);
    this.sonrisaGrido(g, 96, 52, 26, 8, HEX.azul);

    // Cabina.
    g.fillStyle(HEX.azul, 1);
    g.fillRoundedRect(196, 44, 86, 62, 10);
    g.fillStyle(0x3328e0, 1);
    g.fillRoundedRect(196, 44, 30, 62, 10);
    // Parabrisas.
    g.fillStyle(0xbfe4f7, 1);
    g.fillRoundedRect(236, 52, 40, 26, 6);
    // Paragolpes.
    g.fillStyle(0x0a0470, 1);
    g.fillRect(196, 100, 90, 10);

    // Ruedas.
    for (const x of [62, 150, 248]) {
      g.fillStyle(0x23282e, 1);
      g.fillCircle(x, 112, 22);
      g.fillStyle(0xaab3bd, 1);
      g.fillCircle(x, 112, 9);
    }

    // Líneas de velocidad atrás.
    g.lineStyle(5, HEX.blanco, 0.5);
    g.lineBetween(0, 48, 24, 48);
    g.lineBetween(0, 74, 16, 74);

    g.generateTexture('tex-veh-camion', W, H);
    g.destroy();
  }

  /** Rudolph: reno con la nariz encendida y Papá Noel montado. */
  /**
   * La tabla de surf, con su ola.
   *
   * Ocupa el lugar de Rudolph, que era el del control invertido. La
   * excusa ahora es la ola: lo lleva ella, y por eso el dedo hace lo
   * contrario de lo que uno espera.
   */
  texTabla() {
    const W = 300;
    const H = 170;
    const g = this.g();

    // La ola, atrás.
    g.fillStyle(0x2f9fd6, 1);
    g.beginPath();
    g.moveTo(0, 150);
    g.lineTo(0, 70);
    g.lineTo(70, 42);
    g.lineTo(130, 96);
    g.lineTo(130, 150);
    g.closePath();
    g.fillPath();
    g.fillStyle(0x6fc6ea, 1);
    g.fillEllipse(58, 70, 90, 44);
    // Espuma.
    g.fillStyle(HEX.blanco, 0.9);
    for (const [x, y, r] of [[46, 50, 14], [70, 44, 11], [92, 56, 9], [24, 62, 10]]) {
      g.fillCircle(x, y, r);
    }

    // La tabla.
    g.fillStyle(HEX.blanco, 1);
    g.fillEllipse(188, 116, 220, 38);
    g.fillStyle(HEX.azul, 1);
    g.fillEllipse(188, 110, 220, 16);
    g.fillStyle(HEX.dorado, 1);
    g.fillEllipse(262, 112, 56, 14);
    // Quilla.
    g.fillStyle(0x0a0470, 1);
    g.fillTriangle(132, 126, 154, 126, 134, 148);

    // El cuerpo, agachado y con los brazos abiertos. Sin esto quedaba la
    // cabeza flotando sobre la tabla.
    g.lineStyle(17, 0xf6c9a4, 1);
    g.lineBetween(190, 94, 168, 110); // pierna de atrás
    g.lineBetween(202, 94, 226, 110); // pierna de adelante
    g.lineStyle(14, 0xf6c9a4, 1);
    g.lineBetween(180, 78, 146, 64);  // brazo de atrás
    g.lineBetween(210, 78, 246, 70);  // brazo de adelante
    g.fillStyle(HEX.blanco, 1);
    g.fillEllipse(166, 112, 28, 13);
    g.fillEllipse(228, 112, 28, 13);
    g.fillStyle(HEX.azul, 1);
    g.fillRoundedRect(176, 72, 40, 30, 10);
    g.fillStyle(0x3328e0, 1);
    g.fillRoundedRect(176, 72, 14, 30, 8);

    this.noelito(g, 196, 56, 0.9);

    g.generateTexture('tex-veh-tabla', W, H);
    g.destroy();
  }

  /** Duende saltarín: botas de duende con resorte. No vuela, salta. */
  /**
   * La patineta.
   *
   * Ocupa el lugar del duende: no vuela, corre por el piso y salta, que
   * es lo que cambia el juego de "esquivar en el aire" a "saltar lo que
   * viene". Es el mismo dedo haciendo otra cosa.
   */
  texPatineta() {
    const W = 150;
    const H = 220;
    const g = this.g();

    // El repartidor, parado sobre la tabla.
    const piso = 182;
    // Piernas.
    g.lineStyle(20, 0xf6c9a4, 1);
    g.lineBetween(64, 128, 52, piso - 10);
    g.lineBetween(84, 128, 96, piso - 10);
    // Championes.
    g.fillStyle(HEX.blanco, 1);
    g.fillEllipse(50, piso - 6, 34, 16);
    g.fillEllipse(98, piso - 6, 34, 16);
    // Short y remera.
    g.fillStyle(HEX.azul, 1);
    g.fillRoundedRect(50, 108, 50, 32, 10);
    g.fillRoundedRect(46, 62, 58, 54, 14);
    g.fillStyle(0x3328e0, 1);
    g.fillRoundedRect(46, 62, 18, 54, 12);
    // Brazos abiertos, haciendo equilibrio.
    g.lineStyle(16, 0xf6c9a4, 1);
    g.lineBetween(52, 74, 16, 54);
    g.lineBetween(98, 74, 134, 58);

    this.noelito(g, 74, 38, 0.95);

    // La tabla y las ruedas.
    g.fillStyle(0x23282e, 1);
    g.fillCircle(44, piso + 22, 11);
    g.fillCircle(106, piso + 22, 11);
    g.fillStyle(HEX.dorado, 1);
    g.fillCircle(44, piso + 22, 5);
    g.fillCircle(106, piso + 22, 5);
    g.fillStyle(HEX.rojo, 1);
    g.fillRoundedRect(22, piso + 2, 106, 14, 7);
    g.fillStyle(HEX.blanco, 0.35);
    g.fillRect(22, piso + 2, 106, 4);

    g.generateTexture('tex-veh-patineta', W, H);
    g.destroy();
  }

  /** Megacascanueces: el robot de juguete. Corre, salta y golpea el piso. */
  /**
   * El carrito heladero.
   *
   * Ocupa el lugar del Megacascanueces: corre por el piso y, al caer,
   * tira una onda que limpia lo que tiene cerca. Pesa, y por eso el
   * golpe contra el suelo significa algo.
   */
  texCarrito() {
    const W = 160;
    const H = 220;
    const g = this.g();

    const piso = 196;

    // Sombrilla.
    g.fillStyle(HEX.rojo, 1);
    g.fillTriangle(16, 52, 144, 52, 80, 10);
    g.fillStyle(HEX.blanco, 1);
    g.fillTriangle(52, 52, 108, 52, 80, 10);
    g.fillStyle(0x8a6239, 1);
    g.fillRect(77, 52, 6, 36);

    // La caja del carrito.
    g.fillStyle(HEX.blanco, 1);
    g.fillRoundedRect(20, 86, 120, 78, 10);
    g.fillStyle(HEX.azul, 1);
    g.fillRect(20, 120, 120, 14);
    g.fillRoundedRect(20, 86, 120, 16, 8);
    this.sonrisaGrido(g, 80, 150, 22, 7, HEX.azul);

    // Tapas del freezer.
    g.fillStyle(0xdfe7ef, 1);
    g.fillRoundedRect(28, 90, 46, 10, 5);
    g.fillRoundedRect(86, 90, 46, 10, 5);

    // Ruedas grandes, de las de carrito de playa.
    for (const x of [44, 118]) {
      g.fillStyle(0x23282e, 1);
      g.fillCircle(x, piso - 8, 24);
      g.fillStyle(0xaab3bd, 1);
      g.fillCircle(x, piso - 8, 10);
    }

    g.generateTexture('tex-veh-carrito', W, H);
    g.destroy();
  }

  /** Bola de nieve: rueda, crece y atraviesa todo. */
  /**
   * La pelota de playa, que rueda y se agranda.
   *
   * Ocupa el lugar de la bola de nieve: hace exactamente lo mismo, rodar
   * por el piso creciendo con cada coleccionable, pero en verano una
   * bola de nieve no se podía explicar.
   */
  texPelotaPlaya() {
    const W = 210;
    const H = 210;
    const g = this.g();

    const cx = 105;
    const cy = 112;
    const r = 86;

    g.fillStyle(HEX.blanco, 1);
    g.fillCircle(cx, cy, r);

    // Gajos de colores, como una pelota de playa de verdad.
    const colores = [HEX.rojo, HEX.dorado, HEX.azul, 0x4fb6e8, HEX.rojo, HEX.dorado];
    for (let i = 0; i < 6; i += 2) {
      g.fillStyle(colores[i], 1);
      g.beginPath();
      g.moveTo(cx, cy - r);
      g.arc(cx, cy, r, Phaser.Math.DegToRad(-90 + i * 60), Phaser.Math.DegToRad(-90 + (i + 1) * 60));
      g.lineTo(cx, cy);
      g.closePath();
      g.fillPath();
    }

    // Sombra de abajo, que le da volumen sin una capa aparte.
    g.fillStyle(0x000000, 0.12);
    g.beginPath();
    g.arc(cx, cy, r, Phaser.Math.DegToRad(20), Phaser.Math.DegToRad(160));
    g.closePath();
    g.fillPath();
    // Brillo.
    g.fillStyle(HEX.blanco, 0.6);
    g.fillEllipse(cx - 32, cy - 40, 34, 22);

    this.noelito(g, 104, 34, 1);

    g.generateTexture('tex-veh-pelota', W, H);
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
  /**
   * La conservadora que da una transformación.
   *
   * Ocupa el lugar de la caja de regalo. Tiene que gritar "agarrame" y
   * no parecerse al coco que cae, que es el otro objeto que baja del
   * cielo: ésta es blanca y azul, con halo y destellos, y el coco es
   * marrón y opaco.
   */
  texConservadora() {
    const W = 120;
    const H = 120;
    const g = this.g();

    // Halo, para que se despegue del cielo.
    g.fillStyle(HEX.dorado, 0.22);
    g.fillCircle(60, 60, 54);
    g.fillStyle(HEX.dorado, 0.3);
    g.fillCircle(60, 60, 42);

    // Cuerpo.
    g.fillStyle(HEX.blanco, 1);
    g.fillRoundedRect(22, 44, 76, 50, 8);
    g.fillStyle(HEX.azul, 1);
    g.fillRoundedRect(20, 32, 80, 18, 7);
    g.fillRect(22, 70, 76, 9);
    // Manija.
    g.lineStyle(5, 0x0a0470, 1);
    g.beginPath();
    g.arc(60, 32, 16, Math.PI, 0);
    g.strokePath();

    this.sonrisaGrido(g, 60, 88, 18, 6, HEX.azul);

    // Destellos.
    g.fillStyle(HEX.blanco, 1);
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
