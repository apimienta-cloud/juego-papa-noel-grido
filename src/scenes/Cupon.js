import Phaser from 'phaser';
import { COLOR, estilo } from '../config/brand.js';
import { CUPON, BASE } from '../config/config.js';
import { T, DEPARTAMENTOS } from '../config/texts.js';
import {
  getCupon,
  setCupon,
  getDepartamentoPropio,
  setDepartamentoPropio,
} from '../services/storage.js';
import { pedirCupon } from '../services/api.js';
import { dibujarCupon, guardarOCompartir, copiar } from '../services/imagen.js';
import { audio } from '../services/audio.js';
import { evento, EVENTOS } from '../services/analitica.js';
import { texturaQR } from '../objects/qr.js';
import Boton, { botonTexto } from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';

/**
 * Formulario de datos y pantalla de cupón.
 *
 * Dos estados en una sola escena, porque son un solo momento para el
 * jugador: completo mis datos y me sale el código.
 *
 * El formulario usa inputs HTML de verdad (DOM elements de Phaser) y no
 * campos dibujados. En un celular eso significa teclado correcto por tipo de
 * campo, autocompletado del navegador, pegado, lectores de pantalla y
 * selector nativo de departamento. Dibujar inputs en canvas es más prolijo
 * visualmente y mucho peor para completar, y acá lo que importa es que la
 * gente termine el formulario.
 *
 * **El código del cupón nunca se genera acá.** Lo emite el backend y este
 * archivo sólo lo muestra. Es lo único de todo el juego que no se puede
 * mover al cliente: es lo que después se canjea por plata.
 */
export default class Cupon extends Phaser.Scene {
  constructor() {
    super('Cupon');
  }

  /** @param {{vale?:string, puntaje?:number, volverA?:string}} datos */
  init(datos) {
    this.vale = datos?.vale ?? '';
    this.puntaje = datos?.puntaje ?? 0;
    this.volverA = datos?.volverA ?? 'Menu';
  }

  create() {
    this.w = this.scale.width;
    this.h = this.scale.height;

    fondoNocturno(this, { estrellas: 35, piso: false, guirnalda: true });

    const guardado = getCupon();
    if (guardado) this.mostrarCupon(guardado, false);
    else this.mostrarFormulario();
  }

  // =======================================================================
  // Formulario
  // =======================================================================

  mostrarFormulario() {
    const { w, h } = this;

    this.add
      .text(w / 2, h * 0.11, T.formTitulo, estilo(34))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(w / 2, h * 0.155, T.formBajada, estilo(16, COLOR.blanco, {
        align: 'center',
        fontStyle: '400',
        wordWrap: { width: w - 100 },
      }))
      .setOrigin(0.5)
      .setAlpha(0.8)
      .setDepth(10);

    this.formulario = this.add
      .dom(w / 2, h * 0.53)
      .createFromHTML(this.html())
      .setDepth(20);

    // Si ya pidió un cupón antes, le dejamos puesto el departamento que
    // dijo esa vez. Antes esto lo llenaba la pantalla del apodo, que se
    // fue con el ranking; ahora este formulario es el único lugar donde
    // el jugador dice de dónde es. No usamos el primer departamento que
    // recorrió en la partida: el recorrido siempre arranca en Montevideo
    // y le pondríamos Montevideo a todo el país.
    const sugerido = getDepartamentoPropio();
    const select = this.campo('departamento');
    if (sugerido && select) select.value = sugerido;

    this.error = this.add
      .text(w / 2, h * 0.845, '', estilo(17, COLOR.rojo, {
        align: 'center',
        wordWrap: { width: w - 90 },
      }))
      .setOrigin(0.5)
      .setDepth(10);

    this.formulario.addListener('click');
    this.formulario.on('click', (evento) => {
      if (evento.target?.id === 'enviar') this.enviar();
      if (evento.target?.id === 'legales') {
        evento.preventDefault();
        this.scene.start('Legales', { volverA: 'Cupon' });
      }
    });

    botonTexto(this, w / 2, h * 0.925, T.cuponVolver, () => this.salir(), 19).setDepth(10);
  }

  /** @param {string} id */
  campo(id) {
    return /** @type {HTMLInputElement|HTMLSelectElement|null} */ (
      this.formulario?.getChildByID(id) ?? null
    );
  }

