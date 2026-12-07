import Phaser from 'phaser';
import { ENTREGA, VISTA } from '../config/config.js';
import { COLOR, estilo } from '../config/brand.js';

/**
 * Una sucursal Grido en el suelo: el objetivo de las entregas.
 *
 * El cartel muestra el nombre del barrio o la ciudad. Esa es la parte que
 * engancha de verdad: la gente juega para ver aparecer su local.
 *
 * La "zona perfecta" es la puerta, que está dibujada al centro del sprite,
 * así que lo que el jugador ve es exactamente a lo que tiene que apuntar.
 */
export default class Branch extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {import('../services/sucursales.js').Sucursal} sucursal
   */
  constructor(scene, x, sucursal) {
    const suelo = scene.scale.height - VISTA.margenSuelo;
    super(scene, x, suelo);

    this.sucursal = sucursal;
    /** @type {'pendiente'|'perfecta'|'buena'|'errada'} */
    this.estado = 'pendiente';

    const local = scene.add.image(0, 0, 'tex-sucursal').setOrigin(0.5, 1);
    this.local = local;

    // Cartel con el nombre del barrio, arriba del toldo.
    const nombre = scene.add
      .text(0, -local.height - 14, sucursal.nombre, estilo(22, COLOR.blanco))
      .setOrigin(0.5, 1);

    const fondoCartel = scene.add
      .rectangle(0, -local.height - 10, nombre.width + 28, 34, 0x000000, 0.45)
      .setOrigin(0.5, 1);

    this.add([fondoCartel, nombre, local]);
    this.nombreTexto = nombre;

    scene.add.existing(this);
    this.setDepth(10);
  }

  /**
   * Las sucursales no tienen cuerpo físico: no chocan con nada, sólo se
   * desplazan con el mundo. Moverlas a mano evita tener que reescribir la
   * velocidad de cada cuerpo cada vez que sube la dificultad.
   *
   * @param {number} dt delta en segundos
   * @param {number} velocidad px/s
   */
  avanzar(dt, velocidad) {
    this.x -= velocidad * dt;
  }

  /**
   * Resuelve dónde cayó un cono.
   * @param {number} xCono
   * @returns {'perfecta'|'buena'|'errada'}
   */
  evaluarImpacto(xCono) {
    const d = Math.abs(xCono - this.x);
    if (d <= ENTREGA.radioPerfecta) return 'perfecta';
    if (d <= ENTREGA.radioBuena) return 'buena';
    return 'errada';
  }

  /** ¿Este cono cae lo bastante cerca como para contar contra este local? */
  enRango(xCono) {
    return Math.abs(xCono - this.x) <= ENTREGA.radioBuena;
  }

  /** Marca el local como atendido y le da el feedback visual. */
  marcar(resultado) {
    if (this.estado !== 'pendiente') return;
    this.estado = resultado;

    if (resultado === 'errada') return;

    const color = resultado === 'perfecta' ? COLOR.dorado : COLOR.verde;
    this.nombreTexto.setColor(color);

    // El toldo "respira" una vez: confirma el acierto sin tapar la pantalla.
    this.scene.tweens.add({
      targets: this.local,
      scaleY: 1.08,
      duration: 110,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  /** ¿Ya salió de pantalla por la izquierda? */
  afuera() {
    return this.x < -160;
  }
}
