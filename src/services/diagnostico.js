/**
 * Medidor de FPS para el QA en celulares de verdad.
 *
 * El brief pide 60 fps con un piso de 30, y eso no se puede medir desde
 * una compu: lo que importa es qué hace un Android de gama media con el
 * webview de Instagram encima. Así que el medidor viaja en el build, pero
 * apagado: se enciende agregando `?qa=1` a la dirección.
 *
 *     https://…/juego-papa-noel-grido/?qa=1
 *
 * Muestra el FPS instantáneo, el peor frame de los últimos 3 segundos y,
 * donde el navegador lo expone, la memoria del heap. Es un div de HTML
 * arriba del canvas: no entra al loop de Phaser, así que medirlo no
 * cambia lo que mide más que un `requestAnimationFrame` suelto.
 *
 * Si `?qa=1` no está, este módulo no crea nada ni engancha nada.
 */

/** ¿La dirección pidió el medidor? */
export function pidieronQA() {
  try {
    return new URLSearchParams(window.location.search).has('qa');
  } catch {
    return false;
  }
}

/**
 * Enciende el medidor. Idempotente: llamarlo dos veces no hace nada.
 *
 * @param {Phaser.Game} juego
 */
export function arrancarDiagnostico(juego) {
  if (!pidieronQA()) return;
  if (document.getElementById('qa-fps')) return;

  const caja = document.createElement('div');
  caja.id = 'qa-fps';
  caja.setAttribute('aria-hidden', 'true');
  caja.style.cssText = [
    'position:fixed',
    'left:8px',
    'top:8px',
    'z-index:9999',
    'padding:6px 9px',
    'border-radius:8px',
    'background:rgba(0,0,0,.72)',
    'color:#fff',
    'font:600 12px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace',
    'white-space:pre',
    'pointer-events:none',
    'text-shadow:0 1px 2px rgba(0,0,0,.6)',
  ].join(';');
  document.body.appendChild(caja);

  // Ventana deslizante de 3 segundos de deltas entre frames.
  const ventana = [];
  let ultimo = performance.now();
  let acumulado = 0;
  let peorHistorico = 0;

  const tick = (ahora) => {
    const delta = ahora - ultimo;
    ultimo = ahora;

    // El primer frame después de una pausa es enorme y no dice nada.
    if (delta > 0 && delta < 2000) {
      ventana.push({ t: ahora, delta });
      while (ventana.length && ahora - ventana[0].t > 3000) ventana.shift();
    }

    acumulado += delta;
    if (acumulado >= 250 && ventana.length) {
      acumulado = 0;

      let suma = 0;
      let peor = 0;
      for (const m of ventana) {
        suma += m.delta;
        if (m.delta > peor) peor = m.delta;
      }
      const fps = 1000 / (suma / ventana.length);
      const fpsPeor = 1000 / peor;
      if (peor > peorHistorico) peorHistorico = peor;

      const escena = juego.scene
        .getScenes(true)
        .map((s) => s.scene.key)
        .join('+');

      // `performance.memory` sólo existe en Chromium, que es justo donde
      // más nos importa (Android y el webview de Instagram).
      const mem = performance.memory
        ? `\nheap ${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB`
        : '';

      caja.textContent =
        `${fps.toFixed(0)} fps   peor 3s ${fpsPeor.toFixed(0)}` +
        `\npeor total ${(1000 / peorHistorico).toFixed(0)} fps` +
        `\n${escena || '—'}  ${juego.scale.width}×${juego.scale.height}` +
        mem;

      // Rojo cuando bajó del piso que pide el brief.
      caja.style.color = fpsPeor < 30 ? '#ff8a8a' : fps < 50 ? '#ffd76e' : '#b9f6b0';
    }

    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}
