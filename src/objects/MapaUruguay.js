import Phaser from 'phaser';
import { POSICION, CONTORNO } from '../data/departamentos.js';
import { DEPARTAMENTOS } from '../config/texts.js';
import { COLOR, HEX, estilo } from '../config/brand.js';

/**
 * Mapa de Uruguay con la colección de departamentos.
 *
 * Los visitados se prenden en dorado; los que faltan quedan apagados. Es
 * el único lugar del juego donde se ve el progreso de largo plazo, así
 * que vale que sea lo más lindo de la pantalla de fin de partida.
 *
 * Los departamentos que se visitaron **en esta partida** entran con una
 * animación escalonada, para que se note qué sumaste hoy.
 */
export default class MapaUruguay extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x centro
   * @param {number} y centro
   * @param {number} ancho ancho total del mapa
   * @param {string[]} visitados todos los visitados alguna vez
   * @param {string[]} [deEstaPartida] subconjunto a destacar con animación
   */
  constructor(scene, x, y, ancho, visitados, deEstaPartida = []) {
    super(scene, x, y);

    // Uruguay es un poco más alto que ancho en esta proyección esquemática.
    const alto = ancho * 1.18;
    this.anchoMapa = ancho;
    this.altoMapa = alto;

    const px = (p) => (p.x - 0.5) * ancho;
    const py = (p) => (p.y - 0.5) * alto;

    // --- silueta ---
    const puntos = CONTORNO.map((p) => new Phaser.Geom.Point(px(p), py(p)));

    const silueta = scene.add.graphics();
    silueta.fillStyle(HEX.azul, 0.42);
    silueta.fillPoints(puntos, true);
    silueta.lineStyle(3, HEX.celeste, 0.75);
    silueta.strokePoints(puntos, true, true);
    this.add(silueta);

    // --- marcadores ---
    const setVisitados = new Set(visitados);
    const setNuevos = new Set(deEstaPartida);
    const radio = Math.max(5, ancho * 0.028);

    /** @type {Phaser.GameObjects.Arc[]} */
    this.marcadores = [];
    let orden = 0;

    for (const depto of DEPARTAMENTOS) {
      const pos = POSICION[depto];
      if (!pos) continue;

      const cx = px(pos);
      const cy = py(pos);
      const visitado = setVisitados.has(depto);

      const punto = scene.add.circle(
        cx,
        cy,
        radio,
        visitado ? HEX.dorado : 0xffffff,
        visitado ? 1 : 0.18,
      );
      if (!visitado) punto.setStrokeStyle(1.5, 0xffffff, 0.35);

      this.add(punto);
      this.marcadores.push(punto);

      if (visitado && setNuevos.has(depto)) {
        // Los de esta partida aparecen de a uno, con un pop.
        punto.setScale(0);
        scene.tweens.add({
          targets: punto,
          scale: 1,
          duration: 320,
          delay: 160 + orden * 110,
          ease: 'Back.easeOut',
        });

        const halo = scene.add.circle(cx, cy, radio, HEX.dorado, 0.5);
        this.add(halo);
        scene.tweens.add({
          targets: halo,
          scale: 3.2,
          alpha: 0,
          duration: 620,
          delay: 160 + orden * 110,
          ease: 'Quad.easeOut',
          onComplete: () => halo.destroy(),
        });

        orden += 1;
      }
    }

    // --- contador ---
    this.contador = scene.add
      .text(
        0,
        alto / 2 + 22,
        `${setVisitados.size} de ${DEPARTAMENTOS.length} departamentos`,
        estilo(16, setVisitados.size === DEPARTAMENTOS.length ? COLOR.dorado : COLOR.blanco, {
          fontStyle: '400',
        }),
      )
      .setOrigin(0.5, 0)
      .setAlpha(0.85);
    this.add(this.contador);

    scene.add.existing(this);
  }

  /** ¿Están los 19? */
  static completo(visitados) {
    return new Set(visitados).size >= DEPARTAMENTOS.length;
  }
}
