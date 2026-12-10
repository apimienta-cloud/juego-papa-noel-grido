import qrcode from 'qrcode-generator';
import { COLOR, FUENTE } from '../config/brand.js';
import { CUPON } from '../config/config.js';
import { T } from '../config/texts.js';

/**
 * Imagen del cupón para guardar o compartir.
 *
 * Se dibuja en un canvas aparte y no se captura la pantalla del juego,
 * porque lo que la persona necesita mostrar en la sucursal es el código
 * grande y legible, no una foto del juego con el HUD encima.
 *
 * El formato es 1080×1350 (4:5). No es 9:16 a propósito: esto es un cupón
 * para guardar en la galería y mostrarlo en el mostrador, no una story. La
 * imagen de Stories, con otro recorte, es parte de la fase 4.
 */

const ANCHO = 1080;
const ALTO = 1350;

/** @param {CanvasRenderingContext2D} ctx */
function fondo(ctx, ancho = ANCHO, alto = ALTO, estrellas = 70) {
  const grad = ctx.createLinearGradient(0, 0, 0, alto);
  grad.addColorStop(0, COLOR.nocheProfunda);
  grad.addColorStop(1, COLOR.azul);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ancho, alto);

  // Unas estrellas, para que no sea un rectángulo plano.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < estrellas; i++) {
    const x = Math.random() * ancho;
    const y = Math.random() * alto * 0.8;
    const r = Math.random() * 2.2 + 0.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** @param {CanvasRenderingContext2D} ctx */
function dibujarQR(ctx, contenido, x, y, lado) {
  const qr = qrcode(0, 'M');
  qr.addData(contenido);
  qr.make();

  const modulos = qr.getModuleCount();
  const margen = 4;
  const total = modulos + margen * 2;
  const px = Math.max(1, Math.floor(lado / total));
  const real = px * total;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, real, real);

  ctx.fillStyle = COLOR.nocheProfunda;
  for (let fila = 0; fila < modulos; fila++) {
    for (let col = 0; col < modulos; col++) {
      if (!qr.isDark(fila, col)) continue;
      ctx.fillRect(x + (col + margen) * px, y + (fila + margen) * px, px, px);
    }
  }

  return real;
}