  /**
   * El HTML del formulario.
   *
   * Va inline y no en un archivo aparte porque necesita los colores de
   * `brand.js`: si la paleta cambia, este formulario cambia con ella sin que
   * nadie se acuerde de tocar un CSS suelto.
   */
  html() {
    const opciones = DEPARTAMENTOS.map((d) => `<option value="${d}">${d}</option>`).join('');

    return `
<style>
  .grido-form {
    width: 600px;
    font-family: ${'"Gotham Rounded", system-ui, sans-serif'};
    color: ${COLOR.blanco};
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .grido-form label { font-size: 17px; font-weight: 400; opacity: .85; display: block; margin-bottom: 6px; }
  .grido-form input[type=text], .grido-form select {
    width: 100%;
    box-sizing: border-box;
    /* 58px de alto y 24px de texto: por debajo de 16px reales iOS hace zoom
       al enfocar el campo y descoloca todo el canvas. */
    height: 58px;
    font-size: 24px;
    font-family: inherit;
    font-weight: 700;
    padding: 0 16px;
    border-radius: 10px;
    border: 2px solid rgba(255,255,255,.25);
    background: rgba(0,0,0,.45);
    color: ${COLOR.blanco};
    outline: none;
  }
  .grido-form input:focus, .grido-form select:focus { border-color: ${COLOR.dorado}; }
  .grido-form .ayuda { font-size: 14px; font-weight: 400; opacity: .6; margin-top: 4px; }
  .grido-form .check {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    font-size: 16px;
    font-weight: 400;
    line-height: 1.35;
  }
  /* 30px de caja: los objetivos táctiles chicos son el motivo número uno
     por el que alguien no logra tildar un consentimiento. */
  .grido-form .check input { width: 30px; height: 30px; flex: 0 0 30px; margin: 0; accent-color: ${COLOR.verde}; }
  .grido-form a { color: ${COLOR.dorado}; }
  .grido-form button {
    height: 78px;
    font-family: inherit;
    font-size: 28px;
    font-weight: 700;
    color: ${COLOR.noche};
    background: ${COLOR.dorado};
    border: 0;
    border-radius: 12px;
    cursor: pointer;
  }
  .grido-form button:disabled { opacity: .55; cursor: default; }
</style>
<div class="grido-form">
  <div>
    <label for="nombre">${T.formNombre}</label>
    <input id="nombre" type="text" autocomplete="name" maxlength="60" enterkeyhint="next">
  </div>
  <div>
    <label for="contacto">${T.formContacto}</label>
    <input id="contacto" type="text" inputmode="email" autocomplete="email" maxlength="80" enterkeyhint="done">
    <div class="ayuda">${T.formContactoAyuda}</div>
  </div>
  <div>
    <label for="departamento">${T.formDepartamento}</label>
    <select id="departamento">
      <option value="">${T.formDepartamentoVacio}</option>
      ${opciones}
    </select>
  </div>
  <label class="check" for="bases">
    <input id="bases" type="checkbox">
    <span>${T.formBases} — <a id="legales" href="#">${T.formVerLegales}</a></span>
  </label>
  <label class="check" for="comercial">
    <input id="comercial" type="checkbox">
    <span>${T.formComercial}<br><span class="ayuda">${T.formComercialAyuda}</span></span>
  </label>
  <button id="enviar" type="button">${T.formEnviar}</button>
</div>`;
  }

