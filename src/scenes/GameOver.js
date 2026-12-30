import Phaser from 'phaser';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { CUPON, urlDelJuego } from '../config/config.js';
import { T, DEPARTAMENTOS } from '../config/texts.js';
import {
  guardarRecord,
  getRecord,
  sumarDepartamentos,
  getDepartamentos,
  sumarDesbloqueados,
  getUltimoDepto,
  setUltimoDepto,
  sumarConitos,
  getDepartamentoPropio,
  getCupon,
} from '../services/storage.js';
import { terminarPartida, hayBackend } from '../services/api.js';
import { registrarPartida } from '../services/misiones.js';
import { registrarPartida as registrarRecords } from '../services/records.js';
import { estaDesbloqueada } from '../services/skins.js';
import { audio } from '../services/audio.js';
import { evento, EVENTOS } from '../services/analitica.js';
import Boton, { botonTexto } from '../objects/Boton.js';
import MapaUruguay from '../objects/MapaUruguay.js';
import { fondoNocturno } from '../objects/fondo.js';
import { toast } from '../objects/toast.js';
import { dibujarStory, guardarOCompartir, copiar } from '../services/imagen.js';

const MOTIVOS = {
  vuelta: T.finVuelta,
  tiempo: T.finTiempo,
  // Partidas viejas guardadas antes del rediseño.
  choque: T.finChoque,
  derretido: T.finTiempo,
  amanecer: T.finTiempo,
};

/**
 * Una pose del personaje por cada final.
 *
 * Es el mismo dato que el título, contado otra vez sin texto: chocaste y
 * está mareado, te derretiste y está con anteojos de sol como diciendo
 * "ya fue", llegaste al amanecer y festeja. Son los renders oficiales de
 * Grido, sin retocar.
 */
const POSES = {
  vuelta: 'pnFestejo',
  tiempo: 'pnFestejo',
  choque: 'pnChoque',
  derretido: 'pnHot',
  amanecer: 'pnFestejo',
};

