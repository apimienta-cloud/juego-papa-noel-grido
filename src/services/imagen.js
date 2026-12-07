import qrcode from 'qrcode-generator';
import { COLOR, FUENTE } from '../config/brand.js';
import { CUPON } from '../config/config.js';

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
function fondo(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, ALTO);
  grad.addColorStop(0, COLOR.nocheProfunda);
  grad.addColorStop(1, COLOR.azul);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ANCHO, ALTO);

  // Unas estrellas, para que no sea un rectángulo plano.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * ANCHO;
    const y = Math.random() * ALTO * 0.8;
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
 * Comparte la imagen, y si no se puede la descarga.
 *
 * En los webviews de Instagram y Facebook `navigator.share` con archivos no
 * existe, así que el camino real en la mayoría de las sesiones va a ser la
 * descarga. Si tampoco se puede descargar (algunos webviews de iOS bloquean
 * el click programático en un `<a download>`), abrimos la imagen en una
 * pestaña para que la persona la guarde con una pulsación larga.
 *
 * @returns {Promise<'compartido'|'descargado'|'abierto'|'fallo'>}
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
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return 'abierto';
  }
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