/** Rectángulo con esquinas redondeadas, que no todos los webviews tienen. */
function cajaRedonda(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * @param {{codigo:string, nombre:string, vence:string, url:string}} datos
 * @returns {Promise<Blob|null>} null si el navegador no deja exportar el canvas
 */
export async function dibujarCupon(datos) {
  const canvas = document.createElement('canvas');
  canvas.width = ANCHO;
  canvas.height = ALTO;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Si la tipografía de marca todavía no cargó, el canvas la ignora en
  // silencio y sale con la de sistema. Esperarla es barato.
  try {
    await document.fonts?.ready;
  } catch {
    /* navegador sin Font Loading API */
  }

  fondo(ctx);
  ctx.textAlign = 'center';

  ctx.fillStyle = COLOR.blanco;
  ctx.font = `700 46px ${FUENTE.familia}`;
  ctx.fillText('Papá Noel Grido', ANCHO / 2, 120);

  ctx.fillStyle = COLOR.dorado;
  ctx.font = `700 86px ${FUENTE.familia}`;
  ctx.fillText(`${CUPON.descuento} de descuento`, ANCHO / 2, 230);

  // --- tarjeta blanca con el código ---
  const cajaY = 290;
  const cajaH = 230;
  ctx.fillStyle = COLOR.blanco;
  cajaRedonda(ctx, 70, cajaY, ANCHO - 140, cajaH, 28);
  ctx.fill();

  ctx.fillStyle = COLOR.noche;
  ctx.font = `400 30px ${FUENTE.familia}`;
  ctx.fillText('TU CÓDIGO', ANCHO / 2, cajaY + 62);

  // El código se achica si no entra: GRIDO-XMAS-XXXXX a 68 px ocupa casi
  // todo el ancho, y no queremos que se corte si algún día cambia el prefijo.
  let tam = 68;
  ctx.font = `700 ${tam}px ${FUENTE.familia}`;
  while (ctx.measureText(datos.codigo).width > ANCHO - 220 && tam > 30) {
    tam -= 2;
    ctx.font = `700 ${tam}px ${FUENTE.familia}`;
  }
  ctx.fillStyle = COLOR.rojo;
  ctx.fillText(datos.codigo, ANCHO / 2, cajaY + 150);

  ctx.fillStyle = COLOR.noche;
  ctx.font = `400 26px ${FUENTE.familia}`;
  ctx.fillText(`Válido hasta el ${formatearFecha(datos.vence)}`, ANCHO / 2, cajaY + 198);

  // --- QR ---
  const ladoQR = 400;
  const real = dibujarQR(ctx, datos.url, (ANCHO - ladoQR) / 2, cajaY + cajaH + 60, ladoQR);

  const pieY = cajaY + cajaH + 60 + real + 70;

  ctx.fillStyle = COLOR.blanco;
  ctx.font = `700 34px ${FUENTE.familia}`;
  ctx.fillText('Mostralo en cualquier sucursal Grido', ANCHO / 2, pieY);

  ctx.font = `400 26px ${FUENTE.familia}`;
  ctx.globalAlpha = 0.75;
  ctx.fillText('Se puede usar una sola vez · Uruguay', ANCHO / 2, pieY + 44);
  if (datos.nombre) ctx.fillText(datos.nombre, ANCHO / 2, pieY + 84);
  ctx.globalAlpha = 1;

  return new Promise((resolver) => {
    try {
      canvas.toBlob((blob) => resolver(blob), 'image/png');
    } catch {
      resolver(null);
    }
  });
}

/** `2027-01-31` → `31/01/2027`. Si viene cualquier otra cosa, la deja igual. */
function formatearFecha(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
}

/**
 * ¿Esto es un iPhone o un iPad?
 *
 * Importa porque en iOS el atributo `download` de un `<a>` **no tira
 * error**: simplemente no pasa nada. El código cree que descargó, le
 * avisa a la persona que ya tiene la imagen, y la imagen no existe. Como
 * no hay forma de detectar la falla después, hay que detectar el equipo
 * antes.
 *
 * iPadOS se hace pasar por Mac desde la versión 13, de ahí la segunda
 * condición: una Mac de verdad no tiene pantalla táctil.
 */
function esIOS() {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  return /Mac/.test(ua) && navigator.maxTouchPoints > 1;
}

/**
 * Último recurso: mostrar la imagen a pantalla completa para que la
 * persona la guarde con una pulsación larga.
 *
 * No es elegante, pero es el único camino que funciona siempre. En iOS
 * dentro del webview de Instagram no hay descarga, no hay portapapeles de
 * imágenes y `navigator.share` con archivos muchas veces tampoco está:
 * lo que sí hay es "mantener apretado → Guardar en Fotos".
 *
 * @param {string} url object URL de la imagen
 * @param {string} aviso qué decirle a la persona
 */
function mostrarParaGuardar(url, aviso) {
  const capa = document.createElement('div');
  capa.className = 'guardar-imagen';
  capa.innerHTML = `
    <p class="guardar-imagen__aviso"></p>
    <img class="guardar-imagen__foto" alt="" />
    <button type="button" class="guardar-imagen__cerrar">Cerrar</button>
  `;
  capa.querySelector('.guardar-imagen__aviso').textContent = aviso;
  capa.querySelector('.guardar-imagen__foto').src = url;

  const cerrar = () => {
    capa.remove();
    URL.revokeObjectURL(url);
  };
  capa.querySelector('.guardar-imagen__cerrar').addEventListener('click', cerrar);
  capa.addEventListener('click', (e) => {
    if (e.target === capa) cerrar();
  });

  document.body.appendChild(capa);
}

/**
 * Comparte la imagen, y si no se puede la ofrece para guardar.
 *
 * El orden es: menú nativo de compartir → descarga → mostrarla para
 * guardar a mano. En los webviews de Instagram y Facebook el primer paso
 * casi nunca está, así que los otros dos no son adornos: son el camino
 * real de la mayoría de las sesiones.
 *
 * @returns {Promise<'compartido'|'descargado'|'mostrado'|'fallo'>}
 */
export async function guardarOCompartir(blob, nombreArchivo, texto) {
  if (!blob) return 'fallo';

  const archivo = new File([blob], nombreArchivo, { type: 'image/png' });

  if (navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], text: texto });
      return 'compartido';
    } catch (err) {
      // El usuario canceló el menú de compartir: no es un error, y no hay
      // que caerse a descargar porque sería descargarle algo que rechazó.
      if (err && err.name === 'AbortError') return 'compartido';
    }
  }

  const url = URL.createObjectURL(blob);

  // En iOS la descarga no avisa cuando falla, así que ni la intentamos.
  if (!esIOS()) {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = nombreArchivo;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      return 'descargado';
    } catch {
      /* sigue abajo */
    }
  }

  mostrarParaGuardar(url, T.compartirMostrada);
  return 'mostrado';
}

