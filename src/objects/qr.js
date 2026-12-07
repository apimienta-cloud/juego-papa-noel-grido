import qrcode from 'qrcode-generator';

/**
 * Genera el QR del cupón como textura de Phaser.
 *
 * Lo dibujamos en un canvas propio y lo metemos al TextureManager en vez de
 * usar una imagen remota por dos motivos: el QR tiene que seguir andando sin
 * conexión (la persona ya está en la sucursal, no necesariamente con datos)
 * y mandarle el código del cupón a un servicio de terceros para que lo
 * dibuje sería filtrar un dato del cliente sin ninguna necesidad.
 *
 * La textura se registra con una clave derivada del contenido, así que pedir
 * el mismo QR dos veces no lo recalcula.
 *
 * @param {Phaser.Scene} scene
 * @param {string} contenido lo que lee el lector
 * @param {number} [lado] tamaño en píxeles lógicos
 * @returns {string} la clave de la textura
 */
export function texturaQR(scene, contenido, lado = 300) {
  const clave = `qr:${lado}:${contenido}`;
  if (scene.textures.exists(clave)) return clave;

  // Tipo 0 = que elija solo la versión más chica que entre.
  // Corrección 'M' = aguanta ~15% de daño; alcanza de sobra para una
  // pantalla de celular y deja el patrón más chico (más fácil de leer).
  const qr = qrcode(0, 'M');
  qr.addData(contenido);
  qr.make();

  const modulos = qr.getModuleCount();
  const margen = 4; // zona tranquila que pide la norma: 4 módulos
  const total = modulos + margen * 2;

  // Redondeamos el píxel por módulo para abajo para que no queden módulos
  // de ancho distinto: un QR con módulos desparejos cuesta más de leer.
  const px = Math.max(1, Math.floor(lado / total));
  const real = px * total;

  const canvas = scene.textures.createCanvas(clave, real, real);
  const ctx = canvas.getContext();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, real, real);

  ctx.fillStyle = '#0B0540';
  for (let fila = 0; fila < modulos; fila++) {
    for (let col = 0; col < modulos; col++) {
      if (!qr.isDark(fila, col)) continue;
      ctx.fillRect((col + margen) * px, (fila + margen) * px, px, px);
    }
  }

  canvas.refresh();
  return clave;
}
