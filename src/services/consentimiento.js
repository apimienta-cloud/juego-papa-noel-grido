/**
 * Cartel de consentimiento de medición.
 *
 * Es HTML común, fuera del canvas, no una escena de Phaser. Tres razones:
 * aparece antes y sin depender de que el juego haya cargado, lo lee un
 * lector de pantalla, y los botones son botones de verdad (foco, teclado,
 * tamaño mínimo táctil).
 *
 * No se carga **ningún** script de medición antes de que esto se conteste.
 * Ver `analitica.js`.
 */

import { T } from '../config/texts.js';
import { getConsentimiento, setConsentimiento } from './storage.js';
import { arrancarMedicion, hayMedicion } from './analitica.js';

const ID = 'consentimiento';

/**
 * ¿Hay que preguntar?
 *
 * Si Grido todavía no puso los IDs de medición no hay nada que consentir,
 * así que no se muestra nada. Un cartel de cookies cuando no hay cookies
 * es ruido y además entrena a la gente a aceptar sin leer.
 */
export function necesitaPreguntar() {
  return hayMedicion() && getConsentimiento() === null;
}

/**
 * Muestra el cartel. Si ya contestó o no hay nada que medir, no hace nada.
 *
 * @param {{alVerPrivacidad?: () => void}} [opciones]
 */
export function mostrarCartel(opciones = {}) {
  if (!necesitaPreguntar()) return;
  if (document.getElementById(ID)) return;

  const caja = document.createElement('div');
  caja.id = ID;
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-live', 'polite');
  caja.setAttribute('aria-label', T.consentTitulo);

  const detalleId = `${ID}-detalle`;

  caja.innerHTML = `
    <p class="consent-texto">${T.consentTexto}</p>
    <p class="consent-detalle" id="${detalleId}" hidden>${T.consentDetalle}</p>
    <div class="consent-links">
      <button type="button" class="consent-link" data-rol="mas"
              aria-expanded="false" aria-controls="${detalleId}">${T.consentVerMas}</button>
      ${opciones.alVerPrivacidad ? `<button type="button" class="consent-link" data-rol="privacidad">${T.consentPrivacidad}</button>` : ''}
    </div>
    <div class="consent-botones">
      <button type="button" class="consent-btn consent-no" data-rol="no">${T.consentRechazar}</button>
      <button type="button" class="consent-btn consent-si" data-rol="si">${T.consentAceptar}</button>
    </div>
  `;

  const cerrar = () => {
    caja.classList.add('saliendo');
    setTimeout(() => caja.remove(), 260);
  };

  caja.addEventListener('click', (ev) => {
    const boton = ev.target instanceof Element ? ev.target.closest('[data-rol]') : null;
    if (!boton) return;

    switch (boton.getAttribute('data-rol')) {
      case 'si':
        setConsentimiento('si');
        arrancarMedicion();
        cerrar();
        break;

      case 'no':
        setConsentimiento('no');
        cerrar();
        break;

      case 'privacidad':
        // Se saca de la pantalla, pero sin guardar respuesta: cuando la
        // persona vuelva de leer, el menú lo muestra de nuevo y sigue
        // teniendo que elegir. Un "ver política" que de paso te acepta
        // todo sería justamente la trampa que esto quiere evitar.
        caja.remove();
        opciones.alVerPrivacidad?.();
        break;

      case 'mas': {
        const detalle = caja.querySelector(`#${detalleId}`);
        const abierto = !detalle.hidden;
        detalle.hidden = abierto;
        boton.setAttribute('aria-expanded', String(!abierto));
        boton.textContent = abierto ? T.consentVerMas : T.consentVerMenos;
        break;
      }

      default:
        break;
    }
  });

  document.body.appendChild(caja);
}

/** Saca el cartel de la pantalla sin contestarlo (al entrar a legales). */
export function ocultarCartel() {
  document.getElementById(ID)?.remove();
}