  async enviar() {
    if (this.enviando) return;

    const nombre = String(this.campo('nombre')?.value ?? '').trim();
    const contacto = String(this.campo('contacto')?.value ?? '').trim();
    const departamento = String(this.campo('departamento')?.value ?? '');
    const aceptaBases = !!(/** @type {HTMLInputElement} */ (this.campo('bases'))?.checked);
    const aceptaComercial = !!(/** @type {HTMLInputElement} */ (this.campo('comercial'))?.checked);

    const problema = this.revisar({ nombre, contacto, departamento, aceptaBases });
    if (problema) {
      this.error.setText(problema);
      audio.sfx('errada');
      return;
    }

    this.enviando = true;
    this.error.setText('');
    const boton = /** @type {HTMLButtonElement} */ (this.campo('enviar'));
    if (boton) {
      boton.disabled = true;
      boton.textContent = T.formEnviando;
    }

    const r = await pedirCupon({
      vale: this.vale,
      nombre,
      contacto,
      departamento,
      aceptaBases,
      aceptaComercial,
    });

    this.enviando = false;

    if (r.ok && r.codigo) {
      const cupon = { codigo: r.codigo, vence: r.vence || CUPON.vence, nombre };
      setCupon(cupon);
      setDepartamentoPropio(departamento);

      // El evento estándar de Meta, el que se usa para optimizar la
      // campaña. No lleva nombre ni contacto: lo que la plataforma
      // necesita es que hubo un lead, no quién. `yaTenias` distingue el
      // lead nuevo del que vuelve a pedir el mismo cupón, para que no se
      // cuenten dos veces en el embudo.
      evento(EVENTOS.lead, {
        departamento,
        comercial: Boolean(aceptaComercial),
        nuevo: !r.yaTenias,
      });
      this.formulario.destroy();
      this.scene.restart({ volverA: this.volverA });
      return;
    }

    if (boton) {
      boton.disabled = false;
      boton.textContent = T.formEnviar;
    }
    this.error.setText(this.mensajeDeError(r));
    audio.sfx('errada');
  }

  /** @returns {string} el problema, o '' si está todo bien */
  revisar({ nombre, contacto, departamento, aceptaBases }) {
    if (nombre.length < 2) return T.formErrNombre;
    if (!contactoValido(contacto)) return T.formErrContacto;
    if (!departamento) return T.formErrDepartamento;
    if (!aceptaBases) return T.formErrBases;
    return '';
  }

  /** Traduce el error del backend a algo que signifique algo para la persona. */
  mensajeDeError(r) {
    switch (r.error) {
      case 'sinBackend':
        return T.formErrSinBackend;
      case 'red':
      case 'timeout':
        return T.formErrRed;
      case 'contacto':
        return T.formErrContacto;
      case 'nombre':
        return T.formErrNombre;
      case 'departamento':
        return T.formErrDepartamento;
      case 'bases':
        return T.formErrBases;
      case 'puntaje':
      case 'token':
        return T.formErrPuntaje;
      default:
        return T.formErrServidor;
    }
  }

  // =======================================================================
  // Cupón emitido
  // =======================================================================

