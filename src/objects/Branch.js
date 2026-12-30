import Phaser from 'phaser';
import { ENTREGA, VISTA } from '../config/config.js';
import { COLOR, estilo } from '../config/brand.js';

/**
 * Alto del buzón en píxeles lógicos.
 *
 * El asset viene a 2x (380×492) para que no se vea blando en pantallas con
 * DPR 2; acá se lo baja al tamaño real de juego. Si cambia el recorte en
 * `scripts/build_assets.py`, hay que actualizar la proporción de abajo.
 */
// +50% sobre los 246 originales, a pedido de Grido: la sucursal es el
// objetivo del juego y tenía que leerse de lejos. Las zonas de entrega
// de `config.js` se agrandaron en la misma proporción, así que apuntar
// cuesta lo mismo que antes: lo que cambia es que ahora se ve.
const ALTO_LOCAL = 369;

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

    // La heladería Grido. La puerta está centrada en X y ahí es donde cae
    // la zona de entrega perfecta: el jugador apunta exactamente a lo que
    // ve. El 380/465 es la proporción del dibujo: si llega uno nuevo con
    // otra forma, es el único número que hay que mover.
    const local = scene.add
      .image(0, 0, 'sucursal')
      .setOrigin(0.5, 1)
      .setDisplaySize(ALTO_LOCAL * (380 / 465), ALTO_LOCAL);
    this.local = local;

    // Cartel con el nombre del barrio, arriba del buzón.
    const nombre = scene.add
      .text(0, -ALTO_LOCAL - 14, sucursal.nombre, estilo(22, COLOR.blanco))
      .setOrigin(0.5, 1);

    const fondoCartel = scene.add
      .rectangle(0, -ALTO_LOCAL - 10, nombre.width + 28, 34, 0x000000, 0.45)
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

    // El buzón se achata y rebota, como si el cono le hubiera caído
    // adentro. Confirma el acierto sin tapar la pantalla.
    const altoBase = this.local.displayHeight;
    this.scene.tweens.chain({
      targets: this.local,
      tweens: [
        { displayHeight: altoBase * 0.93, duration: 90, ease: 'Quad.easeOut' },
        { displayHeight: altoBase * 1.04, duration: 110, ease: 'Back.easeOut' },
        { displayHeight: altoBase, duration: 140, ease: 'Quad.easeOut' },
      ],
    });

    // Y una tapita de luz en la ranura, para que se vea dónde entró.
    if (resultado === 'perfecta') this.destelloRanura();
  }

  /** Fogonazo en la boca del buzón cuando la entrega fue perfecta. */
  destelloRanura() {
    const luz = this.scene.add
      .image(0, -ALTO_LOCAL + 18, 'tex-brillo')
      .setDisplaySize(150, 90)
      .setTint(0xffd12e)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.add(luz);

    this.scene.tweens.add({
      targets: luz,
      alpha: 0,
      scaleX: 1.6,
      scaleY: 1.6,
      duration: 420,
      ease: 'Quad.easeOut',
      onComplete: () => luz.destroy(),
    });
  }

  /** ¿Ya salió de pantalla por la izquierda? */
  afuera() {
    return this.x < -160;
  }
}
