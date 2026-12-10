import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { VISTA } from '../config/config.js';
import { T, DEPARTAMENTOS } from '../config/texts.js';
import {
  getRecord,
  getDepartamentos,
  getDesbloqueados,
  getConitos,
  getSonido,
  getTutorialVisto,
} from '../services/storage.js';
import { cuantasCompletas, POR_DIA } from '../services/misiones.js';
import { getSkinElegida } from '../services/skins.js';
import { audio } from '../services/audio.js';
import Boton, { botonTexto } from '../objects/Boton.js';
import { fondoNocturno } from '../objects/fondo.js';
import { mostrarCartel, ocultarCartel } from '../services/consentimiento.js';

export default class Menu extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    fondoNocturno(this, { piso: false, scrim: false });

    // Papá Noel festejando, bien grande: es el personaje de la campaña y
    // lo primero que tiene que reconocer la gente al abrir el link.
    const pn = this.add
      .image(w / 2 + 10, h * 0.52, 'pnFestejo')
      .setOrigin(0.5)
      .setDisplaySize(255 * 0.95, 420 * 0.95)
      .setDepth(5);

    this.tweens.add({
      targets: pn,
      y: pn.y - 14,
      duration: 1900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // La mochila equipada, flotando al lado. Es la forma más barata de
    // contar que las mochilas se cambian: se ve la tuya en la portada.
    const mochila = this.add
      .image(w / 2 - 112, h * 0.585, getSkinElegida().textura)
      .setOrigin(0.5)
      .setDisplaySize(66, 99)
      .setDepth(4)
      .setAngle(-8);

    this.tweens.add({
      targets: mochila,
      y: mochila.y - 18,
      angle: 4,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Título de campaña.
    //
    // Era un render de "Estas Fiestas". Ahora es texto con la tipografía
    // de marca: se lee igual, pesa cero y se cambia sin pedir un archivo.
    // El contorno azul es lo que lo despega del cielo celeste.
    // El título va **debajo** de la fila del engranaje y la nota, no en
    // una fracción de la altura. A 1150 px el 0,17 lo subía hasta los
    // iconos y el engranaje quedaba apoyado sobre la "o" de Grido.
    const tam = Math.min(74, (w - 80) / 7.4);
    const tituloY = Math.max(h * 0.17, 258);
    this.add
      .text(w / 2, tituloY, T.titulo, estilo(tam, COLOR.blanco, {
        align: 'center',
        stroke: COLOR.azul,
        strokeThickness: Math.round(tam * 0.13),
      }))
      .setOrigin(0.5)
      .setDepth(6);

    // La sonrisa de la marca, subrayando el título.
    const sonrisa = this.add.graphics().setDepth(6);
    sonrisa.lineStyle(Math.round(tam * 0.11), HEX.dorado, 1);
    sonrisa.beginPath();
    // El radio es chico a propósito: con uno grande el arco barría hacia
    // abajo y le pasaba por encima a la bajada.
    sonrisa.arc(
      w / 2, tituloY + tam * 0.04, tam * 0.78,
      Phaser.Math.DegToRad(32), Phaser.Math.DegToRad(148),
    );
    sonrisa.strokePath();

    this.add
      .text(w / 2, tituloY + 100, T.menuBajada, estilo(21, COLOR.blanco, {
        align: 'center',
        fontStyle: '400',
      }))
      .setOrigin(0.5)
      .setAlpha(0.9)
      .setDepth(6);

    // Botón principal.
    new Boton(this, w / 2, h * 0.73, T.menuJugar, () => this.empezar(), {
      ancho: 300,
      alto: 86,
      tamano: 36,
    }).setDepth(10);

    this.marcadores(w, h);
    this.botoneraSecundaria(w, h);

    // Consentimiento de medición. Se pregunta en la primera pantalla donde
    // la persona puede leer y decidir, y se saca al salir del menú para que
    // no quede flotando arriba de la partida. Si no contestó, vuelve a
    // aparecer la próxima vez que pase por acá.
    mostrarCartel({
      alVerPrivacidad: () => this.scene.start('Legales', { volverA: 'Menu', ir: 'privacidad' }),
    });
    this.events.once('shutdown', ocultarCartel);
  }

  /**
   * El primer toque del juego. Además de arrancar la partida, es acá donde
   * se desbloquea el audio: en móvil el navegador no deja crear el
   * AudioContext fuera de un gesto del usuario.
   */
  empezar() {
    audio.desbloquear();
    // La primera vez pasa por el tutorial; después va derecho a jugar.
    this.scene.start(getTutorialVisto() ? 'Game' : 'Tutorial', { volverA: 'Game' });
  }

  marcadores(w, h) {
    const record = getRecord();
    const visitados = new Set(getDepartamentos()).size;

    if (record > 0) {
      this.add
        .text(w / 2, h * 0.806, `${T.finRecord}: ${record}`, estilo(22, COLOR.dorado))
        .setOrigin(0.5)
        .setDepth(10);
    }

    this.add
      .text(
        w / 2,
        record > 0 ? h * 0.839 : h * 0.82,
        `${visitados} de ${DEPARTAMENTOS.length} departamentos · ${T.skinsConitos(getConitos())}`,
        estilo(17, COLOR.blanco, { fontStyle: '400' }),
      )
      .setOrigin(0.5)
      .setAlpha(0.75)
      .setDepth(10);
  }

  botoneraSecundaria(w, h) {
    // Sonido: un toque para silenciar, sin entrar a opciones. El estado
    // lo maneja el servicio de audio, que es el que lo persiste.
    const icono = this.add
      .text(w - 44, VISTA.techo + 10, getSonido() ? '♪' : '✕', estilo(30))
      .setOrigin(0.5)
      .setPadding(16, 16, 16, 16)
      .setDepth(12)
      .setInteractive({ useHandCursor: true });

    icono.on('pointerup', () => {
      audio.desbloquear();
      const sonando = audio.alternarMute();
      icono.setText(sonando ? '♪' : '✕');
    });

    // Opciones (accesibilidad) detrás de un engranaje: no es lo que la
    // mayoría viene a hacer, pero tiene que estar a un toque.
    const engranaje = this.add
      .text(w - 112, VISTA.techo + 10, '⚙', estilo(30))
      .setOrigin(0.5)
      .setPadding(16, 16, 16, 16)
      .setDepth(12)
      .setInteractive({ useHandCursor: true });

    engranaje.on('pointerup', () => this.scene.start('Opciones'));

    // Fila de secundarios. Las misiones muestran cuántas van completas,
    // que es el gancho para volver al día siguiente.
    const y = h * 0.9;
    const completas = cuantasCompletas();

    // "Practicar" sólo existe cuando hay algo que practicar, así la
    // primera partida no arranca con una puerta cerrada en el menú. Con
    // la cuarta entrada la fila se achica un punto de tipografía: en el
    // alto mínimo (1150) no entra de otra forma.
    const practicar = getDesbloqueados().length > 0;
    const xs = practicar ? [0.135, 0.378, 0.622, 0.865] : [0.21, 0.5, 0.79];
    const tam = practicar ? 17 : 19;

    botonTexto(this, w * xs[0], y, T.menuSkins, () => this.scene.start('Skins'), tam).setDepth(10);

    botonTexto(
      this,
      w * xs[1],
      y,
      completas > 0 ? `${T.menuMisiones} ${completas}/${POR_DIA}` : T.menuMisiones,
      () => this.scene.start('Misiones'),
      tam,
    ).setDepth(10);

    // El ranking se fue: Grido lo sacó cuando la partida pasó a ser la
    // vuelta al país. Comparar puntajes tenía sentido con partidas de 90
    // segundos equivalentes entre sí; con un recorrido de quince minutos
    // lo que importa es cuánto del país abasteciste, y eso ya lo cuenta
    // el mapa de la colección.
    botonTexto(this, w * xs[2], y, T.menuRecords, () => this.scene.start('Records'), tam)
      .setDepth(10);

    if (practicar) {
      botonTexto(this, w * xs[3], y, T.menuPracticar, () => this.scene.start('Practica'), tam)
        .setDepth(10);
    }

    // El tutorial dejó de estar acá: ahora vive en Opciones. Lo ve solo
    // quien lo busca, porque la primera partida ya lo muestra sola.
  }
}
