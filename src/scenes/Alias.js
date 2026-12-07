import Phaser from 'phaser';
import { COLOR, estilo } from '../config/brand.js';
import { RANKING } from '../config/config.js';
import { T, DEPARTAMENTOS } from '../config/texts.js';
import {
  getAlias,
  setAlias,
  getDepartamentoPropio,
  setDepartamentoPropio,
} from '../services/storage.js';
import { revisarAlias } from '../services/alias.js';
import { audio } from '../services/audio.js';
import Boton, { botonTexto } from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';

/**
 * Elegir el apodo del ranking.
 *
 * Es una pantalla aparte y no un campo dentro del ranking porque el teclado
 * del celular tapa media pantalla: con el ranking de fondo, el jugador
 * escribiría a ciegas sin ver ni el campo ni el error.
 *
 * El apodo se valida acá para dar aviso inmediato, pero el que decide es el
 * servidor: una partida con un apodo que no pase su filtro simplemente no
 * entra al ranking.
 */
export default class Alias extends Phaser.Scene {
  constructor() {
    super('Alias');
  }

  /** @param {{volverA?:string}} datos */
  init(datos) {
    this.volverA = datos?.volverA ?? 'Ranking';
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    fondoNocturno(this, { estrellas: 30, piso: false });

    this.add
      .text(w / 2, h * 0.24, T.rankingElegiAlias, estilo(34))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(w / 2, h * 0.29, T.rankingAliasAyuda, estilo(16, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.75)
      .setDepth(10);

    this.campo = this.add
      .dom(w / 2, h * 0.37)
      .createFromHTML(this.html())
      .setDepth(20);

    const input = /** @type {HTMLInputElement} */ (this.campo.getChildByID('alias'));
    input.value = getAlias();

    const select = /** @type {HTMLSelectElement} */ (this.campo.getChildByID('depto'));
    select.value = getDepartamentoPropio();

    this.error = this.add
      .text(w / 2, h * 0.5, '', estilo(18, COLOR.rojo, {
        align: 'center',
        wordWrap: { width: w - 100 },
      }))
      .setOrigin(0.5)
      .setDepth(10);

    new Boton(this, w / 2, h * 0.58, T.rankingGuardar, () => this.guardar(), {
      ancho: 280,
      alto: 76,
      tamano: 28,
    }).setDepth(12);

    botonTexto(this, w / 2, h * 0.66, T.opcVolver, () => this.volver(), 19).setDepth(12);

    // Enter en el teclado del celular también guarda.
    this.campo.addListener('keydown');
    this.campo.on('keydown', (e) => {
      if (e.key === 'Enter') this.guardar();
    });
  }

  html() {
    const opciones = DEPARTAMENTOS.map((d) => `<option value="${d}">${d}</option>`).join('');

    return `
<style>
  .grido-alias {
    width: 520px;
    font-family: "Gotham Rounded", system-ui, sans-serif;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .grido-alias input, .grido-alias select {
    width: 100%;
    box-sizing: border-box;
    height: 72px;
    font-size: 28px;
    font-family: inherit;
    font-weight: 700;
    text-align: center;
    padding: 0 16px;
    border-radius: 12px;
    border: 2px solid rgba(255,255,255,.3);
    background: rgba(0,0,0,.45);
    color: ${COLOR.blanco};
    outline: none;
  }
  .grido-alias input:focus, .grido-alias select:focus { border-color: ${COLOR.dorado}; }
</style>
<div class="grido-alias">
  <input id="alias" type="text" maxlength="${RANKING.aliasMaximo}"
         autocomplete="off" autocapitalize="words" spellcheck="false"
         enterkeyhint="done" placeholder="Tu apodo">
  <select id="depto">
    <option value="">${T.formDepartamentoVacio}</option>
    ${opciones}
  </select>
</div>`;
  }

  guardar() {
    const input = /** @type {HTMLInputElement} */ (this.campo.getChildByID('alias'));
    const r = revisarAlias(input?.value ?? '');

    if (!r.ok) {
      const mensajes = {
        corto: T.rankingAliasCorto,
        caracteres: T.rankingAliasCaracteres,
        feo: T.rankingAliasFeo,
      };
      this.error.setText(mensajes[r.error] ?? T.errorGenerico);
      audio.sfx('errada');
      return;
    }

    const select = /** @type {HTMLSelectElement} */ (this.campo.getChildByID('depto'));
    if (!select?.value) {
      this.error.setText(T.formErrDepartamento);
      audio.sfx('errada');
      return;
    }

    setAlias(r.alias);
    setDepartamentoPropio(select.value);
    audio.sfx('logro');
    this.volver();
  }

  volver() {
    this.campo?.destroy();
    this.scene.start(this.volverA);
  }
}
