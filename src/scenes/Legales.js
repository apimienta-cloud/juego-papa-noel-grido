import Phaser from 'phaser';
import { COLOR, estilo } from '../config/brand.js';
import { T } from '../config/texts.js';
import { LEGALES } from '../config/legales.js';
import Boton from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';

/**
 * Bases y condiciones + política de privacidad.
 *
 * El texto va en un div con scroll nativo y no dibujado en canvas, por tres
 * motivos: se puede seleccionar y copiar, los lectores de pantalla lo leen, y
 * el scroll con inercia del sistema operativo es mucho mejor que cualquier
 * cosa que implementemos a mano para un texto largo.
 *
 * El contenido vive en `src/config/legales.js`, que es el archivo que tiene
 * que revisar legal.
 */
export default class Legales extends Phaser.Scene {
  constructor() {
    super('Legales');
  }

  /** @param {{volverA?:string, ir?:'privacidad'}} datos */
  init(datos) {
    this.volverA = datos?.volverA ?? 'Menu';
    this.ir = datos?.ir ?? '';
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    fondoNocturno(this, { estrellas: 25, piso: false, guirnalda: false });

    this.add
      .text(w / 2, h * 0.07, T.menuLegales, estilo(30))
      .setOrigin(0.5)
      .setDepth(10);

    this.panel = this.add
      .dom(w / 2, h * 0.5)
      .createFromHTML(this.html(Math.round(w - 60), Math.round(h * 0.72)))
      .setDepth(20);

    // Si vinimos del cartel de medición, arrancamos en privacidad: la
    // persona hizo clic para leer eso, no las bases enteras.
    if (this.ir === 'privacidad') {
      const caja = this.panel.node.querySelector('.grido-legales');
      const titulo = caja?.querySelector('#privacidad');
      if (caja && titulo) caja.scrollTop = titulo.offsetTop - 16;
    }

    new Boton(this, w / 2, h * 0.935, T.opcVolver, () => this.volver(), {
      ancho: 220,
      alto: 68,
      tamano: 26,
      fondo: COLOR.blanco,
    }).setDepth(22);
  }

  html(ancho, alto) {
    return `
<style>
  .grido-legales {
    width: ${ancho}px;
    height: ${alto}px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    /* El canvas del juego bloquea el scroll de la página entera
       (touch-action: none en el body), así que acá hay que devolvérselo
       a este panel o no se puede leer nada en un celular. */
    touch-action: pan-y;
    overscroll-behavior: contain;
    box-sizing: border-box;
    padding: 24px 26px;
    border-radius: 14px;
    background: rgba(0,0,0,.55);
    border: 1px solid rgba(255,255,255,.18);
    font-family: "Gotham Rounded", system-ui, sans-serif;
    font-weight: 400;
    font-size: 19px;
    line-height: 1.5;
    color: ${COLOR.blanco};
  }
  .grido-legales h2 {
    font-weight: 700;
    font-size: 25px;
    color: ${COLOR.dorado};
    margin: 28px 0 12px;
  }
  .grido-legales h2:first-child { margin-top: 0; }
  .grido-legales p, .grido-legales ul { margin: 0 0 14px; }
  .grido-legales ul { padding-left: 22px; }
  .grido-legales li { margin-bottom: 7px; }
  .grido-legales strong { font-weight: 700; }
  /* Los [COMPLETAR] se resaltan a propósito: mientras estén, esto no se
     puede publicar, y tiene que saltar a la vista de quien lo revise. */
  .grido-legales mark {
    background: ${COLOR.dorado};
    color: ${COLOR.noche};
    font-weight: 700;
    padding: 0 4px;
    border-radius: 3px;
  }
  .grido-legales .pie { opacity: .6; font-size: 15px; margin-top: 24px; }
</style>
<div class="grido-legales">
  ${resaltar(LEGALES.bases)}
  ${resaltar(LEGALES.privacidad).replace('<h2', '<h2 id="privacidad"')}
  <p class="pie">Última actualización: ${LEGALES.actualizado}</p>
</div>`;
  }

  volver() {
    this.panel?.destroy();
    this.scene.start(this.volverA);
  }
}

/** Envuelve cada `[COMPLETAR…]` en un `<mark>` para que no pase inadvertido. */
function resaltar(html) {
  return html.replace(/\[COMPLETAR[^\]]*\]/g, (m) => `<mark>${m}</mark>`);
}
