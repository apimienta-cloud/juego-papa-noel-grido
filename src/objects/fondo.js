import Phaser from 'phaser';
import { VISTA } from '../config/config.js';

/**
 * Cielo de verano, de día, con costa y suelo.
 *
 * Lo usan todas las pantallas que no son la partida (menú, tutorial,
 * mochilas, misiones, opciones, fin de partida). Está acá y no repetido en
 * cada escena para que un cambio de paleta se vea en todas de una sola vez.
 *
 * Antes era una noche de Navidad. Grido pidió verano de día, así que lo que
 * cambió es la paleta y las capas, no la estructura: el menú tiene que
 * verse como el mismo lugar donde transcurre la partida, y la partida
 * ahora transcurre a pleno sol.
 *
 * `op.estrellas` quedó por compatibilidad con las llamadas que ya existían
 * y se ignora: de día no hay estrellas. El parámetro se conserva para no
 * tener que tocar seis escenas por un argumento que no hace nada.
 *
 * @param {Phaser.Scene} scene
 * @param {{estrellas?:number, piso?:boolean, scrim?:boolean,
 *          ambiente?:'ciudad'|'campo'|'playa'}} [op]
 */
export function fondoNocturno(scene, op = {}) {
  const w = scene.scale.width;
  const h = scene.scale.height;
  const amb = op.ambiente ?? 'ciudad';

  const cielo = scene.add.graphics().setDepth(0);
  cielo.fillGradientStyle(0x2f8ad4, 0x56a8e0, 0xa8d4ee, 0xd9ecf6, 1);
  cielo.fillRect(0, 0, w, h);

  // Sol a la derecha y bastante abajo.
  //
  // En la partida va arriba, pero acá arriba es donde van el título y la
  // bajada, y un disco claro detrás de texto blanco se lo come. Más
  // abajo cumple la misma función —decir que es de día— sin pelearse con
  // nada.
  const solY = Math.max(VISTA.techo + 150, h * 0.4);
  scene.add.circle(w * 0.84, solY, 92, 0xfff3c4, 0.22).setDepth(1);
  scene.add.circle(w * 0.84, solY, 52, 0xfff0ad, 1).setDepth(1);

  // Nubes sueltas, a distintas alturas y tamaños.
  //
  // Menos y más tenues en las pantallas que llevan el velo, que son las
  // que tienen párrafos enteros: el dibujo nuevo de las nubes es mucho
  // más marcado que el que había y detrás de un texto largo se leía como
  // ruido. Donde manda la imagen (el menú, que apaga el velo) van todas.
  const conTexto = op.scrim !== false;
  for (let i = 0; i < (conTexto ? 3 : 5); i++) {
    scene.add
      .image(
        Phaser.Math.Between(0, w),
        Phaser.Math.Between(60, h * 0.42),
        'tex-nubes-dia',
      )
      .setScale(Phaser.Math.FloatBetween(0.55, 0.95))
      .setAlpha(
        conTexto
          ? Phaser.Math.FloatBetween(0.12, 0.24)
          : Phaser.Math.FloatBetween(0.5, 0.85),
      )
      .setDepth(1);
  }

  // La misma capa cercana que la cuarta de la partida: el menú y el fin
  // de partida tienen que verse como el mismo lugar que el juego.
  scene.add
    .tileSprite(0, h - VISTA.margenSuelo - 260, w, 300, `tex-costa-${amb}`)
    .setOrigin(0, 0)
    .setDepth(2)
    .setAlpha(0.95);

  if (op.piso !== false) {
    scene.add
      .tileSprite(0, h - VISTA.margenSuelo + 40, w, 180, `tex-suelo-${amb}`)
      .setOrigin(0, 0)
      .setDepth(3);
  }

  /*
   * Velo sobre el fondo, para las pantallas que son casi todo texto.
   *
   * El fin de partida, los récords, las misiones y las bases tienen
   * párrafos enteros en blanco, y en blanco se escribieron porque antes
   * el fondo era una noche. Sobre el cielo de verano dejan de leerse.
   *
   * El velo es azul de marca y no negro, y va al 38%: alcanza para que
   * el texto despegue y deja ver el cielo y la costa debajo, así la
   * pantalla sigue siendo el mismo lugar soleado que la partida. El menú
   * lo apaga, porque ahí lo que manda es la imagen y no la letra.
   */
  if (op.scrim !== false) {
    scene.add
      .rectangle(0, 0, w, h, 0x0b2b3d, 0.38)
      .setOrigin(0)
      .setDepth(4);
  } else {
    /*
     * El menú apaga el velo entero, pero igual necesita algo abajo: ahí
     * van el récord y la fila de botones, justo encima de los edificios
     * claros. Un degradé que arranca transparente al medio de la
     * pantalla deja el cielo y el personaje intactos y sólo oscurece
     * donde hay letra.
     */
    const abajo = scene.add.graphics().setDepth(4);
    abajo.fillGradientStyle(0x0b2b3d, 0x0b2b3d, 0x0b2b3d, 0x0b2b3d, 0, 0, 0.5, 0.5);
    abajo.fillRect(0, h * 0.58, w, h * 0.42);
  }

  // `op.guirnalda` sigue aceptándose y no hace nada: la guirnalda de
  // luces se fue con la Navidad y no vale romper seis llamadas por un
  // argumento muerto.
}
