import { COLOR, HEX, estilo } from '../config/brand.js';

/**
 * Aviso que aparece, se lee y se va.
 *
 * Para cosas que pasaron y no necesitan respuesta: "imagen guardada",
 * "link copiado". Si hace falta que la persona decida algo, esto no sirve
 * y va un cartel de verdad.
 *
 * Se dibuja arriba de todo (depth 500) y no come toques: si aparece justo
 * donde la persona iba a apretar, el toque pasa igual al botón de abajo.
 *
 * @param {Phaser.Scene} escena
 * @param {string} texto
 * @param {{ms?:number, y?:number}} [opciones]
 */
export function toast(escena, texto, opciones = {}) {
  if (!texto) return null;

  const w = escena.scale.width;
  const h = escena.scale.height;
  const y = opciones.y ?? h * 0.62;
  const ms = opciones.ms ?? 2000;

  const etiqueta = escena.add
    .text(w / 2, y, texto, estilo(20, COLOR.blanco, {
      align: 'center',
      fontStyle: '400',
      wordWrap: { width: w - 160 },
    }))
    .setOrigin(0.5)
    .setDepth(501);

  const caja = escena.add
    .rectangle(
      w / 2,
      y,
      Math.min(w - 80, etiqueta.width + 56),
      etiqueta.height + 36,
      0x000000,
      0.82,
    )
    .setStrokeStyle(1, HEX.blanco, 0.2)
    .setDepth(500);

  const irse = () => {
    escena.tweens.add({
      targets: [caja, etiqueta],
      alpha: 0,
      y: y - 24,
      duration: 260,
      ease: 'Quad.easeIn',
      onComplete: () => {
        caja.destroy();
        etiqueta.destroy();
      },
    });
  };

  escena.time.delayedCall(ms, irse);

  // Si la escena cambia antes de que se vaya solo, no puede quedar un
  // tween corriendo contra objetos destruidos.
  escena.events.once('shutdown', () => {
    caja.destroy();
    etiqueta.destroy();
  });

  return { caja, etiqueta };
}
