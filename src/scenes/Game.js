import Phaser from 'phaser';

import {
  CALOR,
  CHOQUE,
  CONOS,
  DEPARTAMENTO,
  ENTREGA,
  ESPACIO,
  FUEGOS,
  LANZAMIENTO,
  PARTIDA,
  PUNTOS,
  SCROLL,
  SPAWN,
  VISTA,
} from '../config/config.js';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { T, slugDepartamento } from '../config/texts.js';
import { armarRecorrido } from '../services/sucursales.js';
import { audio } from '../services/audio.js';
import { evento, EVENTOS } from '../services/analitica.js';
import {
  getEfectosReducidos,
  vibrar,
  contarPartida,
  getDepartamentos,
} from '../services/storage.js';
import { getSkinElegida } from '../services/skins.js';
import { iniciarPartida } from '../services/api.js';
import {
  VEHICULOS,
  IDS_VEHICULO,
  GRACIA_TRAS_PERDER,
  RADIO_LIMPIEZA,
  RADIO_ONDA,
  IMAN,
  CADA_REGALO,
} from '../config/vehiculos.js';

import Player from '../objects/Player.js';
import Cone from '../objects/Cone.js';
import Branch from '../objects/Branch.js';
import Obstacle, {
  TIPOS,
  tiposDisponibles,
  elegirTipo,
  AVISO_RAPIDO,
} from '../objects/Obstacle.js';
import Pickup, { COLECCIONABLES, LETRAS_GRIDO } from '../objects/Pickup.js';
import Regalo from '../objects/Regalo.js';
import Firework from '../objects/Firework.js';
import Hud from '../objects/Hud.js';

/** Interpola linealmente entre dos valores según el avance de la partida. */
function rampa(desde, hasta, segundos, duracion) {
  const t = Phaser.Math.Clamp(segundos / duracion, 0, 1);
  return desde + (hasta - desde) * t;
}