/** Copia texto al portapapeles, con plan B para webviews viejos. */
export async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = texto;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

// ===========================================================================
// Imagen para Stories (9:16)
// ===========================================================================

const STORY_ANCHO = 1080;
const STORY_ALTO = 1920;

/**
 * Dibuja una imagen `src` escalada a un alto, centrada en `x`.
 * Devuelve el alto real usado, o 0 si la imagen no vino.
 */
function pegarPorAlto(ctx, src, x, y, alto) {
  if (!src || !src.width) return 0;
  const ancho = (src.width / src.height) * alto;
  ctx.drawImage(src, x - ancho / 2, y, ancho, alto);
  return alto;
}

/** Dibuja una imagen `src` escalada a un ancho, centrada en `x`. */
function pegarPorAncho(ctx, src, x, y, ancho) {
  if (!src || !src.width) return 0;
  const alto = (src.height / src.width) * ancho;
  ctx.drawImage(src, x - ancho / 2, y, ancho, alto);
  return alto;
}

/**
 * Imagen de resultado para compartir en una historia.
 *
 * 1080×1920 (9:16) porque es el lienzo de Stories de Instagram y de
 * Facebook. No es la misma imagen que el cupón: el cupón es para mostrar
 * en el mostrador y lo importante es el código; esto es para que alguien
 * lo vea en una historia a dos metros de distancia, así que lo importante
 * es el puntaje y el link.
 *
 * Las imágenes del personaje y del título se pasan desde la escena (salen
 * del gestor de texturas de Phaser, que ya las tiene cargadas) para no
 * bajarlas de nuevo.
 *
 * @param {{puntaje:number, departamentos:number, entregas:number,
 *          url:string, titulo?:CanvasImageSource, personaje?:CanvasImageSource,
 *          guirnalda?:CanvasImageSource}} datos
 * @returns {Promise<Blob|null>}
 */
