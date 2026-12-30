import Phaser from 'phaser';
import { IMAGENES, COLOR, HEX, estilo } from '../config/brand.js';
import { BASE } from '../config/config.js';
import { T } from '../config/texts.js';

/**
 * Preload: baja los assets de marca y muestra la barra de progreso.
 *
 * Antes de arrancar también espera a que las fuentes estén listas. Si no,
 * el menú aparece un instante con la tipografía del sistema y después salta
 * a Gotham, que en el canvas de Phaser queda feísimo porque el texto ya se
 * rasterizó con la métrica equivocada.
 */
export default class Preload extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    this.dibujarBarra();

    this.load.setPath(`${BASE}assets/`);
    for (const [clave, archivo] of Object.entries(IMAGENES)) {
      // Boot ya dibujó por código casi todo lo que el diseñador después
      // entregó dibujado de verdad, y Phaser no deja pisar una textura
      // que ya existe: `addImage` avisa por consola y no hace nada. Así
      // que el dibujo se borra acá, antes de que exista un solo objeto
      // que lo use, y la imagen entra en su lugar con la clave de
      // siempre. Ninguna escena se entera de nada.
      //
      // Hubo una versión que bajaba la imagen con un nombre temporal y
      // recién al final cambiaba una por otra, para dejar el dibujo de
      // Boot como respaldo si la imagen no bajaba. Se fue porque dejaba
      // dos texturas apuntando a la misma imagen y, al borrar la
      // temporal, Phaser se llevaba puesta la textura de GPU de la otra:
      // el juego arrancaba a veces con los dibujos viejos y a veces con
      // cuadrados verdes. El respaldo no valía ese precio, y además
      // ninguna otra imagen del juego lo tenía.
      if (this.textures.exists(clave)) this.textures.remove(clave);
      this.load.image(clave, archivo);
    }

    // sucursales.json no se carga por red: va importado en el bundle
    // (src/data/sucursales.json). Es chico, y así no hay un fetch más que
    // pueda fallar en un webview con mala señal.

    // Si un asset falla (red mala, webview raro), seguimos igual: el juego
    // tiene que arrancar aunque falte una decoración.
    this.load.on('loaderror', (archivo) => {
      console.warn('[Grido] No se pudo cargar:', archivo.key, archivo.src);
    });
  }

  dibujarBarra() {
    const { width: w, height: h } = this.scale;

    this.add.rectangle(0, 0, w, h, HEX.nocheProfunda).setOrigin(0);

    this.add
      .text(w / 2, h / 2 - 70, 'grido', estilo(54, COLOR.blanco))
      .setOrigin(0.5);

    const anchoBarra = Math.min(300, w * 0.6);
    const x = (w - anchoBarra) / 2;
    const y = h / 2;

    this.add
      .rectangle(x, y, anchoBarra, 12, 0xffffff, 0.18)
      .setOrigin(0, 0.5);

    const relleno = this.add
      .rectangle(x, y, 1, 12, HEX.dorado)
      .setOrigin(0, 0.5);

    const texto = this.add
      .text(w / 2, y + 36, T.cargando, estilo(16, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.8);

    this.load.on('progress', (p) => {
      relleno.width = Math.max(1, anchoBarra * p);
    });

    this.load.once('complete', () => {
      texto.setAlpha(0.5);
    });
  }

  async create() {
    await this.esperarFuentes();
    this.scene.start('Menu');
  }

  /**
   * Espera a que Gotham Rounded esté disponible, con un techo de 2,5 s para
   * no dejar al jugador mirando la barra si la fuente no baja.
   */
  async esperarFuentes() {
    if (!document.fonts || !document.fonts.load) return;
    const limite = new Promise((r) => setTimeout(r, 2500));
    const carga = Promise.all([
      document.fonts.load('700 48px "Gotham Rounded"'),
      document.fonts.load('400 24px "Gotham Rounded"'),
    ]).catch(() => {});
    await Promise.race([carga, limite]);
  }
}
