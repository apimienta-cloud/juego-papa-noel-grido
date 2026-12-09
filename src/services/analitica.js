/**
 * Medición: Meta Pixel y GA4.
 *
 * Tres reglas que no se negocian, porque son las que hacen que esto sea
 * legal y que no rompa nada:
 *
 *   1. **Sin IDs no se carga nada.** `ANALYTICS` viene vacío en el repo.
 *      Grido pega sus IDs cuando quiera y recién ahí empieza a medir.
 *   2. **Sin consentimiento tampoco.** Ni un script, ni una cookie, ni una
 *      request. Primero se pregunta, después se carga.
 *   3. **Si algo falla, el juego sigue.** Un bloqueador de publicidad, un
 *      webview raro o una red caída no pueden voltear una partida.
 *
 * Todo lo que el resto del juego necesita es `evento()`. Si no hay IDs, o
 * no hay consentimiento, o el script no cargó, `evento()` no hace nada y
 * no se queja.
 */

import { ANALYTICS } from '../config/config.js';
import { getConsentimiento } from './storage.js';

/**
 * Eventos que manda el juego.
 *
 * `Lead` está en mayúscula a propósito: es un evento **estándar** de Meta y
 * tiene que llamarse exactamente así para que el píxel lo reconozca y se
 * pueda optimizar una campaña por él. Los demás son custom.
 */
export const EVENTOS = {
  inicioPartida: 'game_start',
  finPartida: 'game_over',
  cuponDesbloqueado: 'coupon_unlocked',
  lead: 'Lead',
  cuponMostrado: 'coupon_shown',
  compartir: 'share',
  misionCumplida: 'mission_completed',
  transformacion: 'power_up',
};

/** Eventos estándar de Meta: van por `track`, no por `trackCustom`. */
const ESTANDAR_META = new Set(['Lead', 'PageView', 'CompleteRegistration', 'ViewContent']);

let arrancado = false;
let apagado = false;

export function hayMedicion() {
  return Boolean(ANALYTICS.metaPixelId || ANALYTICS.ga4Id);
}

/**
 * Carga los scripts de medición. Idempotente: llamarla de más no duplica
 * nada.
 *
 * Se llama en dos momentos: al arrancar el juego (si la persona ya había
 * aceptado en una visita anterior) y justo cuando acepta en el cartel.
 */
export function arrancarMedicion() {
  apagado = false;
  if (arrancado) return;
  if (!hayMedicion()) return;
  if (getConsentimiento() !== 'si') return;

  arrancado = true;

  try {
    if (ANALYTICS.metaPixelId) cargarPixel(ANALYTICS.metaPixelId);
    if (ANALYTICS.ga4Id) cargarGa4(ANALYTICS.ga4Id);
  } catch (err) {
    // Un webview con las APIs capadas no puede romper el juego.
    arrancado = false;
    if (import.meta.env.DEV) console.warn('[analitica] no se pudo cargar', err);
  }
}

/**
 * Deja de medir, sin recargar la página.
 *
 * Un script ya cargado no se puede descargar: `fbevents.js` y `gtag.js`
 * siguen en memoria hasta que la persona cierre la pestaña. Lo que sí
 * podemos, y hacemos, es no mandarles un evento más. La próxima vez que
 * abra el juego ya no se cargan.
 */
export function pararMedicion() {
  apagado = true;
}

/**
 * Manda un evento a las dos plataformas.
 *
 * @param {string} nombre uno de `EVENTOS`
 * @param {Record<string, string|number|boolean>} [datos] parámetros planos
 */
export function evento(nombre, datos = {}) {
  if (import.meta.env.DEV) console.info('[analitica]', nombre, datos);
  if (!arrancado || apagado) return;

  try {
    if (typeof window.fbq === 'function') {
      if (ESTANDAR_META.has(nombre)) window.fbq('track', nombre, datos);
      else window.fbq('trackCustom', nombre, datos);
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', nombre, datos);
    }
  } catch (err) {
    if (import.meta.env.DEV) console.warn('[analitica] evento perdido', nombre, err);
  }
}

// ---------------------------------------------------------------------------
// Carga de los scripts
// ---------------------------------------------------------------------------

/**
 * Snippet oficial de Meta, con una diferencia: no mete el `<noscript>` con
 * el pixel en `<img>`. Sin JavaScript este juego no existe, así que ese
 * fallback no mediría a nadie y sí cargaría una cookie de más.
 */
function cargarPixel(id) {
  /* eslint-disable */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = true;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */

  window.fbq('init', id);
  window.fbq('track', 'PageView');
}

function cargarGa4(id) {
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);

  window.dataLayer = window.dataLayer || [];
  // Tiene que ser `function` con `arguments`: gtag depende de que cada
  // llamada empuje el `arguments` crudo al dataLayer. Una flecha con rest
  // empuja un array y GA4 lo ignora en silencio.
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());

  // `anonymize_ip` ya es el default en GA4, pero dejarlo explícito evita
  // la discusión en la revisión legal.
  window.gtag('config', id, { anonymize_ip: true });
}
