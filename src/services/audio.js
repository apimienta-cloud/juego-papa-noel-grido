/**
 * Audio sintetizado con WebAudio.
 *
 * Por qué sintetizado y no archivos:
 *  - pesa cero bytes, y el presupuesto de descarga es sagrado en mobile;
 *  - no hay riesgo de licencia, que en una campaña de marca no es menor:
 *    la música "libre de derechos" que se consigue gratis casi nunca tiene
 *    la cadena de derechos clara;
 *  - se ajusta sin pasar por un editor de audio.
 *
 * Cuando Grido tenga un jingle propio, se reemplaza: la interfaz pública
 * (`sfx`, `musica`, `setMute`) no cambia.
 *
 * Reglas de mobile que respeta:
 *  - el AudioContext se crea recién en el primer gesto del usuario, porque
 *    iOS y los webviews de Instagram bloquean el audio hasta entonces;
 *  - si el contexto queda 'suspended' (volver de segundo plano), se
 *    reanuda en el siguiente gesto;
 *  - si WebAudio no existe, todo es no-op y el juego anda igual.
 */

import { getSonido, setSonido } from './storage.js';

/** Semitonos sobre La4 (440 Hz) -> frecuencia. */
function nota(semitonos) {
  return 440 * Math.pow(2, semitonos / 12);
}

// Melodía del loop, en semitonos relativos a La4. `null` es silencio.
// Es un motivo propio, alegre y corto; no cita ninguna canción existente
// (los villancicos conocidos tienen arreglos con derechos y no vale la pena).
const MELODIA = [
  4, null, 7, 4, 9, null, 7, null,
  4, null, 2, 4, 0, null, null, null,
  5, null, 9, 5, 11, null, 9, null,
  7, null, 4, 7, 4, null, null, null,
];

const BAJO = [-8, null, null, null, -8, null, null, null,
  -13, null, null, null, -13, null, null, null,
  -7, null, null, null, -7, null, null, null,
  -8, null, null, null, -8, null, null, null];

const PASOS = MELODIA.length;
const BPM = 112;
const SEG_POR_PASO = 60 / BPM / 2; // corcheas

class Audio {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    this.masterGain = null;
    this.musicaGain = null;
    this.sfxGain = null;

    this.muteado = !getSonido();
    this.musicaActiva = false;

    this.paso = 0;
    this.proximoPaso = 0;
    this.scheduler = null;