  /**
   * @param {{codigo:string, vence:string, nombre:string}} cupon
   * @param {boolean} _reciencito
   */
  mostrarCupon(cupon, _reciencito) {
    const { w, h } = this;
    this.cupon = cupon;

    audio.sfx('logro');

    // Sin el código: es lo único del juego que vale plata y no tiene por
    // qué viajar a Meta ni a Google. Alcanza con saber que la pantalla
    // del cupón se mostró.
    evento(EVENTOS.cuponMostrado);

    this.add
      .text(w / 2, h * 0.1, T.cuponTitulo, estilo(32, COLOR.dorado, { align: 'center' }))
      .setOrigin(0.5)
      .setDepth(10);

    // --- tarjeta con el código ---
    const cajaY = h * 0.215;
    this.add.rectangle(w / 2, cajaY, w - 80, 150, 0xffffff).setDepth(9);

    this.add
      .text(w / 2, cajaY - 44, `${CUPON.descuento} DE DESCUENTO`, estilo(20, COLOR.rojoSonrisa))
      .setOrigin(0.5)
      .setDepth(10);

    const codigo = this.add
      .text(w / 2, cajaY + 8, cupon.codigo, estilo(44, COLOR.noche))
      .setOrigin(0.5)
      .setDepth(10);

    // Si el código no entra en el ancho de la tarjeta, lo achicamos. Hoy
    // entra, pero si Grido cambia el prefijo no queremos que se corte.
    if (codigo.width > w - 120) codigo.setScale((w - 120) / codigo.width);

    this.add
      .text(w / 2, cajaY + 52, `Válido hasta el ${fechaLinda(cupon.vence)}`, estilo(16, COLOR.noche, {
        fontStyle: '400',
      }))
      .setOrigin(0.5)
      .setAlpha(0.7)
      .setDepth(10);

    // --- QR ---
    //
    // El tamaño sale del hueco que queda entre la tarjeta del código y
    // el texto de abajo, no de un 46% del ancho a secas: en el alto
    // mínimo que soporta el juego (1150 px lógicos) un QR de 300 px se
    // comía el "Mostralo en cualquier heladería Grido". El piso de 170
    // es para que siga siendo escaneable de lejos por el del mostrador.
    const yComoUsar = h * 0.545;
    const cajaAbajo = cajaY + 75;
    const hueco = yComoUsar - 36 - cajaAbajo - 20;
    const lado = Math.max(170, Math.min(300, w * 0.46, hueco));

    const url = this.urlValidacion(cupon.codigo);
    const clave = texturaQR(this, url, lado);
    this.add
      .image(w / 2, cajaAbajo + 18 + lado / 2, clave)
      .setDisplaySize(lado, lado)
      .setDepth(10);

    this.add
      .text(w / 2, yComoUsar, T.cuponComoUsar, estilo(20, COLOR.blanco, {
        align: 'center',
        wordWrap: { width: w - 100 },
      }))
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(w / 2, h * 0.582, T.cuponUnaVez, estilo(15, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.65)
      .setDepth(10);

    // --- acciones ---
    this.aviso = this.add
      .text(w / 2, h * 0.622, '', estilo(18, COLOR.verde))
      .setOrigin(0.5)
      .setDepth(10);

    // Los dos botones separados por más de los 32 px de margen sensible
    // que agrega Boton: pegados, un toque en el borde copiaba el código
    // cuando el dedo apuntaba a guardar la imagen.
    new Boton(this, w / 2, h * 0.668, T.cuponCopiar, () => this.copiarCodigo(), {
      ancho: 320,
      alto: 72,
      tamano: 26,
      fondo: COLOR.blanco,
    }).setDepth(10);

    this.botonGuardar = new Boton(this, w / 2, h * 0.772, T.cuponGuardar, () => this.guardarImagen(), {
      ancho: 320,
      alto: 72,
      tamano: 26,
    });
    this.botonGuardar.setDepth(10);

    botonTexto(this, w / 2, h * 0.85, T.menuLegales, () => this.scene.start('Legales', { volverA: 'Cupon' }), 17)
      .setDepth(10);

    botonTexto(this, w / 2, h * 0.915, T.cuponVolver, () => this.salir(), 20).setDepth(10);
  }

  /**
   * La URL que lleva el QR: la página de validación con el código adentro.
   *
   * Que el QR apunte a una página y no sea sólo el texto del código es lo
   * que hace que sirva en el mostrador: el empleado escanea, le pide el PIN
   * y marca el canje, sin tipear nada.
   */
  urlValidacion(codigo) {
    const base = `${window.location.origin}${BASE}validar.html`;
    return `${base}?c=${encodeURIComponent(codigo)}`;
  }

  async copiarCodigo() {
    const ok = await copiar(this.cupon.codigo);
    this.aviso.setText(ok ? T.cuponCopiado : this.cupon.codigo);
    audio.sfx(ok ? 'conito' : 'errada');
  }

  async guardarImagen() {
    this.botonGuardar.setActivo(false);
    this.aviso.setText('');

    const blob = await dibujarCupon({
      ...this.cupon,
      url: this.urlValidacion(this.cupon.codigo),
    });

    const resultado = await guardarOCompartir(
      blob,
      `cupon-grido-${this.cupon.codigo}.png`,
      `${T.cuponGanaste} ${this.cupon.codigo}`,
    );

    this.botonGuardar.setActivo(true);
    // Si la imagen se mostró para guardar a mano, la capa ya le dice qué
    // hacer: mandarla a "tus descargas" sería mandarla a un lugar vacío.
    this.aviso.setText(
      resultado === 'fallo'
        ? T.errorGenerico
        : resultado === 'mostrado'
          ? ''
          : T.cuponGuardado,
    );
    if (resultado !== 'fallo') audio.sfx('logro');
  }

  salir() {
    this.formulario?.destroy();
    this.scene.start(this.volverA);
  }
}

/** Mismo criterio que `normalizarContacto_` del backend, en chico. */
function contactoValido(valor) {
  const v = String(valor || '').trim().toLowerCase();
  if (v.includes('@')) return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(v);

  let d = v.replace(/[^0-9]/g, '');
  if (d.startsWith('598')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  return /^9[0-9]{7}$/.test(d);
}

function fechaLinda(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
}