export async function dibujarStory(datos) {
  const canvas = document.createElement('canvas');
  canvas.width = STORY_ANCHO;
  canvas.height = STORY_ALTO;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  try {
    await document.fonts?.ready;
  } catch {
    /* navegador sin Font Loading API */
  }

  const cx = STORY_ANCHO / 2;
  fondo(ctx, STORY_ANCHO, STORY_ALTO, 120);
  ctx.textAlign = 'center';

  // Guirnalda cruzando arriba, repetida para cubrir todo el ancho.
  if (datos.guirnalda?.width) {
    const altoG = (datos.guirnalda.height / datos.guirnalda.width) * STORY_ANCHO * 0.62;
    ctx.drawImage(datos.guirnalda, -40, 0, STORY_ANCHO * 0.62, altoG);
    ctx.drawImage(datos.guirnalda, STORY_ANCHO * 0.58, 0, STORY_ANCHO * 0.62, altoG);
  }

  // Título de campaña. Se acepta una imagen por si algún día Grido
  // manda un render, pero el camino normal es el texto: el título dejó
  // de ser un .webp cuando dejó de ser de Navidad.
  if (datos.titulo?.width) {
    pegarPorAncho(ctx, datos.titulo, cx, 215, 840);
  } else {
    ctx.fillStyle = COLOR.blanco;
    ctx.font = `700 72px ${FUENTE.familia}`;
    ctx.fillText(T.titulo, cx, 280);
  }

  // --- puntaje ---
  ctx.fillStyle = COLOR.blanco;
  ctx.font = `400 42px ${FUENTE.familia}`;
  ctx.globalAlpha = 0.85;
  ctx.fillText('Abastecí heladerías Grido y saqué', cx, 450);
  ctx.globalAlpha = 1;

  ctx.fillStyle = COLOR.dorado;
  ctx.font = `700 190px ${FUENTE.familia}`;
  ctx.fillText(String(datos.puntaje), cx, 620);

  ctx.fillStyle = COLOR.blanco;
  ctx.font = `700 40px ${FUENTE.familia}`;
  ctx.globalAlpha = 0.9;
  ctx.fillText('PUNTOS', cx, 678);
  ctx.globalAlpha = 1;

  ctx.font = `400 38px ${FUENTE.familia}`;
  ctx.fillStyle = COLOR.celeste;
  ctx.fillText(
    `${datos.departamentos} de 19 departamentos · ${datos.entregas} entregas`,
    cx,
    748,
  );

  // --- personaje ---
  pegarPorAlto(ctx, datos.personaje, cx, 800, 620);

  // --- llamada a la acción ---
  const cajaY = 1500;
  const cajaH = 300;
  ctx.fillStyle = COLOR.blanco;
  cajaRedonda(ctx, 70, cajaY, STORY_ANCHO - 140, cajaH, 32);
  ctx.fill();

  const qrLado = 200;
  const qrX = STORY_ANCHO - 70 - 44 - qrLado;
  const qrReal = dibujarQR(ctx, datos.url, qrX, cajaY + (cajaH - qrLado) / 2, qrLado);

  // El texto va a la izquierda del QR, así que su centro no es el de la
  // imagen sino el del hueco que queda.
  const textoCx = (70 + (qrX - 24)) / 2;

  ctx.fillStyle = COLOR.noche;
  ctx.textAlign = 'center';
  ctx.font = `700 52px ${FUENTE.familia}`;
  ctx.fillText('¿Me ganás?', textoCx, cajaY + 108);

  ctx.font = `400 30px ${FUENTE.familia}`;
  ctx.fillStyle = COLOR.azul;
  ctx.fillText('Escaneá y jugá', textoCx, cajaY + 160);

  // La dirección se achica si no entra. Hoy es la de GitHub Pages, que es
  // larga; el día que sea `grido.com.uy/navidad` va a sobrar lugar, pero
  // el que no sobre no puede romper la imagen.
  const direccion = urlCorta(datos.url);
  const anchoTexto = qrX - 24 - 70 - 32;
  let tamUrl = 28;
  ctx.font = `700 ${tamUrl}px ${FUENTE.familia}`;
  while (ctx.measureText(direccion).width > anchoTexto && tamUrl > 14) {
    tamUrl -= 1;
    ctx.font = `700 ${tamUrl}px ${FUENTE.familia}`;
  }
  ctx.fillStyle = COLOR.rojo;
  ctx.fillText(direccion, textoCx, cajaY + 208);

  // Marca abajo de todo, fuera de la tarjeta.
  ctx.fillStyle = COLOR.blanco;
  ctx.globalAlpha = 0.7;
  ctx.font = `400 26px ${FUENTE.familia}`;
  ctx.fillText('Juego de Grido Uruguay', cx, cajaY + cajaH + 58);
  ctx.globalAlpha = 1;

  // `qrReal` puede ser un par de píxeles menor que `qrLado` (el QR se
  // dibuja en módulos enteros); no afecta el layout, pero si algún día
  // alguien lo centra de nuevo, acá está el número de verdad.
  void qrReal;

  return new Promise((resolver) => {
    try {
      canvas.toBlob((blob) => resolver(blob), 'image/png');
    } catch {
      resolver(null);
    }
  });
}

/** `https://grido.com.uy/juego/` → `grido.com.uy/juego` */
function urlCorta(url) {
  return String(url || '')
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '');
}