    this.soportado =
      typeof window !== 'undefined' &&
      (window.AudioContext || window.webkitAudioContext);
  }

  /**
   * Crea o reanuda el contexto. Hay que llamarla desde un handler de
   * gesto del usuario (pointerdown, keydown), no antes.
   */
  desbloquear() {
    if (!this.soportado) return;

    if (!this.ctx) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        this.ctx = new Ctor();
      } catch {
        this.soportado = false;
        return;
      }

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muteado ? 0 : 0.9;
      this.masterGain.connect(this.ctx.destination);

      this.musicaGain = this.ctx.createGain();
      this.musicaGain.gain.value = 0.22; // la música va bien atrás
      this.musicaGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  /** @param {boolean} mute */
  setMute(mute) {
    this.muteado = mute;
    setSonido(!mute);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        mute ? 0 : 0.9,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  alternarMute() {
    this.setMute(!this.muteado);
    return !this.muteado;
  }

  // ------------------------------------------------------------------
  // Síntesis
  // ------------------------------------------------------------------

  /**
   * Una nota con envolvente. Es el ladrillo de todo lo demás.
   * @param {object} op
   */
  tono({
    freq,
    inicio = 0,
    duracion = 0.2,
    tipo = 'sine',
    volumen = 0.3,
    ataque = 0.005,
    destino = null,
    freqFinal = null,
  }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + inicio;

    const osc = this.ctx.createOscillator();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, t);
    if (freqFinal) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqFinal), t + duracion);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volumen, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);

    osc.connect(g);
    g.connect(destino ?? this.sfxGain);
    osc.start(t);
    osc.stop(t + duracion + 0.02);
  }

  /** Ruido blanco con envolvente: la base del choque. */
  ruido({ inicio = 0, duracion = 0.25, volumen = 0.3, corte = 1800 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + inicio;
    const muestras = Math.floor(this.ctx.sampleRate * duracion);
    const buffer = this.ctx.createBuffer(1, muestras, this.ctx.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < muestras; i++) datos[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filtro = this.ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(corte, t);
    filtro.frequency.exponentialRampToValueAtTime(200, t + duracion);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volumen, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);

    src.connect(filtro);
    filtro.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
  }

  // ------------------------------------------------------------------
  // Efectos
  // ------------------------------------------------------------------

  /**
   * @param {'perfecta'|'buena'|'errada'|'combo'|'conito'|'caja'|'choque'|'powerup'|'sinConos'|'boton'|'derretido'|'logro'} nombre
   * @param {number} [param] para `combo`, el multiplicador
   */
  sfx(nombre, param = 0) {
    if (!this.ctx || this.muteado) return;

    switch (nombre) {
      case 'perfecta':
        // Arpegio ascendente con timbre de campana: suena a premio.
        [0, 4, 7, 12].forEach((s, i) =>
          this.tono({
            freq: nota(12 + s),
            inicio: i * 0.055,
            duracion: 0.42,
            tipo: 'triangle',
            volumen: 0.3,
          }),
        );
        this.tono({ freq: nota(24), inicio: 0.18, duracion: 0.5, tipo: 'sine', volumen: 0.14 });
        break;

      case 'buena':
        [0, 5].forEach((s, i) =>
          this.tono({
            freq: nota(7 + s),
            inicio: i * 0.07,
            duracion: 0.28,
            tipo: 'triangle',
            volumen: 0.25,
          }),
        );
        break;

      case 'errada':
        this.tono({ freq: nota(-5), duracion: 0.18, tipo: 'sine', volumen: 0.18, freqFinal: nota(-12) });
        break;

      case 'combo': {
        // Sube de tono con el multiplicador: el oído lleva la cuenta.
        const s = Math.min(param, 8) * 2;
        this.tono({ freq: nota(12 + s), duracion: 0.2, tipo: 'square', volumen: 0.12 });
        this.tono({ freq: nota(19 + s), inicio: 0.05, duracion: 0.22, tipo: 'triangle', volumen: 0.18 });
        break;
      }

      case 'conito':
        this.tono({ freq: nota(19), duracion: 0.1, tipo: 'triangle', volumen: 0.16 });
        this.tono({ freq: nota(26), inicio: 0.04, duracion: 0.12, tipo: 'sine', volumen: 0.1 });
        break;

      case 'caja':
        [0, 4, 9].forEach((s, i) =>
          this.tono({ freq: nota(s), inicio: i * 0.03, duracion: 0.35, tipo: 'triangle', volumen: 0.2 }),
        );
        break;

      case 'choque':
        this.ruido({ duracion: 0.45, volumen: 0.42, corte: 2600 });
        this.tono({ freq: nota(-2), duracion: 0.5, tipo: 'sawtooth', volumen: 0.22, freqFinal: nota(-26) });
        break;

      case 'derretido':
        // Caída lenta y pastosa: "se te fue todo al agua".
        this.tono({ freq: nota(4), duracion: 1.1, tipo: 'sine', volumen: 0.25, freqFinal: nota(-20) });
        this.tono({ freq: nota(0), inicio: 0.1, duracion: 1.0, tipo: 'triangle', volumen: 0.15, freqFinal: nota(-24) });
        break;

      case 'powerup':
        [0, 3, 7, 10, 14].forEach((s, i) =>
          this.tono({ freq: nota(7 + s), inicio: i * 0.04, duracion: 0.2, tipo: 'square', volumen: 0.13 }),
        );
        break;

      case 'logro':
        [0, 4, 7, 12, 16, 19].forEach((s, i) =>
          this.tono({ freq: nota(7 + s), inicio: i * 0.08, duracion: 0.5, tipo: 'triangle', volumen: 0.26 }),
        );
        break;

      case 'sinConos':
        this.tono({ freq: nota(-14), duracion: 0.16, tipo: 'square', volumen: 0.14 });
        break;

      case 'boton':
        this.tono({ freq: nota(14), duracion: 0.07, tipo: 'triangle', volumen: 0.14 });
        break;

      default:
        break;
    }
  }

  // ------------------------------------------------------------------
  // Música
  // ------------------------------------------------------------------

  /** @param {boolean} activa */
  musica(activa) {
    if (!this.ctx) {
      this.musicaActiva = activa;
      return;
    }

    if (activa && !this.scheduler) {
      this.paso = 0;
      this.proximoPaso = this.ctx.currentTime + 0.1;
      // Lookahead scheduler: programa un poquito hacia adelante en vez de
      // confiar en setInterval, que en mobile se va de tiempo feo.
      this.scheduler = setInterval(() => this.programar(), 25);
      this.musicaActiva = true;
    } else if (!activa && this.scheduler) {
      clearInterval(this.scheduler);
      this.scheduler = null;
      this.musicaActiva = false;
    }
  }

  programar() {
    if (!this.ctx) return;
    const horizonte = this.ctx.currentTime + 0.2;

    while (this.proximoPaso < horizonte) {
      const adelanto = this.proximoPaso - this.ctx.currentTime;
      const i = this.paso % PASOS;

      const m = MELODIA[i];
      if (m !== null) {
        this.tono({
          freq: nota(m + 12),
          inicio: adelanto,
          duracion: SEG_POR_PASO * 1.8,
          tipo: 'triangle',
          volumen: 0.5,
          destino: this.musicaGain,
        });
        // Armónico una octava arriba, más bajo: da el brillo de campana.
        this.tono({
          freq: nota(m + 24),
          inicio: adelanto,
          duracion: SEG_POR_PASO * 1.2,
          tipo: 'sine',
          volumen: 0.18,
          destino: this.musicaGain,
        });
      }

      const b = BAJO[i];
      if (b !== null) {
        this.tono({
          freq: nota(b),
          inicio: adelanto,
          duracion: SEG_POR_PASO * 3,
          tipo: 'sine',
          volumen: 0.5,
          destino: this.musicaGain,
        });
      }

      this.proximoPaso += SEG_POR_PASO;
      this.paso += 1;
    }
  }

  /** Baja la música un rato (por ejemplo durante el turbo). */
  agacharMusica(segundos = 0.4, nivel = 0.08) {
    if (!this.ctx || !this.musicaGain) return;
    const t = this.ctx.currentTime;
    this.musicaGain.gain.cancelScheduledValues(t);
    this.musicaGain.gain.setTargetAtTime(nivel, t, 0.05);
    this.musicaGain.gain.setTargetAtTime(0.22, t + segundos, 0.2);
  }
}

/** Instancia única: el audio es global al juego. */
export const audio = new Audio();
