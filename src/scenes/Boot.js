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
    this.texSucursal();
    this.texAntena();
    this.texChimenea();
    this.texGlobo();
    this.texGaviota();
    this.texNube();
    this.texConitoDorado();
    this.texCajaConos();
    this.texPowerUps();
    this.texAviso();
    this.texCohete();
    this.texBrillo();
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

  // ------------------------------------------------------------------
  // Sucursal
  // ------------------------------------------------------------------

  /**
   * Local Grido visto de frente.
   *
   * El origen del sprite es (0.5, 1): se apoya en el suelo. La puerta queda
   * centrada en x, que es justo la "zona perfecta" de entrega — así el
   * jugador apunta a lo que ve.
   */
  texSucursal() {
    const W = 210;
    const H = 170;
    const g = this.g();

    // Cuerpo
    g.fillStyle(0xf6f3ea, 1);
    g.fillRoundedRect(6, 40, W - 12, H - 40, { tl: 8, tr: 8, bl: 0, br: 0 });

    // Toldo azul Grido con franja roja
    g.fillStyle(HEX.azul, 1);
    g.fillRoundedRect(0, 18, W, 34, 10);
    g.fillStyle(HEX.rojoSonrisa, 1);
    g.fillRect(0, 44, W, 8);

    // Cartel del toldo
    g.fillStyle(0xffffff, 0.92);
    g.fillRoundedRect(W / 2 - 46, 0, 92, 24, 8);

    // Vidriera
    g.fillStyle(0x9fd8f7, 1);
    g.fillRoundedRect(18, 64, 52, 58, 6);
    g.fillRoundedRect(W - 70, 64, 52, 58, 6);
    g.fillStyle(0xffffff, 0.45);
    g.fillRect(22, 68, 18, 50);
    g.fillRect(W - 66, 68, 18, 50);

    // Puerta = zona perfecta. Va en azul fuerte para que se lea de lejos.
    const puertaW = 64;
    g.fillStyle(HEX.azul, 1);
    g.fillRoundedRect(W / 2 - puertaW / 2, 70, puertaW, H - 70, { tl: 26, tr: 26, bl: 0, br: 0 });
    g.fillStyle(HEX.dorado, 1);
    g.fillCircle(W / 2 + 20, 124, 4);

    // Felpudo: refuerza visualmente dónde hay que embocar.
    g.fillStyle(HEX.rojoSonrisa, 1);
    g.fillRoundedRect(W / 2 - 40, H - 10, 80, 10, 4);

    g.generateTexture('tex-sucursal', W, H);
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
  // Power-ups
  // ------------------------------------------------------------------

  /**
   * Los cuatro power-ups, como chapitas circulares.
   *
   * Cada uno tiene color propio y un ícono blanco encima: a la velocidad
   * del juego el color es lo que se lee primero, el ícono confirma.
   */
  texPowerUps() {
    const S = 88;
    const r = S / 2;

    /** @param {string} clave @param {number} color @param {(g:any)=>void} icono */
    const chapita = (clave, color, icono) => {
      const g = this.g();
      // Halo
      g.fillStyle(color, 0.28);
      g.fillCircle(r, r, r);
      // Disco
      g.fillStyle(color, 1);
      g.fillCircle(r, r, r - 8);
      // Brillo superior, para que no se vea plano
      g.fillStyle(0xffffff, 0.22);
      g.fillEllipse(r, r - 12, S - 34, 22);
      // Aro
      g.lineStyle(3, 0xffffff, 0.85);
      g.strokeCircle(r, r, r - 8);
      icono(g);
      g.generateTexture(clave, S, S);
      g.destroy();
    };

    // Cucurucho doble: dos conitos juntos.
    chapita('tex-pu-doble', HEX.dorado, (g) => {
      g.fillStyle(0xffffff, 1);
      for (const cx of [r - 11, r + 11]) {
        g.fillTriangle(cx - 8, r - 2, cx + 8, r - 2, cx, r + 18);
        g.fillCircle(cx, r - 6, 9);
      }
    });

    // Turbo: rayo.
    chapita('tex-pu-turbo', HEX.celeste, (g) => {
      g.fillStyle(0xffffff, 1);
      g.fillPoints(
        [
          { x: r + 8, y: r - 22 },
          { x: r - 12, y: r + 4 },
          { x: r - 1, y: r + 4 },
          { x: r - 8, y: r + 22 },
          { x: r + 13, y: r - 5 },
          { x: r + 2, y: r - 5 },
        ],
        true,
      );
    });

    // Imán: herradura.
    chapita('tex-pu-iman', HEX.rojo, (g) => {
      g.lineStyle(9, 0xffffff, 1);
      g.beginPath();
      g.arc(r, r + 2, 15, Math.PI, 0, false);
      g.strokePath();
      g.fillStyle(0xffffff, 1);
      g.fillRect(r - 20, r + 2, 9, 16);
      g.fillRect(r + 11, r + 2, 9, 16);
      g.fillStyle(0x222222, 1);
      g.fillRect(r - 20, r + 13, 9, 6);
      g.fillRect(r + 11, r + 13, 9, 6);
    });

    // Escudo de frío: copo de nieve.
    chapita('tex-pu-escudo', HEX.azulClaro, (g) => {
      g.lineStyle(5, 0xffffff, 1);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        g.beginPath();
        g.moveTo(r, r);
        g.lineTo(r + Math.cos(a) * 20, r + Math.sin(a) * 20);
        g.strokePath();
        // ramitas
        g.beginPath();
        g.moveTo(r + Math.cos(a) * 12, r + Math.sin(a) * 12);
        g.lineTo(r + Math.cos(a + 0.5) * 18, r + Math.sin(a + 0.5) * 18);
        g.strokePath();
      }
    });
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