export default class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  /**
   * @param {{puntaje:number, motivo:string, entregas:number, perfectas:number,
   *          conitos:number, departamentos:string[], completos:string[],
   *          duracion:number, comboMax:number, powerups:number,
   *          desglose:{distancia:number, coleccion:number, entrega:number},
   *          gridos:number, practica:boolean, desde:string,
   *          deptoFinal:string}} datos
   */
  init(datos) {
    this.datos = datos;
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;
    const d = this.datos;

    // Una partida de práctica no deja rastro: no toca el récord, ni la
    // colección, ni los cucuruchos, ni las misiones, ni el ranking, ni el
    // cupón. Arranca por la mitad del recorrido, así que no es comparable
    // con una carrera entera — y el cupón, que es la pata comercial, se
    // podría farmear eligiendo el departamento más cómodo.
    this.practica = !!d.practica;

    // Persistimos antes de dibujar, así lo que se muestra ya es lo guardado.
    // El orden importa: los 19 departamentos se chequean después de sumar
    // los de esta partida, si no el logro se vería una partida tarde.
    const antesLos19 = estaDesbloqueada('celeste');
    // El mapa pinta los departamentos **abastecidos enteros**, no los
    // sobrevolados: es lo que pide el punto 8 del documento de Grido y es
    // lo que hace que completar el mapa signifique algo. Los sobrevolados
    // (`d.departamentos`) siguen siendo los que cuentan para el resumen
    // de la partida y para el texto de compartir.
    const completos = d.completos ?? [];

    let esRecord = false;
    let todosLosDeptos = getDepartamentos();
    let misiones = { completadas: [], conitosGanados: 0 };
    let logros = { records: [], medallas: [], conitosGanados: 0 };

    if (!this.practica) {
      esRecord = guardarRecord(d.puntaje);
      todosLosDeptos = sumarDepartamentos(completos);
      // Los sobrevolados son los que habilitan la práctica: llegar
      // desbloquea, abastecer pinta el mapa.
      sumarDesbloqueados(d.departamentos);
      setUltimoDepto(d.deptoFinal);
      if (d.conitos > 0) sumarConitos(d.conitos);

      // Las misiones se evalúan con el resumen de la partida y pagan sus
      // conitos ahí mismo.
      misiones = registrarPartida({
        perfectas: d.perfectas,
        entregas: d.entregas,
        departamentos: d.departamentos.length,
        comboMax: d.comboMax ?? 1,
        conitos: d.conitos,
        puntaje: d.puntaje,
        powerups: d.powerups ?? 0,
        duracion: d.duracion,
        // Las métricas nuevas de la prioridad Baja.
        sinDanio: d.sinDanio ?? 0,
        helados: d.helados ?? 0,
        tabla: d.tabla ?? 0,
        gridos: d.gridos ?? 0,
        deptosCompletos: d.deptosCompletos ?? completos.length,
        vehiculos: d.vehiculos ?? 0,
        estrellas: d.estrellas ?? 0,
        palitos: d.palitos ?? 0,
      });

      // Récords personales y medallas. Va **después** de las misiones a
      // propósito: las dos cosas pagan cucuruchos, y así el total que se
      // muestra abajo ya incluye los dos pagos.
      logros = registrarRecords(d);
    }

    const logroNuevo = !this.practica && !antesLos19 && estaDesbloqueada('celeste');

    if (!this.practica) this.medir(d, misiones, esRecord);

    fondoNocturno(this, { estrellas: 40, piso: false });

    this.encabezado(w, h, d, esRecord);
    this.estadisticas(w, h, d);

    // --- mapa de la colección ---
    // El mapa se agrega solo a la escena en su constructor; acá sólo hay
    // que decirle en qué capa va.
    const anchoMapa = Math.min(300, w * 0.42);
    new MapaUruguay(this, w / 2, h * 0.49, anchoMapa, todosLosDeptos, completos)
      .setDepth(9);

    this.personaje(w, h, d.motivo);

    const filas = this.filasDeAbajo(h);

    if (this.practica) this.avisoDePractica(w, h);
    else {
      this.recompensas(w, filas.premios, d, misiones, logros);
      this.bloqueCupon(w, h, d, filas.cupon);
    }

    // --- botones ---
    this.botonera(w, filas.botones);

    botonTexto(this, w * 0.2, filas.pie, T.finMenu, () => this.scene.start('Menu'), 20).setDepth(10);

    this.botonCompartir = botonTexto(this, w * 0.5, filas.pie, T.finCompartir, () => this.compartir(), 20)
      .setDepth(10);

    botonTexto(this, w * 0.8, filas.pie, T.menuRecords, () => {
      this.scene.pause();
      this.scene.launch('Records', { encima: true });
    }, 20).setDepth(10);

    // Línea de la vuelta: cuántos locales quedaron sin abastecer.
    //
    // Va acá arriba, pegada a las tres cifras de la partida, porque es
    // una cifra más de la partida. Estaba en 0,747 de la altura, que es
    // donde vivía la línea del ranking, y a 1150 px le caía justo encima
    // del botón del cupón: no se pisaban las zonas táctiles —este texto
    // no es tocable— así que el sondeo no la veía, pero en pantalla era
    // un renglón celeste atravesando el botón.
    this.lineaRanking = this.add
      .text(w / 2, h * 0.355, '', estilo(16, COLOR.celeste, { align: 'center' }))
      .setOrigin(0.5)
      .setDepth(10);

    if (d.perdidas > 0) {
      this.lineaRanking.setText(T.finPerdidas(d.perdidas));
    }

    // `enviarPartida` ya corta solo sin token, y una práctica nunca pide
    // uno: el backend no se entera de que existió.
    this.enviarPartida(d);

    if (logroNuevo) this.celebrarLogro(w, h);
    else if (misiones.completadas.length > 0) audio.sfx('logro');
  }

  /**
   * Repetir.
   *
   * Una práctica se repite desde donde **arrancó**, no desde donde
   * terminó: si practicaste Maldonado y moriste en Rocha, volver a
   * empezar en Rocha te deja sin forma de volver a practicar Maldonado.
   */
  deNuevo() {
    if (this.practica) {
      this.scene.start('Game', {
        practica: true,
        desde: this.datos.desde || this.datos.deptoFinal,
      });
      return;
    }
    // Explícito: ver el comentario de `Game.init` sobre por qué un
    // `scene.start('Game')` pelado hereda los datos de la partida anterior.
    this.scene.start('Game', { practica: false, desde: '' });
  }

  /**
   * El botón de volver a jugar y, si hay dónde, el "seguir desde acá"
   * que pide el punto 8.
   *
   * Los dos van **en la misma fila** y no uno debajo del otro. En el alto
   * mínimo que soporta el juego (1150 px lógicos) entre el botón grande y
   * la fila de pestañas de abajo no quedan ni veinte píxeles: una tercera
   * fila ahí se superpone con las dos.
   *
   * El atajo no aparece en una práctica (ya estás practicando) ni cuando
   * quedaste en Montevideo, que es donde arranca cualquier carrera: sería
   * un botón que no hace nada.
   */
  /**
   * Las tres filas del tercio de abajo: cupón, botones grandes y pie.
   *
   * Van separadas por una distancia **en píxeles** y no por fracciones de
   * la altura. Con fracciones las tres se juntaban al achicarse la
   * pantalla, y como `Boton` agrega 32 px de zona sensible alrededor del
   * dibujo, a 1150 px las zonas se pisaban aunque los botones se vieran
   * separados: el dedo apuntaba a JUGAR DE NUEVO y a veces compartía.
   *
   * Las distancias salen de las zonas sensibles, no de los dibujos:
   * 56 + 54 + aire entre el cupón y los botones, 56 + 25 + aire entre los
   * botones y el pie.
   *
   * @param {number} h
   */
  filasDeAbajo(h) {
    const pie = Math.min(h - 65, h * 0.945);
    const cupon = pie - 223;
    // La línea del logro también es táctil —lleva a Récords— así que
    // entra en la misma cuenta que los botones. Estaba puesta en una
    // fracción de la altura y a 1150 px le caía adentro del botón del
    // cupón: se veían separados y compartían píxeles.
    return { pie, botones: pie - 97, cupon, premios: cupon - 110 };
  }

  botonera(w, y) {
    const depto = this.practica ? '' : this.datos.deptoFinal || getUltimoDepto();
    const hayAtajo = !!depto && depto !== 'Montevideo';

    if (!hayAtajo) {
      new Boton(this, w / 2, y, T.finDeNuevo, () => this.deNuevo(), {
        ancho: 300,
        alto: 80,
        tamano: 30,
      }).setDepth(10);
      return;
    }

    // El hueco entre los dos tiene que ser mayor que los 32 px de margen
    // sensible que Boton agrega alrededor: si no, las zonas táctiles se
    // pisan en el medio y un dedo que apunta a JUGAR DE NUEVO arranca una
    // práctica, que no cuenta para nada.
    //
    // Con 0,43 el comentario decía 50 px de aire y medidos eran 18, y
    // además las zonas llegaban a 11 px de cada borde de la pantalla.
    // Con 0,40 quedan 40 px en el medio y 20 contra cada borde.
    const ancho = w * 0.40;

    new Boton(this, w * 0.25, y, T.finDeNuevo, () => this.deNuevo(), {
      ancho,
      alto: 80,
      tamano: 23,
    }).setDepth(10);

    // El atajo va en blanco: es la acción secundaria, y el dorado tiene
    // que seguir siendo el "jugar otra vez" que cuenta para el cupón.
    new Boton(
      this,
      w * 0.75,
      y,
      T.practicaSeguir(depto),
      () => this.scene.start('Game', { practica: true, desde: depto }),
      { ancho, alto: 80, tamano: 18, fondo: COLOR.blanco },
    ).setDepth(10);
  }

  /** Cartel de "esto no contó", en el lugar donde iría el cupón. */
  avisoDePractica(w, h) {
    this.add
      .text(w / 2, h * 0.79, T.finPractica, estilo(17, COLOR.dorado, {
        fontStyle: '400',
        align: 'center',
        wordWrap: { width: w - 110 },
      }))
      .setOrigin(0.5)
      .setAlpha(0.85)
      .setDepth(10);
  }

  /**
   * Eventos de medición del fin de partida.
   *
   * `game_over` lleva lo que de verdad sirve para leer la campaña: puntaje,
   * cuánto duró, cuántos departamentos y por qué terminó. Con el motivo se
   * puede ver si la gente muere por choque (dificultad) o por derretido
   * (no entiende la mecánica), que es la diferencia entre bajar obstáculos
   * y arreglar el tutorial.
   *
   * `coupon_unlocked` se dispara con el puntaje, no con el vale del
   * servidor: lo que queremos medir es cuánta gente **llega** al umbral.
   * Si el backend se cae, el embudo tiene que seguir mostrando que la
   * persona lo había alcanzado.
   */
  medir(d, misiones, esRecord) {
    evento(EVENTOS.finPartida, {
      puntaje: d.puntaje,
      duracion: d.duracion,
      entregas: d.entregas,
      perfectas: d.perfectas,
      departamentos: d.departamentos.length,
      motivo: d.motivo,
      record: esRecord,
    });

    misiones.completadas.forEach((m) => {
      evento(EVENTOS.misionCumplida, { mision: m.id ?? m.texto });
    });

    if (d.entregas >= CUPON.sucursales && !getCupon()) {
      evento(EVENTOS.cuponDesbloqueado, { entregas: d.entregas });
    }
  }

  /**
   * Cierra la partida contra el backend.
   *
   * Es lo último que hace la escena y no bloquea nada: la pantalla ya está
   * dibujada y completa antes de que esto conteste. Si el servidor no está
   * o tarda, lo único que no aparece es el puesto en el ranking y el botón
   * del cupón; el resultado de la partida se ve igual.
   *
   * El `vale` que devuelve es lo que después habilita el cupón. Viene
   * firmado por el servidor con el puntaje adentro, así que el formulario
   * no puede inventar que sacó más puntos de los que sacó.
   */
  async enviarPartida(d) {
    if (!hayBackend() || !d.token) return;

    const r = await terminarPartida({
      token: d.token,
      puntaje: d.puntaje,
      duracion: d.duracion,
      entregas: d.entregas,
      perfectas: d.perfectas,
      departamentos: d.departamentos.length,
      // El apodo se fue con el ranking. El departamento sigue, porque
      // Grido lo quiere para saber de dónde salen los cupones.
      departamento: getDepartamentoPropio(),
    });

    // La escena pudo haber cambiado mientras esperábamos.
    if (!this.scene.isActive()) return;

    if (r.ok && r.vale) {
      this.vale = r.vale;
      this.habilitarCupon();
    }
  }

  /**
   * Compartir el resultado.
   *
   * Arma una imagen 9:16 y la pasa por la cadena compartir → descargar →
   * abrir, según lo que soporte el navegador. En los webviews de Instagram
   * y Facebook `navigator.share` con archivos no existe, así que el camino
   * real para mucha gente va a ser la descarga: por eso el aviso dice qué
   * pasó en cada caso en vez de dar por hecho que se compartió.
   *
   * Las imágenes salen del gestor de texturas de Phaser, que ya las tiene
   * cargadas: armar la historia no baja un byte de red.
   */
  async compartir() {
    if (this.compartiendo) return;
    this.compartiendo = true;

    const d = this.datos;
    const url = urlDelJuego();
    const texto = T.compartirTexto(d.puntaje, d.departamentos.length);

    toast(this, T.compartirPreparando, { ms: 1400 });

    const imagen = (clave) => {
      try {
        return this.textures.exists(clave) ? this.textures.get(clave).getSourceImage() : null;
      } catch {
        return null;
      }
    };

    let blob = null;
    try {
      blob = await dibujarStory({
        puntaje: d.puntaje,
        departamentos: d.departamentos.length,
        entregas: d.entregas,
        url,
        // El título y la guirnalda eran imágenes de la campaña de
        // Navidad. La guirnalda no se reemplaza —era adorno— y el
        // título lo escribe `dibujarStory` con la tipografía de marca.
        personaje: imagen('pnFestejo'),
      });
    } catch {
      blob = null;
    }

    if (!this.scene.isActive()) return;

    // Sin imagen todavía se puede compartir: el link y el texto solos son
    // mejor que un error.
    if (!blob) {
      const copiado = await copiar(`${texto} ${url}`);
      if (this.scene.isActive()) {
        toast(this, copiado ? T.compartirLinkCopiado : T.compartirError);
      }
      this.compartiendo = false;
      return;
    }

    const resultado = await guardarOCompartir(
      blob,
      `grido-navidad-${d.puntaje}.png`,
      `${texto} ${url}`,
    );

    evento(EVENTOS.compartir, { como: resultado, puntaje: d.puntaje });

    if (this.scene.isActive()) {
      // Para 'mostrado' no va aviso: la capa con la imagen ya trae el suyo
      // y dos carteles encimados es peor que ninguno.
      if (resultado === 'descargado') toast(this, T.compartirGuardada);
      else if (resultado === 'fallo') toast(this, T.compartirError);
    }

    this.compartiendo = false;
  }

  /** Cambia el cartel dorado por un botón que lleva al formulario. */
  habilitarCupon() {
    this.botonCupon?.setActivo(true);
    this.notaCupon?.setText('');
  }

  /**
   * El personaje, al costado del mapa.
   *
   * Va chico y a la derecha: la información de la partida manda, esto es
   * el remate. En pantallas angostas el mapa ya ocupa el 42% del ancho,
   * así que la pose entra justa — por eso el alto está atado al ancho y no
   * es un número fijo.
   */
  personaje(w, h, motivo) {
    const clave = POSES[motivo] ?? 'pnFestejo';
    // La proporción sale del dibujo y no de un número fijo: las cuatro
    // poses tienen formas distintas, y la de choque es apaisada porque
    // el repartidor se está cayendo. Se limitan el alto y el ancho, así
    // ninguna se sale del borde ni le pasa por encima al mapa.
    const fuente = this.textures.get(clave).getSourceImage();
    const escala = Math.min(
      Math.min(200, w * 0.27) / fuente.height,
      w * 0.3 / fuente.width,
    );
    const pn = this.add
      .image(w * 0.845, h * 0.47, clave)
      .setOrigin(0.5)
      .setDisplaySize(fuente.width * escala, fuente.height * escala)
      .setDepth(8)
      .setAlpha(0);

    // Entra flotando, con un respiro después del contador del puntaje.
    this.tweens.add({ targets: pn, alpha: 1, duration: 380, delay: 420 });
    this.tweens.add({
      targets: pn,
      y: pn.y - 10,
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  encabezado(w, h, d, esRecord) {
    this.add
      .text(w / 2, h * 0.085, MOTIVOS[d.motivo] ?? T.finTiempo, estilo(26, COLOR.blanco, {
        fontStyle: '400',
      }))
      .setOrigin(0.5)
      .setAlpha(0.85)
      .setDepth(10);

    const puntaje = this.add
      .text(w / 2, h * 0.155, '0', estilo(78, COLOR.dorado))
      .setOrigin(0.5)
      .setDepth(10);

    // Contador animado: el número subiendo da una pequeña recompensa.
    this.tweens.addCounter({
      from: 0,
      to: d.puntaje,
      duration: 700,
      ease: 'Cubic.easeOut',
      onUpdate: (tw) => puntaje.setText(String(Math.round(tw.getValue()))),
    });

    this.add
      .text(w / 2, h * 0.198, T.finPuntaje.toUpperCase(), estilo(14, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setAlpha(0.6)
      .setDepth(10);

    if (esRecord) {
      const r = this.add
        .text(w / 2, h * 0.232, T.finRecordNuevo, estilo(24, COLOR.verde))
        .setOrigin(0.5)
        .setDepth(10);
      this.tweens.add({ targets: r, scale: 1.12, duration: 520, yoyo: true, repeat: -1 });
    } else {
      this.add
        .text(w / 2, h * 0.232, `${T.finRecord}: ${getRecord()}`, estilo(20, COLOR.blanco, {
          fontStyle: '400',
        }))
        .setOrigin(0.5)
        .setAlpha(0.7)
        .setDepth(10);
    }
  }

  estadisticas(w, h, d) {
    this.desglosePuntaje(w, h, d);

    const y = h * 0.295;
    const filas = [
      [String(d.entregas), 'entregas'],
      [String(d.perfectas), 'perfectas'],
      [`x${d.comboMax ?? 1}`, 'combo'],
    ];

    filas.forEach(([valor, etiqueta], i) => {
      const x = w * (0.22 + i * 0.28);
      this.add.text(x, y, valor, estilo(34)).setOrigin(0.5).setDepth(10);
      this.add
        .text(x, y + 30, etiqueta.toUpperCase(), estilo(13, COLOR.blanco, { fontStyle: '400' }))
        .setOrigin(0.5)
        .setAlpha(0.6)
        .setDepth(10);
    });
  }

  /**
   * De dónde salió el puntaje, como pide el punto 10 del documento.
   *
   * Va en una sola línea chica debajo del número grande: no es para
   * estudiarlo, es para que el jugador entienda de un vistazo que
   * entregar paga mucho más que volar, y que la próxima vez convenga
   * desviarse a una sucursal en vez de esquivarla.
   */
  desglosePuntaje(w, h, d) {
    const g = d.desglose;
    if (!g) return;

    const partes = [
      `${g.entrega} ${T.puntosEntrega.toLowerCase()}`,
      `${g.coleccion} ${T.puntosColeccion.toLowerCase()}`,
      `${g.distancia} ${T.puntosDistancia.toLowerCase()}`,
    ];

    this.add
      .text(w / 2, h * 0.258, partes.join('   ·   '), estilo(13, COLOR.blanco, {
        fontStyle: '400',
      }))
      .setOrigin(0.5)
      .setAlpha(0.55)
      .setDepth(10);
  }

  /**
   * Lo que te llevás de la partida: conitos (los juntados más los que
   * pagaron las misiones) y las misiones que se completaron.
   *
   * La colección de departamentos no se repite acá: ya la dice el
   * contador que el propio mapa dibuja justo arriba.
   */
  recompensas(w, y, d, misiones, logros) {
    const total = d.conitos + misiones.conitosGanados + logros.conitosGanados;
    this.add
      .text(w / 2, y, T.finConitos(total), estilo(22, COLOR.dorado))
      .setOrigin(0.5)
      .setDepth(10);

    // Una sola línea para las dos cosas. Si se ganó una medalla, gana
    // ella: una misión diaria vuelve mañana, una medalla es para siempre
    // y es lo que el jugador va a querer leer.
    const linea = this.lineaDeLogro(misiones, logros);
    if (!linea) return;

    const texto = this.add
      .text(w / 2, y + 27, linea.texto, estilo(15, linea.color, {
        fontStyle: '400',
        align: 'center',
        wordWrap: { width: w - 100 },
      }))
      .setOrigin(0.5)
      .setDepth(10);

    // La línea lleva a Récords y medallas. Sin esto, la única puerta a
    // esa pantalla es un enlace adentro de Misiones, y el momento en que
    // al jugador le importa es justo este: cuando le acaban de decir que
    // superó una marca.
    texto.setInteractive({ useHandCursor: true }).on('pointerup', () => {
      // Como capa y no con `start`: el fin de partida tiene el cupón, y
      // volver a montarlo después volvería a contar la partida.
      this.scene.pause();
      this.scene.launch('Records', { encima: true });
    });
  }

  /**
   * Qué contar debajo de los cucuruchos, en orden de importancia.
   * @returns {{texto:string, color:string}|null}
   */
  lineaDeLogro(misiones, logros) {
    const medallas = logros.medallas ?? [];
    if (medallas.length === 1) {
      return { texto: T.medallaNueva(medallas[0].nombre), color: COLOR.dorado };
    }
    if (medallas.length > 1) {
      return { texto: T.medallasNuevas(medallas.length), color: COLOR.dorado };
    }

    if (misiones.completadas.length === 1) {
      return {
        texto: `${T.misionCumplida} ${misiones.completadas[0].texto}`,
        color: COLOR.verde,
      };
    }
    if (misiones.completadas.length > 1) {
      return {
        texto: `${misiones.completadas.length} misiones cumplidas`,
        color: COLOR.verde,
      };
    }

    // Sin medallas ni misiones, un récord personal superado también es
    // algo que contar: es la razón de existir de la pantalla de récords.
    const records = logros.records ?? [];
    if (records.length > 0) {
      return { texto: T.recordNuevoPersonal(records.length), color: COLOR.celeste };
    }

    return null;
  }

  /** Cartel del logro de los 19 departamentos. Pasa una sola vez por jugador. */
  /**
   * El cierre del punto 12 del documento de Grido.
   *
   * "Al completar los 19 departamentos, iluminar el mapa con los colores
   * de Grido y mostrar a Papá Noel sobrevolando Uruguay en su camion,
   * junto con los resultados."
   *
   * Es el único momento del juego que frena todo para mirar: se gana una
   * sola vez, así que vale la pena que dure unos segundos y que el botón
   * para cerrarlo tarde en aparecer. Si estuviera desde el principio, la
   * mitad de la gente lo cierra antes de leer.
   */
  celebrarLogro(w, h) {
    audio.sfx('logro');

    const c = this.add.container(0, 0).setDepth(150);

    // Casi opaco: el cierre tapa los resultados mientras dura, y los
    // resultados quedan abajo esperando a que lo cierres. Con 0.9 se
    // leían los botones y el puntaje a través, y el momento se perdía
    // entre el ruido de la pantalla que hay detrás.
    const velo = this.add
      .rectangle(0, 0, w, h, 0x06022a, 0.97)
      .setOrigin(0)
      .setInteractive();
    c.add(velo);

    const titulo = this.add
      .text(w / 2, h * 0.17, T.cierreTitulo, estilo(44, COLOR.dorado, { align: 'center' }))
      .setOrigin(0.5);
    c.add(titulo);

    // --- el mapa, con los 19 prendidos ---
    // El mapa manda, pero no tanto como para pisar el texto: a w*0.58
    // el contador de "19 de 19" que dibuja MapaUruguay debajo quedaba
    // encima del mensaje.
    const mapa = new MapaUruguay(this, w / 2, h * 0.45, w * 0.5, [...DEPARTAMENTOS], []);
    c.add(mapa);
    this.iluminarMapa(mapa);

    // --- Papá Noel sobrevolando ---
    this.sobrevuelo(c, w, h);

    const texto = this.add
      .text(w / 2, h * 0.71, T.cierreTexto, estilo(20, COLOR.blanco, {
        fontStyle: '400',
        align: 'center',
        wordWrap: { width: w - 110 },
      }))
      .setOrigin(0.5);
    c.add(texto);

    // El premio sigue siendo la mochila celeste: el cierre es el momento,
    // pero algo tiene que quedar después del momento.
    const premio = this.add
      .text(w / 2, h * 0.785, T.logroLos19Premio, estilo(18, COLOR.dorado, { align: 'center' }))
      .setOrigin(0.5);
    c.add(premio);

    const mochila = this.add.image(w / 2, h * 0.845, 'mochilaCeleste').setDisplaySize(64, 96);
    c.add(mochila);
    this.tweens.add({
      targets: mochila,
      angle: 6,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // El botón entra tarde y con fade: que no se pueda cerrar sin ver.
    const cerrar = new Boton(this, w / 2, h * 0.945, T.tutEmpezar, () => c.destroy(), {
      ancho: 220,
      alto: 64,
      tamano: 26,
    }).setAlpha(0);
    c.add(cerrar);
    this.tweens.add({ targets: cerrar, alpha: 1, duration: 500, delay: 2600 });

    // Entrada: el título y el mapa aparecen, no están.
    [titulo, texto, premio, mochila].forEach((o, i) => {
      o.setAlpha(0);
      this.tweens.add({ targets: o, alpha: 1, duration: 420, delay: 180 + i * 260 });
    });
    mapa.setScale(0.85).setAlpha(0);
    this.tweens.add({
      targets: mapa,
      scale: 1,
      alpha: 1,
      duration: 620,
      delay: 320,
      ease: 'Back.easeOut',
    });
  }

  /**
   * Los 19 puntos del mapa encendiéndose con los colores de Grido, como
   * una guirnalda: cada uno toma el color siguiente de la paleta y el
   * patrón corre. Un parpadeo todos juntos se vería como un error.
   *
   * @param {MapaUruguay} mapa
   */
  iluminarMapa(mapa) {
    const PALETA = [HEX.rojo, HEX.dorado, HEX.celeste, HEX.verde, HEX.blanco];
    let paso = 0;

    const pintar = () => {
      mapa.marcadores.forEach((m, i) => {
        m.setFillStyle(PALETA[(i + paso) % PALETA.length], 1);
      });
      paso += 1;
    };

    pintar();
    // El evento se va con la escena, así que no hace falta limpiarlo a mano.
    this.time.addEvent({ delay: 420, loop: true, callback: pintar });
  }

  /**
   * Papá Noel cruzando por encima del mapa, en loop.
   *
   * Va de derecha a izquierda —el camion mira a la derecha, así que
   * invertido parece que vuela hacia atrás— y sube y baja un poco para
   * que no parezca una calcomanía corriendo.
   *
   * @param {Phaser.GameObjects.Container} c
   */
  sobrevuelo(c, w, h) {
    const y = h * 0.295;

    const camion = this.add.image(-140, y, 'tex-veh-camion').setDisplaySize(190, 120);
    c.add(camion);

    this.tweens.add({
      targets: camion,
      x: w + 140,
      duration: 5200,
      repeat: -1,
      delay: 700,
      repeatDelay: 900,
      ease: 'Sine.easeInOut',
    });

    this.tweens.add({
      targets: camion,
      y: y - 26,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Estelita de polvo de nieve detrás.
    const brillos = this.add.particles(0, 0, 'tex-brillo', {
      follow: camion,
      followOffset: { x: -70, y: 10 },
      lifespan: 900,
      speedX: { min: -70, max: -20 },
      speedY: { min: -18, max: 18 },
      scale: { start: 0.42, end: 0 },
      alpha: { start: 0.9, end: 0 },
      frequency: 90,
      blendMode: 'ADD',
    });
    c.add(brillos);
  }

  /**
   * Bloque del cupón.
   *
   * Tres estados posibles:
   *   - ya tiene cupón   → botón para volver a verlo, sin pedir nada;
   *   - llegó al puntaje → cartel dorado y botón, que se habilita recién
   *                        cuando el servidor devuelve el vale firmado;
   *   - no llegó         → cuánto le falta.
   *
   * El botón arranca apagado a propósito. Mostrarlo habilitado antes de
   * tener el vale sería prometer algo que todavía no sabemos si el servidor
   * va a dar, y el cupón es lo único de este juego que vale plata.
   */
  bloqueCupon(w, h, d, y) {
    const miCupon = getCupon();

    if (miCupon) {
      new Boton(this, w / 2, y, T.cuponVerMio, () => this.irAlCupon(), {
        ancho: w - 140,
        alto: 76,
        tamano: 26,
      }).setDepth(10);
      return;
    }

    if (d.entregas < CUPON.sucursales) {
      this.add
        .text(w / 2, y, T.cuponFalta(CUPON.sucursales - d.entregas), estilo(18, COLOR.blanco, {
          fontStyle: '400',
          align: 'center',
          wordWrap: { width: w - 110 },
        }))
        .setOrigin(0.5)
        .setAlpha(0.8)
        .setDepth(10);
      return;
    }

    this.add
      .text(w / 2, y - 52, T.cuponGanaste, estilo(24, COLOR.dorado, { align: 'center' }))
      .setOrigin(0.5)
      .setDepth(10);

    this.botonCupon = new Boton(this, w / 2, y, T.cuponQuiero, () => this.irAlCupon(), {
      ancho: w - 140,
      alto: 76,
      tamano: 27,
    });
    this.botonCupon.setDepth(10).setActivo(false);

    this.notaCupon = this.add
      .text(w / 2, y + 50, hayBackend() ? T.formEnviando : T.formErrSinBackend, estilo(13, COLOR.blanco, {
        fontStyle: '400',
        align: 'center',
        wordWrap: { width: w - 120 },
      }))
      .setOrigin(0.5)
      .setAlpha(0.6)
      .setDepth(10);
  }

  irAlCupon() {
    this.scene.start('Cupon', {
      vale: this.vale ?? '',
      puntaje: this.datos.puntaje,
      volverA: 'Menu',
    });
  }
}