export default class Game extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  /**
   * Modo práctica (punto 8: "permitir repetir departamentos desbloqueados").
   *
   * Una partida de práctica arranca en el departamento que el jugador
   * eligió y **no cuenta para nada**: ni récord, ni ranking, ni cupón, ni
   * misiones, ni cucuruchos. Es a propósito. Si contara, el ranking
   * dejaría de comparar partidas equivalentes — alguien que arranca en el
   * departamento 15 ya viene con medio recorrido hecho — y el cupón, que
   * es la pata comercial de todo esto, se podría farmear eligiendo el
   * departamento más fácil. Practicar sirve para aprender un tramo, no
   * para puntuar.
   *
   * @param {{practica?:boolean, desde?:string}} [datos]
   */
  init(datos) {
    this.practica = !!datos?.practica;
    this.desde = typeof datos?.desde === 'string' ? datos.desde : '';

    // Phaser **no** limpia los datos de la escena: `scene.start('Game')`
    // sin argumentos reusa los de la vez anterior. Sin esta línea, salir
    // de una práctica y darle a JUGAR arrancaba otra práctica, y el
    // jugador no tenía forma de volver a una carrera que cuente.
    this.scene.settings.data = {};
  }

  create() {
    this.ancho = this.scale.width;
    this.alto = this.scale.height;
    this.suelo = this.alto - VISTA.margenSuelo;

    // --- estado de la partida ---
    this.tiempo = 0;
    this.velocidad = SCROLL.inicial;
    this.calor = CALOR.inicial;
    this.puntaje = 0;
    /**
     * Puntaje separado por origen, que es lo que pide el punto 10:
     * "diferenciar puntuación por distancia, coleccionables y entregas".
     * La suma de los tres es `this.puntaje`.
     */
    this.puntosDistancia = 0;
    this.puntosColeccion = 0;
    this.puntosEntrega = 0;
    /** Píxeles recorridos. Puntúa de a poco (ver PUNTOS.porCienPx). */
    this.distancia = 0;
    /** Letras de GRIDO juntadas en esta partida, en orden. */
    this.letras = [];
    /** Cuántas veces se completó GRIDO (se puede más de una vez). */
    this.gridos = 0;

    // --- métricas de misiones, récords y medallas ---
    /** Entregas seguidas sin chocar, y la mejor racha de la partida. */
    this.sinDanio = 0;
    this.mejorSinDanio = 0;
    /** Metros recorridos (100 px = 1 metro, para que el número sea legible). */
    this.metros = 0;
    /** Transformaciones distintas usadas en la partida. */
    this.vehiculosUsados = new Set();
    /** Departamentos abastecidos enteros con Rudolph puesto. */
    this.deptosConTabla = 0;
    /** Coleccionables por tipo, para las misiones del punto 10. */
    this.juntados = { helado: 0, palito: 0, estrella: 0, letra: 0, conito: 0 };
    this.combo = 1;
    this.conos = CONOS.inicial;
    this.conitos = 0;
    this.entregas = 0;
    this.perfectas = 0;
    this.terminada = false;
    this.pausado = false;
    /**
     * Segundos que le quedan de aturdimiento tras un golpe. Mientras sea
     * mayor que cero el repartidor no suelta helado: los locales que pasen
     * en el medio quedan sin abastecer, y ése es todo el costo de chocar.
     */
    /** Locales que pasaron sin recibir nada, para el resumen final. */
    this.perdidas = 0;
    this.comboMax = 1;
    this.regalosAgarrados = 0;
    this.velocidadBase = SCROLL.inicial;
    // Se inicializa acá y no en `pedirToken()`: en práctica no se pide
    // ninguno, y el resumen no tiene por qué llevar un `undefined`.
    this.token = '';

    // Efectos reducidos: sin sacudidas de cámara ni partículas de más.
    // Se lee una sola vez por partida; cambiarlo en medio no tiene sentido.
    this.efectosReducidos = getEfectosReducidos();

    /**
     * Vehículo puesto, o null si va volando normal. Sólo puede haber uno:
     * las transformaciones son excluyentes.
     * @type {{id:string, def:import('../config/vehiculos.js').Vehiculo,
     *         restante:number, duracion:number} | null}
     */
    this.vehiculo = null;

    /**
     * Efectos con tiempo que no son vehículos (hoy: la gracia posterior a
     * perder uno). Para cada uno guardamos cuánto le queda y cuánto
     * duraba.
     * @type {Record<string, {restante:number, duracion:number}>}
     */
    this.activos = {};

    // Acumuladores de spawn, en segundos.
    this.tSucursal = 1.0;
    this.tObstaculo = 2.2;
    /** Obstáculos que faltan para el próximo respiro. */
    this.hastaElRespiro = 4;
    this.tConito = 1.0;
    this.tCaja = 5.0;
    this.tArbol = 0.5;
    this.tGlobo = 4;
    this.tHito = 1.2;
    this.tLetra = 6.5;
    this.tRegalo = CADA_REGALO.inicial * 0.55; // el primero llega temprano
    this.tFuego = FUEGOS.desdeSegundo;

    // --- recorrido: la vuelta entera al país ---
    //
    // Un tramo es un par ambiente + departamento con todos sus locales, y
    // los tramos vienen ordenados ciudad, campo y playa. La partida se
    // termina cuando se acaban los tramos, no cuando se acaba un reloj.
    // Los departamentos que ya abasteció van al final de la cola: cada
    // partida lo lleva a lugares nuevos, y así la vuelta a las 98 se
    // completa jugando varias veces en vez de en una sola sentada.
    //
    // Va `getDepartamentos` y no `getDesbloqueados`: el primero son los
    // que abasteció enteros, el segundo los que llegó a sobrevolar. Para
    // decidir a dónde mandarlo ahora importa lo que le falta terminar.
    this.recorrido = armarRecorrido(Math.random, this.desde, getDepartamentos());
    this.indiceDepto = 0;
    this.indiceSucursal = 0;
    this.departamentosVisitados = new Set();
    /** Los que se abastecieron enteros: son los que pinta el mapa. */
    this.departamentosCompletos = new Set();
    /** Ambiente que se está jugando ahora: decide el fondo. */
    this.ambiente = this.recorrido[0]?.ambiente ?? 'ciudad';
    this.enviadasDepto = 0;
    this.entregasDepto = 0;
    this.vivasDepto = 0;
    /** Cuántas sucursales tiene el tramo actual. */
    this.delTramo = 0;
    /** Total a repartir en la vuelta, para el contador del HUD. */
    this.totalSucursales = this.recorrido.reduce((n, t) => n + t.sucursales.length, 0);

    this.construirFondo();
    this.construirMundo();
    this.construirInput();

    this.hud = new Hud(this, () => this.alternarPausa());
    this.hud.setConos(this.conos);
    this.hud.setCalor(this.calor);

    this.entrarAlTramo();

    // El audio ya quedó desbloqueado en el menú (hubo un toque para
    // llegar hasta acá), pero lo pedimos de nuevo por si se entró
    // directo a la partida.
    audio.desbloquear();
    audio.musica(true);

    // En práctica no se pide token: el token existe para que el backend
    // pueda firmar un cupón, y una partida de práctica no emite ninguno.
    if (this.practica) this.carteraDePractica();
    else this.pedirToken();

    evento(EVENTOS.inicioPartida, { partida: contarPartida(), practica: this.practica });

    this.events.once('shutdown', () => this.limpiar());
  }

  /**
   * Cartelito fijo de práctica.
   *
   * Tiene que estar a la vista toda la partida y no sólo al arrancar: si
   * alguien hace un récord practicando y recién se entera al final de que
   * no contaba, la bronca es nuestra.
   */
  carteraDePractica() {
    this.add
      .text(this.ancho / 2, VISTA.techo + 22, T.practicaCartel, estilo(15, COLOR.dorado))
      .setOrigin(0.5)
      .setDepth(101)
      .setAlpha(0.85);
  }

  /**
   * Pide el token de sesión al backend, sin bloquear el arranque.
   *
   * Es a propósito que no se espere la respuesta: la partida tiene que
   * empezar en el momento en que el jugador tocó JUGAR, no cuando conteste
   * un servidor. Si el token llega tarde o no llega, la partida se juega
   * igual y lo único que se pierde es el cupón de **esa** partida.
   *
   * El token es la mitad del antitrampa: lleva la hora del servidor firmada,
   * así el backend puede comparar el puntaje contra el tiempo real que pasó
   * y descartar una partida de 9.000 puntos reportada dos segundos después
   * de empezar.
   */
  pedirToken() {
    this.token = '';
    iniciarPartida()
      .then((t) => {
        this.token = t;
      })
      .catch(() => {
        this.token = '';
      });
  }

  // ======================================================================
  // Construcción
  // ======================================================================

  construirFondo() {
    const { ancho, alto, suelo } = this;

    // Cielo de verano, de día. Un degradé por ambiente, dibujado una vez
    // cada vez que se cruza de ambientación.
    this.cielo = this.add.graphics().setDepth(0);
    this.pintarCielo('ciudad');

    // Sol, arriba a la derecha. No se mueve: está demasiado lejos.
    this.sol = this.add.container(ancho * 0.78, VISTA.techo + 120).setDepth(1);
    const halo = this.add.circle(0, 0, 96, 0xfff3c4, 0.22);
    const disco = this.add.circle(0, 0, 54, 0xfff0ad, 1);
    this.sol.add([halo, disco]);
    this.tweens.add({
      targets: halo,
      scale: 1.14,
      alpha: 0.3,
      duration: 3200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Capa 1 (sigue): nubes blancas, lo más lento de todo.
    this.nubesFondo = this.add
      .tileSprite(0, 140, ancho, 200, 'tex-nubes-dia')
      .setOrigin(0, 0)
      .setDepth(3);

    // Capa 2: cerros y mar. Casi plana de color a propósito.
    this.lejania = this.add
      .tileSprite(0, suelo - 420, ancho, 280, 'tex-lejania-ciudad')
      .setOrigin(0, 0)
      .setDepth(4)
      .setAlpha(0.95);

    // Capa 3: los hitos del departamento. No es un tileSprite porque
    // cada departamento tiene el suyo y entran de a uno (ver spawnHito).
    this.hitos = [];

    // Capa 4: lo que pasa cerca. Cambia con la ambientación.
    this.costa = this.add
      .tileSprite(0, suelo - 280, ancho, 300, 'tex-costa-ciudad')
      .setOrigin(0, 0)
      .setDepth(6)
      .setAlpha(0.92);

    // Suelo.
    this.piso = this.add
      .tileSprite(0, suelo, ancho, 180, 'tex-suelo-ciudad')
      .setOrigin(0, 0)
      .setDepth(8);

    // La guirnalda vive en el menú y en el fin de partida, no acá: durante
    // la partida compite con el HUD por la franja de arriba, que es
    // justamente donde el jugador va a leer el puntaje y el calor.
  }

  construirMundo() {
    // x = 160 sobre 720 es el 22% del ancho: el personaje va en el primer
    // cuarto de pantalla para que se vea lo que viene con tiempo.
    this.jugador = new Player(this, 160, this.alto * 0.42, getSkinElegida());

    this.conosGrupo = this.physics.add.group({
      classType: Cone,
      maxSize: 24,
      runChildUpdate: false,
    });

    this.obstaculos = this.physics.add.group({
      classType: Obstacle,
      maxSize: 18,
      runChildUpdate: false,
    });

    this.pickups = this.physics.add.group({
      classType: Pickup,
      maxSize: 30,
      runChildUpdate: false,
    });

    this.cajas = this.physics.add.group({
      classType: Regalo,
      maxSize: 4,
      runChildUpdate: false,
    });

    this.fuegos = this.physics.add.group({
      classType: Firework,
      maxSize: 4,
      runChildUpdate: false,
    });

    /** @type {Branch[]} */
    this.sucursales = [];
    /** @type {Phaser.GameObjects.Image[]} */
    this.arboles = [];

    this.physics.add.overlap(this.jugador, this.obstaculos, (_j, obs) => {
      if (!this.terminada && this.jugador.vivo && obs.active) this.chocar();
    });

    this.physics.add.overlap(this.jugador, this.pickups, (_j, p) => {
      if (!this.terminada && p.active) this.agarrarPickup(p);
    });

    this.physics.add.overlap(this.jugador, this.cajas, (_j, caja) => {
      if (!this.terminada && caja.active) this.agarrarRegalo(caja);
    });

    this.physics.add.overlap(this.jugador, this.fuegos, (_j, f) => {
      if (!this.terminada && this.jugador.vivo && f.active) this.chocar();
    });
  }

  construirInput() {
    // Hasta tres dedos: hay que poder mantener apretado a la izquierda y
    // tocar a la derecha al mismo tiempo. Con el default (dos punteros)
    // el segundo toque a veces se pierde.
    this.input.addPointer(2);

    // Ya no hay mitad izquierda y mitad derecha: el helado cae solo y el
    // único control es volar, así que toda la pantalla vuela. Partir el
    // teléfono en dos cuando una mitad no hace nada es la clase de detalle
    // que hace que el jugador crea que el juego no le responde.
    this.input.on('pointerdown', () => {
      audio.desbloquear();
      if (this.pausado || this.terminada) return;
      // `empujando` es el estado (lo usa el jetpack) y `pulsar` es el
      // flanco (lo usan el salto y el impulso). Hacen falta los dos.
      this.jugador.empujando = true;
      this.jugador.pulsar();
    });

    this.input.on('pointerup', () => this.soltarSiNoQuedanDedos());

    this.input.on('pointerupoutside', () => this.soltarSiNoQuedanDedos());

    // Teclado, para desktop.
    const teclas = this.input.keyboard;
    if (teclas) {
      this.teclaVolar = teclas.addKeys('SPACE,UP,W');
      teclas.on('keydown-ESC', () => this.alternarPausa());
      teclas.on('keydown-P', () => this.alternarPausa());
    }
  }

  /** Sólo deja de empujar cuando ya no queda ningún dedo en la mitad izquierda. */
  soltarSiNoQuedanDedos() {
    const izquierdaActiva = this.input.manager.pointers.some(
      (p) => p.isDown && p.x <= this.scale.width * 0.5,
    );
    if (!izquierdaActiva) this.jugador.empujando = false;
  }

  // ======================================================================
  // Loop
  // ======================================================================

  update(_time, delta) {
    if (this.pausado) return;

    const dt = Math.min(delta, 50) / 1000; // techo anti-salto tras un freeze

    if (!this.terminada) {
      this.tiempo += dt;
      this.acumularDistancia(dt);
      this.actualizarEfectos(dt);
      this.actualizarVehiculo(dt);
      this.actualizarDificultad();
      this.actualizarCalor(dt);
      this.spawnear(dt);
    }

    this.moverFondo(dt);
    this.moverMundo(dt);
    this.actualizarTeclado();
    this.jugador.actualizar(dt);
    this.soltarAutomatico();
    this.resolverConos();

    // Tope duro, no el final previsto: lo normal es terminar al llegar
    // al final del recorrido. Esto es para la partida en la que el
    // jugador se fue a hacer otra cosa.
    if (!this.terminada && this.tiempo >= PARTIDA.duracionMaxima) {
      this.terminar('tiempo');
    }
  }

  /**
   * Puntos por avanzar.
   *
   * Se acumulan en píxeles y se cobran de a 100 para no sumar decimales
   * sesenta veces por segundo: el marcador tiene que moverse en números
   * redondos, no titilar.
   */
  acumularDistancia(dt) {
    this.distancia += this.velocidad * dt;
    const cobrables = Math.floor(this.distancia / 100);
    if (cobrables <= 0) return;

    this.distancia -= cobrables * 100;
    this.metros += cobrables;
    this.sumarPuntos(cobrables * PUNTOS.porCienPx, 'distancia');
    this.hud.setPuntaje(this.puntaje);
  }

  /**
   * Única puerta de entrada al puntaje.
   *
   * @param {number} n
   * @param {'distancia'|'coleccion'|'entrega'} origen
   */
  sumarPuntos(n, origen) {
    this.puntaje += n;
    if (origen === 'distancia') this.puntosDistancia += n;
    else if (origen === 'coleccion') this.puntosColeccion += n;
    else this.puntosEntrega += n;
  }

  actualizarDificultad() {
    this.velocidadBase = rampa(
      SCROLL.inicial,
      SCROLL.final,
      this.tiempo,
      SCROLL.rampaSegundos,
    );

    // Hay vehículos que aceleran el mundo entero (el camión y el cohete).
    // Es puro puntaje: pasás más sucursales por segundo.
    this.velocidad = this.velocidadBase * (this.vehiculo?.def.velocidad ?? 1);

    // Y el calor frena. Con la barra llena se pierde cerca de un local
    // cada tres, que es el segundo costo de chocar mucho.
    const derretido = this.calor / CALOR.max;
    this.velocidad *= 1 - derretido * (1 - CALOR.frenoAlTope);
  }

  actualizarCalor(dt) {
    const subida = rampa(
      CALOR.subidaInicial,
      CALOR.subidaFinal,
      this.tiempo,
      CALOR.rampaSegundos,
    );
    this.calor = Math.min(CALOR.max, this.calor + subida * dt);
    this.hud.setCalor(this.calor);
    this.jugador.setCalor(this.calor / CALOR.max);
  }

  actualizarTeclado() {
    if (!this.teclaVolar || this.terminada) return;
    const apretada =
      this.teclaVolar.SPACE.isDown || this.teclaVolar.UP.isDown || this.teclaVolar.W.isDown;

    // El flanco, para los vehículos que saltan o impulsan. Con `isDown`
    // sólo, mantener la barra daría saltos en cada frame.
    const reciente =
      Phaser.Input.Keyboard.JustDown(this.teclaVolar.SPACE) ||
      Phaser.Input.Keyboard.JustDown(this.teclaVolar.UP) ||
      Phaser.Input.Keyboard.JustDown(this.teclaVolar.W);
    if (reciente) this.jugador.pulsar();

    if (apretada) this.jugador.empujando = true;
    else if (!this.input.manager.pointers.some((p) => p.isDown && p.x <= this.scale.width * 0.5)) {
      this.jugador.empujando = false;
    }
  }

  /**
   * Las cinco capas del parallax, del punto 7.
   *
   * Las velocidades están elegidas para que la separación entre capas se
   * note: 0,05 / 0,12 / 0,30 / 0,55 / 1. Si dos capas vecinas van a
   * velocidades parecidas, el ojo las lee como una sola y el fondo se
   * aplana — que es lo que pasaba antes con el skyline solo.
   */
  moverFondo(dt) {
    const v = this.velocidad;

    this.piso.tilePositionX += v * dt;                 // capa 5, con el juego
    this.costa.tilePositionX += v * 0.55 * dt;         // capa 4
    this.lejania.tilePositionX += v * 0.12 * dt;       // capa 2
    this.nubesFondo.tilePositionX += v * 0.05 * dt;    // capa 1

    // Capa 3: los hitos, que son sprites sueltos.
    for (let i = this.hitos.length - 1; i >= 0; i--) {
      const h = this.hitos[i];
      h.x -= v * 0.3 * dt;
      if (h.x < -h.displayWidth) {
        h.destroy();
        this.hitos.splice(i, 1);
      }
    }
  }

  moverMundo(dt) {
    const v = this.velocidad;

    for (let i = this.sucursales.length - 1; i >= 0; i--) {
      const s = this.sucursales[i];
      s.avanzar(dt, v);
      if (s.afuera()) {
        s.destroy();
        this.sucursales.splice(i, 1);
        this.sacarSucursal(s);
      }
    }

    for (const o of this.obstaculos.getChildren()) {
      if (!o.active) continue;
      o.avanzar(dt, v, this.tiempo);
      if (o.afuera()) o.guardar();
    }

    for (const p of this.pickups.getChildren()) {
      if (!p.active) continue;
      p.avanzar(dt, v, this.tiempo);
      if (p.afuera()) p.guardar();
    }

    for (const caja of this.cajas.getChildren()) {
      if (!caja.active) continue;
      caja.avanzar(dt, v, this.tiempo);
      if (caja.afuera()) caja.guardar();
    }

    for (const f of this.fuegos.getChildren()) {
      if (!f.active) continue;
      f.avanzar(dt, v);
      if (f.afuera()) f.guardar();
    }

    for (let i = this.arboles.length - 1; i >= 0; i--) {
      const a = this.arboles[i];
      a.x -= v * dt;
      if (a.x < -80) {
        a.destroy();
        this.arboles.splice(i, 1);
      }
    }
  }

  // ======================================================================
  // Spawn
  // ======================================================================

  spawnear(dt) {
    const { tiempo } = this;

    this.tSucursal -= dt;
    if (this.tSucursal <= 0) {
      // Si la cuota está completa no sale ninguna y se reintenta enseguida:
      // esperar el intervalo entero dejaría un hueco de cuatro segundos
      // justo en la transición de departamento.
      this.tSucursal = this.spawnSucursal()
        ? rampa(SPAWN.sucursalInicial, SPAWN.sucursalFinal, tiempo, SPAWN.rampaSegundos)
        : 0.25;
    }

    this.tObstaculo -= dt;
    if (this.tObstaculo <= 0) {
      this.spawnObstaculo();
      this.tObstaculo = this.proximoObstaculo();
    }

    this.tConito -= dt;
    if (this.tConito <= 0) {
      this.spawnFormacion();
      this.tConito = SPAWN.conitoDorado + Math.random() * 1.2;
    }

    this.tLetra -= dt;
    if (this.tLetra <= 0) {
      this.spawnLetra();
      this.tLetra = SPAWN.letraGrido + Math.random() * 4;
    }

    this.tCaja -= dt;
    if (this.tCaja <= 0) {
      this.spawnCaja();
      this.tCaja = SPAWN.pickupConos;
    }

    this.tArbol -= dt;
    if (this.tArbol <= 0) {
      this.spawnArbol();
      this.tArbol = 2.4 + Math.random() * 2.5;
    }

    this.tGlobo -= dt;
    if (this.tGlobo <= 0) {
      this.spawnGlobo();
      this.tGlobo = 7 + Math.random() * 6;
    }

    this.tHito -= dt;
    if (this.tHito <= 0) {
      this.spawnHito();
      // Espaciados: a 0,3 de la velocidad del mundo cada hito tarda unos
      // nueve segundos en cruzar la pantalla, así que más seguidos se
      // pisarían entre ellos.
      this.tHito = 5.5 + Math.random() * 1.8;
    }

    this.tRegalo -= dt;
    if (this.tRegalo <= 0) {
      this.spawnRegalo();
      this.tRegalo = rampa(
        CADA_REGALO.inicial,
        CADA_REGALO.final,
        tiempo,
        SPAWN.rampaSegundos,
      );
    }

    // Los fuegos recién aparecen pasado `desdeSegundo`: el primer tramo de
    // la partida tiene que ser enseñable.
    if (tiempo >= FUEGOS.desdeSegundo) {
      this.tFuego -= dt;
      if (this.tFuego <= 0) {
        this.spawnFuego();
        this.tFuego = rampa(
          FUEGOS.cadaInicial,
          FUEGOS.cadaFinal,
          tiempo,
          SPAWN.rampaSegundos,
        );
      }
    }
  }

  /**
   * Empieza el tramo en el que está parado el recorrido.
   *
   * Un tramo manda **todos** los locales de ese departamento en esa
   * ambientación: ya no hay cuota, porque la partida es la vuelta entera.
   * Si el tramo cambia de ambientación, además se cruza el fondo.
   */
  entrarAlTramo() {
    const tramo = this.recorrido[this.indiceDepto];
    if (!tramo) return;

    this.indiceSucursal = 0;
    this.enviadasDepto = 0;
    this.entregasDepto = 0;
    this.vivasDepto = 0;
    this.delTramo = tramo.sucursales.length;

    if (tramo.ambiente !== this.ambiente) {
      this.ambiente = tramo.ambiente;
      this.cambiarAmbiente(tramo.ambiente);
    }

    this.departamentosVisitados.add(tramo.departamento);
    this.hud?.anunciarDepartamento(tramo.departamento);
    this.hud?.setDepartamento(tramo.departamento, this.entregas, this.totalSucursales);
    this.hud?.setCuota(0, this.delTramo);
  }

  /** Siguiente sucursal del departamento actual, o null si ya no quedan. */
  proximaSucursal() {
    const tramo = this.recorrido[this.indiceDepto];
    if (!tramo) return null;
    const s = tramo.sucursales[this.indiceSucursal] ?? null;
    if (s) this.indiceSucursal += 1;
    return s;
  }

  /**
   * Se fue una sucursal de pantalla.
   *
   * Si era la última de la cuota, recién ahí se cambia de departamento.
   * Hacerlo al mandar la última sería más simple, pero entonces el cartel
   * del departamento nuevo saldría con el local del anterior todavía
   * entrando a pantalla, y el contador se iría a 0/3 justo cuando el
   * jugador está por tirarle a una sucursal que sí contaba.
   */
  /** @param {Branch} [sucursal] la que se fue, si se sabe cuál */
  sacarSucursal(sucursal) {
    if (sucursal && sucursal.estado === 'pendiente') this.perdidas += 1;
    this.vivasDepto = Math.max(0, this.vivasDepto - 1);
    if (this.vivasDepto > 0 || this.enviadasDepto < this.delTramo) return;
    this.cerrarTramo();
  }

  /**
   * Se terminó un tramo.
   *
   * Si era el último del recorrido, la vuelta está completa y la partida
   * termina ahí: no se reinicia el país. Es la diferencia entre terminar
   * el juego y que el juego se te acabe.
   */
  cerrarTramo() {
    const tramo = this.recorrido[this.indiceDepto];
    if (tramo && this.entregasDepto >= this.delTramo) {
      this.celebrarDepartamento(tramo.departamento);
    }

    this.indiceDepto += 1;
    if (this.indiceDepto >= this.recorrido.length) {
      this.terminar('vuelta');
      return;
    }
    this.entrarAlTramo();
  }

  /** Departamento abastecido entero: es lo que pinta el mapa del final. */
  celebrarDepartamento(nombre) {
    if (this.vehiculo?.id === 'tabla') this.deptosConTabla += 1;
    this.departamentosCompletos.add(nombre);
    this.sumarPuntos(DEPARTAMENTO.bonus, 'entrega');
    this.hud.setPuntaje(this.puntaje);

    const y = this.alto * 0.48;
    this.hud.flotante(this.ancho / 2, y, T.deptoCompleto(nombre), COLOR.dorado);
    this.hud.flotante(this.ancho / 2, y + 48, `+${DEPARTAMENTO.bonus}`, COLOR.blanco);
    this.destellar(this.ancho / 2, y, COLOR.dorado, 4);
    audio.sfx('logro');
    vibrar([20, 60, 20]);
  }

  /**
   * Pinta el cielo de la ambientación pedida.
   *
   * Tres cielos de verano, no uno: en la ciudad el horizonte está lavado
   * por la bruma, en el campo el azul baja limpio hasta el pasto y en la
   * playa el horizonte tira a turquesa. Es lo que hace que el cambio de
   * escenario se note aunque el jugador esté mirando al repartidor.
   *
   * @param {'ciudad'|'campo'|'playa'} amb
   */
  pintarCielo(amb) {
    const CIELOS = {
      ciudad: [0x2f8ad4, 0x56a8e0, 0xa8d4ee, 0xd9ecf6],
      campo: [0x1f7fd0, 0x4ea2e2, 0x9fd6f2, 0xe2f1dc],
      playa: [0x1c86d8, 0x45a6e8, 0x8fdcee, 0xdff6f3],
    };
    const [a, b, c, d] = CIELOS[amb] ?? CIELOS.ciudad;
    this.cielo.clear();
    this.cielo.fillGradientStyle(a, b, c, d, 1);
    this.cielo.fillRect(0, 0, this.ancho, this.alto);
  }

  /**
   * Cruza de una ambientación a la siguiente.
   *
   * Las tres capas se funden a la vez con un velo blanco encima: cortar
   * de un frame a otro se ve como un error de carga, y hacerlo capa por
   * capa deja medio segundo con la ciudad arriba de la playa.
   *
   * @param {'ciudad'|'campo'|'playa'} amb
   */
  cambiarAmbiente(amb) {
    const velo = this.add
      .rectangle(0, 0, this.ancho, this.alto, 0xffffff, 0)
      .setOrigin(0)
      .setDepth(90);

    this.hud?.anunciarAmbiente?.(amb);

    this.tweens.add({
      targets: velo,
      alpha: 0.75,
      duration: 420,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.pintarCielo(amb);
        this.lejania.setTexture(`tex-lejania-${amb}`);
        this.costa.setTexture(`tex-costa-${amb}`);
        this.piso.setTexture(`tex-suelo-${amb}`);
        this.tweens.add({
          targets: velo,
          alpha: 0,
          duration: 520,
          ease: 'Quad.easeOut',
          onComplete: () => velo.destroy(),
        });
      },
    });
  }

  /**
   * @returns {boolean} si efectivamente salió una sucursal
   */
  spawnSucursal() {
    // El tramo ya mandó todos sus locales: se espera a que el último
    // salga de pantalla, y de eso se encarga `sacarSucursal`.
    if (this.enviadasDepto >= this.delTramo) return false;

    const datos = this.proximaSucursal();
    if (!datos) return false;

    const x = this.ancho + 170;
    this.sucursales.push(new Branch(this, x, datos));
    this.enviadasDepto += 1;
    this.vivasDepto += 1;
    // Ventana sin obstáculos de suelo, para que el local sea alcanzable.
    this.xLibreHasta = x + 230;
    return true;
  }

  /**
   * Cuánto falta para el próximo obstáculo, en segundos.
   *
   * El hueco está en píxeles (ver `ESPACIO` en config.js) y el tiempo
   * sale de dividirlo por la velocidad, así la ventana de reacción se
   * mide en distancia como pidió Grido. Encima lleva ritmo: cuatro a
   * seis obstáculos apretados y después un respiro.
   */
  proximoObstaculo() {
    const hueco = rampa(
      ESPACIO.obstaculoInicial,
      ESPACIO.obstaculoFinal,
      this.tiempo,
      SPAWN.rampaSegundos,
    );
    const base = hueco / Math.max(1, this.velocidadBase);

    this.hastaElRespiro -= 1;
    if (this.hastaElRespiro > 0) return base * ESPACIO.apreton;

    const [min, max] = ESPACIO.rafaga;
    this.hastaElRespiro = Phaser.Math.Between(min, max);
    return base * ESPACIO.respiro;
  }

  /**
   * Amenaza rápida con aviso lateral, del punto 4.
   *
   * La avioneta entra al doble de la velocidad del mundo. Sin el
   * triángulo parpadeando antes, matar con ella no sería dificultad
   * sino trampa: el jugador no llega a verla entrar.
   *
   * @param {string} tipo
   */
  avisarYSoltar(tipo) {
    const [min, max] = TIPOS[tipo].banda;
    const y = Phaser.Math.Between(
      VISTA.techo + this.alto * min * 0.5,
      this.suelo * max,
    );

    const aviso = this.add
      .image(this.ancho - 42, y, 'tex-aviso')
      .setDisplaySize(58, 54)
      .setDepth(18);

    this.tweens.add({
      targets: aviso,
      alpha: 0.2,
      duration: 160,
      yoyo: true,
      repeat: -1,
    });

    this.time.delayedCall(AVISO_RAPIDO * 1000, () => {
      this.tweens.killTweensOf(aviso);
      aviso.destroy();
      if (this.terminada) return;

      const x = this.ancho + 140;
      /** @type {Obstacle | null} */
      const o = this.obstaculos.get(x, 0);
      if (o) o.aparecer(tipo, x, y);
    });
  }

  spawnObstaculo() {
    let candidatos = tiposDisponibles(this.tiempo);

    // Con un vehículo que corre por el piso (patineta, carrito, pelota)
    // una antena de 330 px es inesquivable: ni el salto más alto la pasa.
    // Mientras dura la transformación salen los demás, que sí se saltan.
    if (this.vehiculo?.def.suelo) {
      const sinAntena = candidatos.filter((t) => t !== 'antena');
      if (sinAntena.length) candidatos = sinAntena;
    }

    let tipo = elegirTipo(candidatos);

    // Si justo hay una sucursal llegando, no ponemos una antena encima:
    // tapar el objetivo con algo que te mata no es dificultad, es bronca.
    const x = this.ancho + 120;
    if (TIPOS[tipo].anclaje === 'suelo' && x < (this.xLibreHasta ?? -1)) {
      const aereos = candidatos.filter((t) => TIPOS[t].anclaje === 'aire');
      if (aereos.length) tipo = elegirTipo(aereos);
      else return;
    }

    // Los rápidos no entran de una: primero avisan.
    if (TIPOS[tipo].aviso) {
      this.avisarYSoltar(tipo);
      return;
    }

    /** @type {Obstacle | null} */
    const o = this.obstaculos.get(x, 0);
    if (o) o.aparecer(tipo, x);
  }

  /**
   * Formaciones de coleccionables: líneas, curvas y ondas (punto 10).
   *
   * La forma no es decoración. Una fila recta marca un carril seguro, un
   * arco invita a subir y bajar, una onda hace que el pulgar lleve un
   * ritmo. Es el otro pedido del punto 4: "coleccionables que señalen
   * trayectorias seguras". Por eso una formación nunca se dibuja sobre un
   * obstáculo ya puesto — se corre de altura hasta encontrar lugar.
   */
  spawnFormacion() {
    const formas = ['linea', 'arco', 'onda', 'escalera', 'racimo'];
    const forma = formas[Phaser.Math.Between(0, formas.length - 1)];
    const cantidad = forma === 'racimo' ? 5 : Phaser.Math.Between(4, 7);
    const paso = 62;
    const x0 = this.ancho + 60;

    const margen = 150;
    const baseY = Phaser.Math.Between(VISTA.techo + margen, this.suelo - 220);
    const sube = Math.random() < 0.5 ? 1 : -1;

    for (let i = 0; i < cantidad; i++) {
      const t = i / (cantidad - 1 || 1);
      let dx = i * paso;
      let dy = 0;

      switch (forma) {
        case 'arco':
          dy = -Math.sin(t * Math.PI) * 100;
          break;
        case 'onda':
          dy = -Math.sin(t * Math.PI * 2) * 85 * sube;
          break;
        case 'escalera':
          dy = (t - 0.5) * 150 * sube;
          break;
        case 'racimo': {
          // Rombo: cuatro alrededor de uno.
          const puntos = [[0, 0], [paso, -56], [paso, 56], [paso * 2, 0], [paso, 0]];
          dx = puntos[i][0];
          dy = puntos[i][1];
          break;
        }
        default: // 'linea'
          dy = 0;
      }

      /** @type {Pickup | null} */
      const p = this.pickups.get(x0, baseY);
      if (!p) break;

      const y = Phaser.Math.Clamp(baseY + dy, VISTA.techo + 70, this.suelo - 110);
      p.aparecer(this.saborDeLaFormacion(i, cantidad), x0 + dx, y);
    }
  }

  /**
   * Qué coleccionable va en cada lugar de una formación.
   *
   * Casi todo es cucurucho, que es la moneda del juego. Lo que cambia es
   * la punta: a veces el del medio es un palito o una estrella, y así la
   * formación tiene un lugar que vale la pena ir a buscar en vez de ser
   * cinco cosas iguales en fila.
   *
   * @param {number} i
   * @param {number} total
   * @returns {keyof typeof COLECCIONABLES}
   */
  saborDeLaFormacion(i, total) {
    const medio = Math.floor((total - 1) / 2);
    if (i === medio) {
      const r = Math.random();
      if (r < 0.14) return 'estrella';
      if (r < 0.34) return 'palito';
    }
    return Math.random() < 0.3 ? 'helado' : 'conito';
  }

  /**
   * Suelta la próxima letra que falta de G-R-I-D-O.
   *
   * Sale siempre la que falta, nunca una repetida: perseguir una letra
   * concreta es lo que hace que el jugador se desvíe y arriesgue, que es
   * de lo que se trata. Cuando están las cinco, el juego festeja y
   * arranca otra vuelta.
   */
  spawnLetra() {
    const falta = LETRAS_GRIDO.find((l) => !this.letras.includes(l));
    if (!falta) return;

    const x = this.ancho + 90;
    /** @type {Pickup | null} */
    const p = this.pickups.get(x, 0);
    if (!p) return;

    // Lejos del piso y del techo: la letra tiene que verse venir.
    const y = Phaser.Math.Between(VISTA.techo + 130, this.suelo - 200);
    p.aparecer('letra', x, y, falta);
  }

  /** Suma una letra y, si se completó GRIDO, lo festeja. */
  juntarLetra(letra) {
    if (!letra || this.letras.includes(letra)) return;
    this.letras.push(letra);
    this.hud.setLetras(this.letras);

    if (this.letras.length < LETRAS_GRIDO.length) return;

    this.gridos += 1;
    this.sumarPuntos(PUNTOS.gridoCompleto, 'coleccion');
    this.hud.setPuntaje(this.puntaje);

    const y = this.alto * 0.34;
    this.hud.flotante(this.ancho / 2, y, T.gridoCompleto, COLOR.dorado);
    this.hud.flotante(this.ancho / 2, y + 54, `+${PUNTOS.gridoCompleto}`, COLOR.dorado);
    this.destellar(this.ancho / 2, y, COLOR.dorado, 4.5);
    audio.sfx('logro');
    vibrar([0, 30, 60, 30, 60, 60]);

    // Se vacía para poder volver a juntarlas: una partida larga puede
    // completar GRIDO más de una vez y eso tiene que premiar.
    this.letras = [];
    this.time.delayedCall(900, () => {
      if (!this.terminada) this.hud.setLetras(this.letras);
    });
  }

  spawnCaja() {
    const x = this.ancho + 80;
    /** @type {Pickup | null} */
    const p = this.pickups.get(x, 0);
    if (p) p.aparecer('caja', x);
  }

  /** La caja de regalo dorada, que da una transformación al azar. */
  spawnRegalo() {
    const x = this.ancho + 90;
    /** @type {Regalo | null} */
    const caja = this.cajas.get(x, 0);
    if (caja) caja.aparecer(x);
  }

  spawnFuego() {
    /** @type {Firework | null} */
    const f = this.fuegos.get(this.ancho + 120, 0);
    if (f) f.aparecer();
  }

  /**
   * Suelta el paisaje del departamento en el que estamos.
   *
   * Es lo que hace que los 19 departamentos se distingan a ojo y no sólo
   * por el cartel: en Maldonado pasan Los Dedos, en Río Negro la chimenea
   * del Anglo, en Colonia el faro y la Plaza de Toros.
   */
  spawnHito() {
    const tramo = this.recorrido[this.indiceDepto];
    if (!tramo) return;

    const clave = `tex-hito-${slugDepartamento(tramo.departamento)}`;
    if (!this.textures.exists(clave)) return;

    const h = this.add
      .image(this.ancho + 240, this.suelo - 262, clave)
      .setOrigin(0.5, 1)
      .setDepth(5)
      .setScale(1.25)
      .setAlpha(0.92);
    this.hitos.push(h);
  }

  spawnArbol() {
    // Era un arbolito de Navidad. Ahora es una palmera, que es lo mismo
    // en función —un bulto de adorno que pasa por el fondo— y lo
    // contrario en estación.
    const a = this.add
      .image(this.ancho + 60, this.suelo + 18, 'tex-palmera')
      .setOrigin(0.5, 1)
      .setDepth(7)
      .setScale(Phaser.Math.FloatBetween(0.45, 0.75));
    this.arboles.push(a);
  }

  /**
   * Un globo de playa que pasa flotando. No hace nada.
   *
   * Era un obstáculo y dejó de serlo: lo que tiene que dar miedo en una
   * partida de helado es el clima, no un globo. Pero el dibujo está
   * hecho y un globo cruzando el cielo es verano, así que se quedó de
   * adorno.
   *
   * Va en `this.arboles` porque esa lista es, en los hechos, "lo que se
   * mueve con el mundo y se destruye al salir": no tiene nada de árbol.
   * Va a profundidad 6, detrás de los obstáculos (12) y del jugador
   * (20), para que nadie lo lea como algo que se esquiva.
   */
  spawnGlobo() {
    const g = this.add
      .image(
        this.ancho + 70,
        Phaser.Math.Between(VISTA.techo + 90, this.suelo - 260),
        'tex-globo',
      )
      .setOrigin(0.5)
      .setDepth(6)
      .setScale(Phaser.Math.FloatBetween(0.55, 0.9))
      .setAlpha(0.9);
    this.arboles.push(g);
  }

  // ======================================================================
  // Entregas
  // ======================================================================

  /**
   * El helado cae solo.
   *
   * Grido sacó el botón de tirar: el repartidor suelta el helado al pasar
   * por arriba del local y el jugador sólo esquiva. Para que caiga donde
   * tiene que caer hay que soltarlo **antes**, porque el cono conserva la
   * inercia y el mundo se sigue moviendo mientras cae; acá se despeja ese
   * adelanto en vez de adivinarlo.
   *
   * Lo que sí decide el jugador es la altura. Soltar desde abajo cae
   * clavado; desde arriba el helado se abre y la entrega sale apenas
   * buena. Como los obstáculos de piso están justamente abajo, volar bajo
   * para entregar perfecto es la única apuesta del juego — y se hace con
   * el mismo y único control que esquivar.
   */
  soltarAutomatico() {
    if (this.terminada || this.pausado || !this.jugador.vivo) return;

    const manoX = this.jugador.manoX();
    const manoY = this.jugador.manoY();
    const caida = this.suelo - 26 - manoY;
    if (caida <= 0) return;

    // Tiempo de caída con gravedad e impulso inicial hacia abajo.
    const { gravedad: g, impulsoY: v0, impulsoX } = LANZAMIENTO;
    const t = (-v0 + Math.sqrt(v0 * v0 + 2 * g * caida)) / g;
    // Dónde tiene que estar el local para que el cono lo alcance.
    const disparo = manoX + (impulsoX + this.velocidad) * t;

    // Dispersión por altura, topeada para que nunca se escape de la zona
    // buena: el helado cae solo, así que fallar del todo sería castigar
    // al jugador por algo que no controla.
    const banda = Math.max(1, this.suelo - VISTA.techo);
    const alto = Phaser.Math.Clamp((this.suelo - manoY) / banda, 0, 1);
    const error = alto * ENTREGA.dispersionMaxima * (Math.random() < 0.5 ? -1 : 1);

    for (const sucursal of this.sucursales) {
      if (sucursal.estado !== 'pendiente' || sucursal.soltada) continue;
      if (sucursal.x > disparo) continue;

      sucursal.soltada = true;

      if (this.conos <= 0) {
        this.hud.flotante(sucursal.x, sucursal.y - 272, T.sinConos, COLOR.rojo);
        audio.sfx('sinConos');
        continue;
      }

      this.conos -= 1;
      this.hud.setConos(this.conos);
      this.hud.pulsarBoton();

      /** @type {Cone | null} */
      const cono = this.conosGrupo.get(manoX, manoY);
      if (cono) {
        cono.lanzar(manoX, manoY);
        // El adelanto ya está en el tiro; el error de altura lo corre.
        cono.body.velocity.x += error / Math.max(t, 0.001);
      }
      audio.sfx('boton');
    }
  }

  /** Revisa los conos en vuelo y resuelve los que llegaron al piso. */
  resolverConos() {
    const yImpacto = this.suelo - 26;

    for (const cono of this.conosGrupo.getChildren()) {
      if (!cono.active || cono.resuelto) continue;

      if (cono.x < -40 || cono.x > this.ancho + 200) {
        cono.guardar();
        continue;
      }

      if (cono.y < yImpacto) continue;

      cono.resuelto = true;

      const objetivo = this.sucursales.find(
        (s) => s.estado === 'pendiente' && s.enRango(cono.x),
      );

      if (!objetivo) {
        this.registrarErrada(cono.x, yImpacto);
        this.salpicon(cono.x, yImpacto, 0xffe9c9);
      } else {
        const resultado = objetivo.evaluarImpacto(cono.x);
        objetivo.marcar(resultado);
        if (resultado === 'errada') {
          this.registrarErrada(cono.x, yImpacto);
          this.salpicon(cono.x, yImpacto, 0xffe9c9);
        } else {
          this.registrarAcierto(resultado, objetivo);
        }
      }

      cono.guardar();
    }
  }

  /**
   * @param {'perfecta'|'buena'} resultado
   * @param {Branch} sucursal
   */
  registrarAcierto(resultado, sucursal) {
    const perfecta = resultado === 'perfecta';
    const base = perfecta ? PUNTOS.perfecta : PUNTOS.buena;
    const ganado = base * this.combo * (this.vehiculo?.def.multiplicador ?? 1);

    this.sumarPuntos(ganado, 'entrega');
    this.entregas += 1;
    this.entregasDepto += 1;
    // La racha cuenta entregas seguidas sin recibir un golpe. La corta
    // `chocar()`, no la entrega errada: errar el tiro es puntería, y lo
    // que esta misión premia es volar limpio.
    this.sinDanio += 1;
    this.mejorSinDanio = Math.max(this.mejorSinDanio, this.sinDanio);
    this.hud.setCuota(this.entregasDepto, this.delTramo);
    this.hud.setDepartamento(
      this.recorrido[this.indiceDepto]?.departamento ?? '',
      this.entregas,
      this.totalSucursales,
    );
    if (perfecta) this.perfectas += 1;

    this.calor = Math.max(
      0,
      this.calor - (perfecta ? CALOR.bajaPerfecta : CALOR.bajaBuena),
    );

    this.combo = Math.min(PUNTOS.comboMaximo, this.combo + 1);
    this.comboMax = Math.max(this.comboMax, this.combo);

    audio.sfx(perfecta ? 'perfecta' : 'buena');
    if (this.combo >= 3) audio.sfx('combo', this.combo);
    vibrar(perfecta ? 24 : 14);

    this.hud.setPuntaje(this.puntaje);
    this.hud.setCalor(this.calor);
    this.jugador.setCalor(this.calor / CALOR.max);
    this.hud.setCombo(this.combo);

    // Arriba del buzón, cerca del cartel: adentro no se lee.
    const y = sucursal.y - 272;
    this.hud.flotante(
      sucursal.x,
      y,
      perfecta ? T.entregaPerfecta : T.entregaBuena,
      perfecta ? COLOR.dorado : COLOR.verde,
    );
    this.hud.flotante(sucursal.x, y + 42, `+${ganado}`, COLOR.blanco);

    if (perfecta) this.destelloPerfecta(sucursal.x, sucursal.y - 60);

    this.sacudir(perfecta ? 90 : 50, perfecta ? 0.004 : 0.002);
  }

  registrarErrada(x, y) {
    this.combo = 1;
    this.hud.setCombo(this.combo);
    this.hud.flotante(x, y - 80, T.entregaErrada, COLOR.gris);
    audio.sfx('errada');
  }

  /** Sacudida de cámara, salteada si el jugador pidió efectos reducidos. */
  sacudir(duracion, intensidad) {
    if (this.efectosReducidos) return;
    this.cameras.main.shake(duracion, intensidad);
  }

  /**
   * El manchón que queda cuando un cono se estrella contra el piso.
   *
   * Es media docena de píxeles y dura un cuarto de segundo, pero sin esto
   * el cono simplemente desaparece y el error no se siente como error.
   *
   * @param {number} x
   * @param {number} y
   * @param {number} color
   */
  salpicon(x, y, color) {
    if (this.efectosReducidos) return;

    const mancha = this.add
      .ellipse(x, y, 44, 16, color, 0.9)
      .setDepth(13);

    this.tweens.add({
      targets: mancha,
      scaleX: 2.1,
      scaleY: 0.5,
      alpha: 0,
      duration: 380,
      ease: 'Quad.easeOut',
      onComplete: () => mancha.destroy(),
    });

    // Tres gotitas que saltan, para que el golpe tenga dirección.
    for (let i = 0; i < 3; i++) {
      const g = this.add.circle(x, y - 4, Phaser.Math.Between(3, 6), color, 0.95).setDepth(13);
      this.tweens.add({
        targets: g,
        x: x + Phaser.Math.Between(-46, 30),
        y: y - Phaser.Math.Between(18, 42),
        alpha: 0,
        duration: Phaser.Math.Between(260, 420),
        ease: 'Quad.easeOut',
        onComplete: () => g.destroy(),
      });
    }
  }

  destelloPerfecta(x, y) {
    this.destellar(x, y, COLOR.dorado, 2.4);
  }

  /**
   * Destello radial, para las entregas perfectas y las transformaciones.
   *
   * @param {number} x
   * @param {number} y
   * @param {string} color color CSS (los de brand.js)
   * @param {number} escala a cuánto crece antes de apagarse
   */
  destellar(x, y, color, escala) {
    const brillo = this.add
      .image(x, y, 'tex-brillo')
      .setDepth(15)
      .setScale(0.4)
      .setTint(parseInt(color.slice(1), 16))
      .setBlendMode(Phaser.BlendModes.ADD);

    this.tweens.add({
      targets: brillo,
      scale: escala,
      alpha: 0,
      duration: 420,
      ease: 'Quad.easeOut',
      onComplete: () => brillo.destroy(),
    });
  }

  // ======================================================================
  // Pickups y choque
  // ======================================================================

  /** @param {Pickup} p */
  agarrarPickup(p) {
    if (p.tipo === 'caja') {
      this.conos = Math.min(CONOS.maximo, this.conos + CONOS.porPickup);
      this.hud.setConos(this.conos);
      this.hud.flotante(p.x, p.y - 30, T.recargaConos, COLOR.celeste);
      audio.sfx('caja');
      p.recoger();
      return;
    }

    const def = COLECCIONABLES[p.tipo] ?? COLECCIONABLES.conito;
    this.sumarPuntos(def.puntos, 'coleccion');
    this.hud.setPuntaje(this.puntaje);

    // `conitos` es la métrica de misiones y del resumen: cuenta todo lo
    // que se junta volando, no sólo los cucuruchos dorados.
    this.conitos += 1;
    if (this.juntados[p.tipo] !== undefined) this.juntados[p.tipo] += 1;
    // La bola de nieve se agranda con cada coleccionable que junta.
    this.jugador.crecer();

    if (p.tipo === 'letra') {
      this.juntarLetra(p.dato);
      audio.sfx('logro');
    } else {
      audio.sfx('conito');
      // Los que valen más lo dicen: sin el número no se nota la
      // diferencia entre un cucurucho y una estrella.
      if (def.puntos > PUNTOS.conitoDorado) {
        this.hud.flotante(p.x, p.y - 26, `+${def.puntos}`, COLOR.dorado);
      }
    }

    p.recoger();
  }

  // ======================================================================
  // Transformaciones
  // ======================================================================

  /** @param {string} tipo */
  tieneActivo(tipo) {
    return (this.activos[tipo]?.restante ?? 0) > 0;
  }

  /**
   * Efectos con tiempo que no son vehículos.
   *
   * Hoy el único es la gracia que queda después de perder un vehículo,
   * pero la estructura se mantiene porque es lo que hace que la
   * invulnerabilidad caduque sola.
   *
   * `for...in` y no `Object.entries`: esto corre a 60 fps y `entries`
   * arma un array por clave en cada frame. Tampoco se puede cachear la
   * lista de claves: `activos` arranca vacío y la gracia aparece recién
   * en un choque. Cachearla en el primer frame dejaba la lista vacía
   * para siempre y nada caducaba nunca — o sea, invulnerabilidad el
   * resto de la partida.
   */
  actualizarEfectos(dt) {
    for (const tipo in this.activos) {
      const estado = this.activos[tipo];
      if (estado.restante <= 0) continue;
      estado.restante -= dt;
      if (estado.restante <= 0) estado.restante = 0;
    }
  }

  /** @param {Regalo} caja */
  agarrarRegalo(caja) {
    caja.recoger();
    this.regalosAgarrados += 1;

    // Nunca el que ya está puesto: agarrar un regalo y que no cambie
    // nada es el peor premio posible.
    const candidatos = IDS_VEHICULO.filter((id) => id !== this.vehiculo?.id);
    const id = Phaser.Utils.Array.GetRandom(candidatos);

    this.volarAlIndicador(caja.x, caja.y);
    this.transformar(id);
  }

  /**
   * Pone un vehículo.
   *
   * El orden importa: primero se limpia lo que haya cerca y después se
   * transforma. Grido lo pidió en el punto 9 y además es de sentido
   * común: aparecer dentro de una antena sería una muerte que el jugador
   * no pudo evitar, y encima justo cuando acababa de ganar algo.
   *
   * @param {string} id
   */
  transformar(id) {
    const def = VEHICULOS[id];
    if (!def) return;

    this.vehiculosUsados.add(id);

    this.limpiarCerca(RADIO_LIMPIEZA);

    // Los vehículos de piso no pasan una antena de 330 px ni con el
    // salto más alto. `spawnObstaculo` deja de sacarlas mientras dura la
    // transformación, pero las que ya venían en camino hay que sacarlas
    // acá: si no, el jugador se come una que no podía esquivar.
    if (def.suelo) this.limpiarTipo('antena');

    // Si ya había uno puesto se cambia directo, sin pasar por el estado
    // normal: `setVehiculo` deja al jugador consistente igual.
    this.vehiculo = { id, def, restante: def.duracion, duracion: def.duracion };
    this.jugador.setVehiculo(def);
    this.hud.setVehiculo(this.vehiculo);

    this.hud.flotante(
      this.jugador.x,
      this.jugador.y - 110,
      T.transformacion(def.nombre),
      def.color,
    );
    this.destellar(this.jugador.x, this.jugador.y, def.color, 2.8);

    audio.sfx('powerup');
    vibrar([18, 40, 18]);
    evento(EVENTOS.transformacion, { tipo: id });
  }

  actualizarVehiculo(dt) {
    const v = this.vehiculo;
    if (!v) return;

    v.restante -= dt;
    if (v.restante <= 0) {
      this.perderVehiculo(false);
      return;
    }

    this.hud.setVehiculo(v);

    if (v.def.iman) this.atraerConitos(dt);
    if (v.def.autoEntrega) this.autoEntregar();
    if (v.def.ondaAlCaer && this.jugador.consumirAterrizaje()) this.onda();
  }

  /**
   * Se termina la transformación.
   *
   * @param {boolean} porGolpe true si lo rompió un obstáculo
   */
  perderVehiculo(porGolpe) {
    if (!this.vehiculo) return;

    this.vehiculo = null;
    this.jugador.quitarVehiculo();
    this.hud.setVehiculo(null);

    if (!porGolpe) return;

    // Un impacto rompe el vehículo y **no** termina la partida: es la
    // regla central del punto 9. La gracia es para que el mismo
    // obstáculo no lo mate en el frame siguiente.
    this.activos.gracia = { restante: GRACIA_TRAS_PERDER, duracion: GRACIA_TRAS_PERDER };
    this.hud.flotante(this.jugador.x, this.jugador.y - 110, T.vehiculoRoto, COLOR.celeste);
    audio.sfx('choque');
    this.sacudir(200, 0.009);
    vibrar([30, 50, 30]);

    // Se limpia un radio chico: el jugador vuelve al control normal de
    // golpe y necesita un instante para reacomodar el dedo.
    this.limpiarCerca(260);
    this.parpadear(GRACIA_TRAS_PERDER);
  }

  /**
   * Trineo supersónico: entrega sola al pasar por una sucursal.
   *
   * Gasta una conservadora igual que una entrega a mano. Si no queda
   * stock no entrega: el camión es un premio de puntaje, no una forma de
   * saltearse la economía de la partida.
   */
  autoEntregar() {
    if (this.conos <= 0) return;

    const objetivo = this.sucursales.find(
      (s) => s.estado === 'pendiente' && s.enRango(this.jugador.x),
    );
    if (!objetivo) return;

    this.conos -= 1;
    this.hud.setConos(this.conos);
    objetivo.marcar('perfecta');
    this.registrarAcierto('perfecta', objetivo);
  }

  /**
   * La onda del carrito heladero al aterrizar.
   *
   * Es lo que hace que valga la pena bajar a propósito en vez de quedarse
   * arriba esperando que pase el tiempo.
   */
  onda() {
    const y = this.suelo - 20;
    this.limpiarCerca(RADIO_ONDA);
    this.sacudir(220, 0.011);
    vibrar(26);
    audio.sfx('caja');

    if (this.efectosReducidos) return;

    const aro = this.add
      .ellipse(this.jugador.x, y, 60, 24, 0xffffff, 0)
      .setStrokeStyle(7, HEX.azulClaro, 0.95)
      .setDepth(14);

    this.tweens.add({
      targets: aro,
      scaleX: RADIO_ONDA / 22,
      scaleY: RADIO_ONDA / 34,
      alpha: 0,
      duration: 420,
      ease: 'Quad.easeOut',
      onComplete: () => aro.destroy(),
    });
  }

  /**
   * Saca de pantalla los obstáculos que están a menos de `radio`.
   *
   * No los "mata" con puntaje: los desaparece con un puf. Es una válvula
   * de seguridad, no una mecánica de puntos.
   *
   * @param {number} radio
   */
  limpiarCerca(radio) {
    const jx = this.jugador.x;
    const jy = this.jugador.y;
    const r2 = radio * radio;

    for (const o of this.obstaculos.getChildren()) {
      if (!o.active) continue;
      const dx = o.x - jx;
      const dy = o.y - jy;
      if (dx * dx + dy * dy > r2) continue;
      this.puf(o.x, o.y);
      o.guardar();
    }

    for (const f of this.fuegos.getChildren()) {
      if (!f.active) continue;
      const dx = f.x - jx;
      const dy = f.y - jy;
      if (dx * dx + dy * dy > r2) continue;
      this.puf(f.x, f.y);
      f.guardar();
    }
  }

  /**
   * Saca de pantalla todos los obstáculos de un tipo.
   *
   * @param {string} tipo
   */
  limpiarTipo(tipo) {
    for (const o of this.obstaculos.getChildren()) {
      if (!o.active || o.tipo !== tipo) continue;
      // Puf sólo si está a la vista: hacer humo fuera de pantalla es
      // gastar tweens en algo que nadie ve.
      if (o.x < this.ancho) this.puf(o.x, o.y);
      o.guardar();
    }
  }

  /** Nubecita de humo donde estaba el obstáculo que se limpió. */
  puf(x, y) {
    if (this.efectosReducidos) return;

    for (let i = 0; i < 3; i++) {
      const c = this.add
        .circle(x + Phaser.Math.Between(-16, 16), y + Phaser.Math.Between(-16, 16), 14, 0xffffff, 0.8)
        .setDepth(14);
      this.tweens.add({
        targets: c,
        scale: 2.2,
        alpha: 0,
        duration: Phaser.Math.Between(260, 400),
        ease: 'Quad.easeOut',
        onComplete: () => c.destroy(),
      });
    }
  }

  /**
   * El personaje titila mientras es invulnerable.
   *
   * Sin esto, la gracia es invisible: el jugador no sabe si ya puede
   * volver a chocar o no, y la mitad de las veces se queda quieto.
   *
   * @param {number} segundos
   */
  parpadear(segundos) {
    const pasos = Math.max(2, Math.round(segundos / 0.12));
    this.tweens.add({
      targets: this.jugador,
      alpha: 0.35,
      duration: 120,
      yoyo: true,
      repeat: pasos - 1,
      onComplete: () => this.jugador.setAlpha(1),
    });
  }

  /**
   * La caja vuela hasta el indicador del HUD.
   *
   * Es la respuesta a "¿y esto dónde se ve?": el primer regalo que
   * agarrás te enseña dónde mirar el tiempo que te queda, sin tutorial.
   *
   * @param {number} x
   * @param {number} y
   */
  volarAlIndicador(x, y) {
    if (this.efectosReducidos) return;

    const destino = this.hud.posicionIndicador();
    const chapa = this.add.image(x, y, 'tex-regalo').setDisplaySize(70, 70).setDepth(120);

    this.tweens.add({
      targets: chapa,
      x: destino.x,
      y: destino.y,
      displayWidth: 40,
      displayHeight: 40,
      duration: 420,
      ease: 'Cubic.easeIn',
      onComplete: () => chapa.destroy(),
    });
  }

  /**
   * Imán de la bolsa mágica: todo lo que se junta y esté cerca viene solo.
   *
   * Es movimiento directo y no fuerza de física porque los pickups no
   * tienen gravedad ni velocidad propia: los mueve `moverMundo`. Acá
   * simplemente los corremos hacia el jugador además de eso.
   */
  atraerConitos(dt) {
    const { radio, fuerza } = IMAN;
    const jx = this.jugador.x;
    const jy = this.jugador.y;

    for (const p of this.pickups.getChildren()) {
      // Todo lo que se junta volando, menos la caja de stock: esa es
      // una decisión del jugador (gastar altura por recargar) y el imán
      // no tiene por qué tomarla.
      if (!p.active || p.tipo === 'caja') continue;

      const dx = jx - p.x;
      const dy = jy - p.y;
      const d = Math.hypot(dx, dy);
      if (d > radio || d < 1) continue;

      // Cuanto más cerca, más rápido: el cucurucho "salta" a la mano.
      const paso = (fuerza * dt * (1 - d / radio)) + fuerza * dt * 0.35;
      p.x += (dx / d) * paso;
      p.y += (dy / d) * paso;
      p.yBase = p.y; // si no, el bamboleo lo devuelve a su altura original
    }
  }

  chocar() {
    // La racha se corta aunque el golpe no cueste nada: lo que mide es
    // volar sin tocar nada, no sobrevivir.
    this.sinDanio = 0;

    const def = this.vehiculo?.def;

    // El camión y la pelota de playa pasan por arriba de todo.
    if (def?.atraviesa) return;

    // Cualquier otro vehículo se rompe de un golpe y deja seguir.
    if (def) {
      this.perderVehiculo(true);
      return;
    }

    if (this.tieneActivo('gracia')) return;

    // Sin vehículo, el golpe termina la partida.
    //
    // Hubo una versión en la que aturdía 2,5 s y dejaba seguir, porque
    // con partidas de quince minutos perder todo por un error del
    // minuto trece era cruel. Con cuatro minutos esa razón desapareció:
    // la partida es corta, volver a empezar no duele, y que el golpe
    // cueste la partida es lo que hace que esquivar importe.
    //
    // El vehículo sigue siendo el escudo: con uno puesto, el golpe lo
    // rompe y la partida sigue (ver arriba). Es la única forma de
    // sobrevivir a un impacto, y eso le da sentido a buscarlos.
    this.combo = 1;
    this.hud.setCombo(this.combo);

    this.jugador.golpear?.();
    this.hud.flotante(this.jugador.x, this.jugador.y - 90, T.golpe, COLOR.rojo);
    this.sacudir(320, 0.016);
    audio.sfx('choque');
    vibrar(140);
    this.terminar('choque');
  }

  // ======================================================================
  // Pausa
  // ======================================================================

  /** La llama main.js cuando la app o la pestaña pierden el foco. */
  pausarPorFoco() {
    if (this.terminada || this.pausado) return;
    this.alternarPausa(true);
  }

  alternarPausa(forzarPausa) {
    if (this.terminada) return;
    const pausar = forzarPausa ?? !this.pausado;
    if (pausar === this.pausado) return;

    this.pausado = pausar;

    if (pausar) {
      this.physics.world.pause();
      this.jugador.empujando = false;
      audio.musica(false);
      this.mostrarOverlayPausa();
    } else {
      this.physics.world.resume();
      audio.musica(true);
      this.overlayPausa?.destroy();
      this.overlayPausa = null;
    }
  }

  mostrarOverlayPausa() {
    const { ancho, alto } = this;
    const c = this.add.container(0, 0).setDepth(200);

    const fondo = this.add
      .rectangle(0, 0, ancho, alto, 0x000000, 0.72)
      .setOrigin(0)
      .setInteractive();

    const titulo = this.add.text(ancho / 2, alto * 0.38, T.pausa, estilo(54)).setOrigin(0.5);

    const seguir = this.add
      .text(ancho / 2, alto * 0.5, T.pausaSeguir, estilo(32, COLOR.noche))
      .setOrigin(0.5)
      .setPadding(30, 16, 30, 16)
      .setBackgroundColor(COLOR.dorado)
      .setInteractive({ useHandCursor: true });

    const salir = this.add
      .text(ancho / 2, alto * 0.6, T.pausaSalir, estilo(22, COLOR.blanco, { fontStyle: '400' }))
      .setOrigin(0.5)
      .setPadding(20, 12, 20, 12)
      .setInteractive({ useHandCursor: true });

    seguir.on('pointerdown', (p, _x, _y, evento) => {
      evento?.stopPropagation();
      this.alternarPausa(false);
    });

    salir.on('pointerdown', (p, _x, _y, evento) => {
      evento?.stopPropagation();
      this.physics.world.resume();
      audio.musica(false);
      this.scene.start('Menu');
    });

    c.add([fondo, titulo, seguir, salir]);
    this.overlayPausa = c;
  }

  // ======================================================================
  // Fin de partida
  // ======================================================================

  /**
   * Termina la partida.
   *
   * Dos finales, y ninguno es perder: `vuelta` es haber dado la vuelta al
   * país entero y `tiempo` es que se acabaron los quince minutos con
   * locales todavía por abastecer.
   *
   * @param {'vuelta'|'tiempo'} motivo
   */
  terminar(motivo) {
    if (this.terminada) return;
    this.terminada = true;
    this.motivo = motivo;

    // Festeja el que llegó; el que chocó se cae.
    if (motivo === 'choque') this.jugador.morir?.();
    else this.jugador.festejar?.();
    audio.sfx(motivo === 'vuelta' ? 'logro' : 'buena');
    audio.musica(false);
    vibrar(motivo === 'vuelta' ? [20, 60, 20] : 20);

    // El mundo frena en vez de cortar de golpe: da un segundo para
    // entender qué pasó antes de que aparezca la pantalla de resultado.
    this.tweens.add({
      targets: this,
      velocidad: 0,
      duration: 900,
      ease: 'Quad.easeOut',
    });

    this.time.delayedCall(1250, () => {
      this.scene.start('GameOver', {
        puntaje: Math.round(this.puntaje),
        motivo,
        entregas: this.entregas,
        perfectas: this.perfectas,
        conitos: this.conitos,
        departamentos: [...this.departamentosVisitados],
        // Los completos son los que pinta el mapa: el documento pide
        // colorear los departamentos *abastecidos*, no los sobrevolados.
        completos: [...this.departamentosCompletos],
        duracion: Math.round(this.tiempo),
        comboMax: this.comboMax,
        /** Locales que pasaron sin recibir helado, por chocar. */
        perdidas: this.perdidas,
        /** Total de la vuelta, para el "X de 98" del resumen. */
        totalSucursales: this.totalSucursales,
        /** Si se completó la vuelta entera. */
        vuelta: motivo === 'vuelta',
        // Puntaje desglosado, como pide el punto 10.
        desglose: {
          distancia: Math.round(this.puntosDistancia),
          coleccion: Math.round(this.puntosColeccion),
          entrega: Math.round(this.puntosEntrega),
        },
        gridos: this.gridos,
        // La clave se llama `powerups` porque así se llama la métrica
        // de la misión diaria, que ya está guardada en localStorage.
        powerups: this.regalosAgarrados,
        token: this.token,
        practica: this.practica,
        // Métricas de misiones, récords y medallas.
        sinDanio: this.mejorSinDanio,
        metros: this.metros,
        vehiculos: this.vehiculosUsados.size,
        tabla: this.deptosConTabla,
        deptosCompletos: this.departamentosCompletos.size,
        helados: this.juntados.helado,
        palitos: this.juntados.palito,
        estrellas: this.juntados.estrella,
        /** Dónde arrancó: es lo que repite el "de nuevo" de una práctica. */
        desde: this.desde,
        /** Dónde quedó la carrera: es el "seguir desde acá" del final. */
        deptoFinal: this.recorrido[this.indiceDepto]?.departamento ?? '',
      });
    });
  }

  limpiar() {
    audio.musica(false);
    this.overlayPausa?.destroy();
    this.overlayPausa = null;
    this.input.removeAllListeners();
    this.input.keyboard?.removeAllListeners();
  }
}
