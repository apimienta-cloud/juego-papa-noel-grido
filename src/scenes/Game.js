import Phaser from 'phaser';

import {
  CALOR,
  CONOS,
  FUEGOS,
  LANZAMIENTO,
  PARTIDA,
  POWERUPS,
  PUNTOS,
  SCROLL,
  SPAWN,
  VISTA,
} from '../config/config.js';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { T } from '../config/texts.js';
import { armarRecorrido } from '../services/sucursales.js';
import { audio } from '../services/audio.js';
import { evento, EVENTOS } from '../services/analitica.js';
import { getEfectosReducidos, vibrar, contarPartida } from '../services/storage.js';
import { getSkinElegida } from '../services/skins.js';
import { iniciarPartida } from '../services/api.js';

import Player from '../objects/Player.js';
import Cone from '../objects/Cone.js';
import Branch from '../objects/Branch.js';
import Obstacle, { TIPOS, tiposDisponibles, elegirTipo } from '../objects/Obstacle.js';
import Pickup from '../objects/Pickup.js';
import PowerUp, { TIPOS_PU } from '../objects/PowerUp.js';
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

  create() {
    this.ancho = this.scale.width;
    this.alto = this.scale.height;
    this.suelo = this.alto - VISTA.margenSuelo;

    // --- estado de la partida ---
    this.tiempo = 0;
    this.velocidad = SCROLL.inicial;
    this.calor = CALOR.inicial;
    this.puntaje = 0;
    this.combo = 1;
    this.conos = CONOS.inicial;
    this.conitos = 0;
    this.entregas = 0;
    this.perfectas = 0;
    this.terminada = false;
    this.pausado = false;
    this.ultimoLanzamiento = -999;
    this.comboMax = 1;
    this.powerupsAgarrados = 0;
    this.velocidadBase = SCROLL.inicial;

    // Efectos reducidos: sin sacudidas de cámara ni partículas de más.
    // Se lee una sola vez por partida; cambiarlo en medio no tiene sentido.
    this.efectosReducidos = getEfectosReducidos();

    /**
     * Power-ups activos. Para cada uno guardamos cuánto le queda y cuánto
     * duraba, que es lo que el HUD necesita para dibujar la barra.
     * @type {Record<string, {restante:number, duracion:number}>}
     */
    this.activos = {};

    // Acumuladores de spawn, en segundos.
    this.tSucursal = 1.0;
    this.tObstaculo = 2.2;
    this.tConito = 1.0;
    this.tCaja = 5.0;
    this.tArbol = 0.5;
    this.tPowerUp = POWERUPS.cadaInicial * 0.55; // el primero llega temprano
    this.tFuego = FUEGOS.desdeSegundo;

    // --- recorrido por departamentos ---
    this.recorrido = armarRecorrido();
    this.indiceDepto = 0;
    this.indiceSucursal = 0;
    this.departamentosVisitados = new Set();

    this.construirFondo();
    this.construirMundo();
    this.construirInput();

    this.hud = new Hud(this);
    this.hud.setConos(this.conos);
    this.hud.setCalor(this.calor);

    this.anunciarDeptoActual();

    // El audio ya quedó desbloqueado en el menú (hubo un toque para
    // llegar hasta acá), pero lo pedimos de nuevo por si se entró
    // directo a la partida.
    audio.desbloquear();
    audio.musica(true);

    this.pedirToken();

    evento(EVENTOS.inicioPartida, { partida: contarPartida() });

    this.events.once('shutdown', () => this.limpiar());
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

    // Cielo nocturno. Un degradé dibujado una vez; no se repinta nunca.
    const cielo = this.add.graphics().setDepth(0);
    cielo.fillGradientStyle(HEX.nocheProfunda, HEX.nocheProfunda, HEX.azul, HEX.azulClaro, 1);
    cielo.fillRect(0, 0, ancho, alto);

    // Capa de amanecer, invisible hasta los últimos segundos de la partida.
    this.amanecer = this.add.graphics().setDepth(1).setAlpha(0);
    this.amanecer.fillGradientStyle(0x2a1a6e, 0x6a2f7a, 0xff8a4c, 0xffc46b, 1);
    this.amanecer.fillRect(0, 0, ancho, alto);

    // Estrellas con parallax lento.
    this.estrellas = [];
    for (let i = 0; i < 70; i++) {
      const e = this.add
        .image(Phaser.Math.Between(0, ancho), Phaser.Math.Between(20, suelo - 240), 'tex-estrella')
        .setScale(Phaser.Math.FloatBetween(0.6, 1.6))
        .setAlpha(Phaser.Math.FloatBetween(0.35, 1))
        .setDepth(2);
      this.estrellas.push(e);
      // Titilan a destiempo: le da vida al cielo sin costar nada.
      this.tweens.add({
        targets: e,
        alpha: 0.15,
        duration: Phaser.Math.Between(900, 2400),
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 2000),
      });
    }

    // Silueta de ciudad al fondo.
    this.skyline = this.add
      .tileSprite(0, suelo - 220, ancho, 260, 'tex-skyline')
      .setOrigin(0, 0)
      .setDepth(3)
      .setAlpha(0.9);

    // Suelo.
    this.piso = this.add
      .tileSprite(0, suelo, ancho, 180, 'tex-suelo')
      .setOrigin(0, 0)
      .setDepth(8);

    // La guirnalda vive en el menú y en el fin de partida, no acá: durante
    // la partida compite con el HUD por la franja de arriba, que es
    // justamente donde el jugador va a leer el puntaje y el calor.
  }

  construirMundo() {
    // x = 160 sobre 720 es el 22% del ancho: el personaje va en el primer
    // cuarto de pantalla para que se vea lo que viene con tiempo.
    this.jugador = new Player(this, 160, this.alto * 0.42, getSkinElegida().textura);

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

    this.powerups = this.physics.add.group({
      classType: PowerUp,
      maxSize: 6,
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

    this.physics.add.overlap(this.jugador, this.powerups, (_j, pu) => {
      if (!this.terminada && pu.active) this.agarrarPowerUp(pu);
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

    const esDerecha = (p) => p.x > this.scale.width * 0.5;

    this.input.on('pointerdown', (p) => {
      audio.desbloquear();
      if (this.pausado || this.terminada) return;
      if (esDerecha(p)) this.tirarCono();
      else this.jugador.empujando = true;
    });

    this.input.on('pointerup', (p) => {
      if (!esDerecha(p)) this.soltarSiNoQuedanDedos();
    });

    this.input.on('pointerupoutside', () => this.soltarSiNoQuedanDedos());

    // Teclado, para desktop.
    const teclas = this.input.keyboard;
    if (teclas) {
      this.teclaVolar = teclas.addKeys('SPACE,UP,W');
      teclas.on('keydown-ENTER', () => this.tirarCono());
      teclas.on('keydown-X', () => this.tirarCono());
      teclas.on('keydown-DOWN', () => this.tirarCono());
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
      this.actualizarPowerUps(dt);
      this.actualizarDificultad();
      this.actualizarCalor(dt);
      this.spawnear(dt);
    }

    this.moverFondo(dt);
    this.moverMundo(dt);
    this.actualizarTeclado();
    this.jugador.actualizar(dt);
    this.resolverConos();
    if (this.tieneActivo('iman')) this.atraerConitos(dt);

    if (!this.terminada && this.tiempo >= PARTIDA.duracionMaxima) {
      this.terminar('amanecer');
    }
  }

  actualizarDificultad() {
    this.velocidadBase = rampa(
      SCROLL.inicial,
      SCROLL.final,
      this.tiempo,
      SCROLL.rampaSegundos,
    );

    // El turbo acelera el mundo entero. Como además te hace invulnerable,
    // es puro puntaje: pasás más sucursales por segundo.
    this.velocidad = this.tieneActivo('turbo')
      ? this.velocidadBase * POWERUPS.turbo.multiplicadorVelocidad
      : this.velocidadBase;

    // El cielo empieza a aclarar antes del final: avisa que se termina.
    if (this.tiempo >= PARTIDA.amanecerDesde) {
      const t = Phaser.Math.Clamp(
        (this.tiempo - PARTIDA.amanecerDesde) /
          (PARTIDA.duracionMaxima - PARTIDA.amanecerDesde),
        0,
        1,
      );
      this.amanecer.setAlpha(t * 0.85);
    }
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

    if (this.calor >= CALOR.max) this.terminar('derretido');
  }

  actualizarTeclado() {
    if (!this.teclaVolar || this.terminada) return;
    const apretada =
      this.teclaVolar.SPACE.isDown || this.teclaVolar.UP.isDown || this.teclaVolar.W.isDown;
    if (apretada) this.jugador.empujando = true;
    else if (!this.input.manager.pointers.some((p) => p.isDown && p.x <= this.scale.width * 0.5)) {
      this.jugador.empujando = false;
    }
  }

  moverFondo(dt) {
    this.piso.tilePositionX += this.velocidad * dt;
    this.skyline.tilePositionX += this.velocidad * 0.3 * dt;

    for (const e of this.estrellas) {
      e.x -= this.velocidad * 0.06 * dt;
      if (e.x < -4) {
        e.x = this.ancho + 4;
        e.y = Phaser.Math.Between(20, this.suelo - 240);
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

    for (const pu of this.powerups.getChildren()) {
      if (!pu.active) continue;
      pu.avanzar(dt, v, this.tiempo);
      if (pu.afuera()) pu.guardar();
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
      this.spawnSucursal();
      this.tSucursal = rampa(
        SPAWN.sucursalInicial,
        SPAWN.sucursalFinal,
        tiempo,
        SPAWN.rampaSegundos,
      );
    }

    this.tObstaculo -= dt;
    if (this.tObstaculo <= 0) {
      this.spawnObstaculo();
      this.tObstaculo = rampa(
        SPAWN.obstaculoInicial,
        SPAWN.obstaculoFinal,
        tiempo,
        SPAWN.rampaSegundos,
      );
    }

    this.tConito -= dt;
    if (this.tConito <= 0) {
      this.spawnConitos();
      this.tConito = SPAWN.conitoDorado + Math.random() * 1.2;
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

    this.tPowerUp -= dt;
    if (this.tPowerUp <= 0) {
      this.spawnPowerUp();
      this.tPowerUp = rampa(
        POWERUPS.cadaInicial,
        POWERUPS.cadaFinal,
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

  /** Siguiente sucursal del recorrido, avanzando de departamento cuando toca. */
  proximaSucursal() {
    if (!this.recorrido.length) return null;

    let tramo = this.recorrido[this.indiceDepto];
    if (this.indiceSucursal >= tramo.sucursales.length) {
      this.indiceDepto = (this.indiceDepto + 1) % this.recorrido.length;
      this.indiceSucursal = 0;
      tramo = this.recorrido[this.indiceDepto];
      this.anunciarDeptoActual();
    }

    const s = tramo.sucursales[this.indiceSucursal];
    this.indiceSucursal += 1;
    return s;
  }

  anunciarDeptoActual() {
    const tramo = this.recorrido[this.indiceDepto];
    if (!tramo) return;
    this.departamentosVisitados.add(tramo.departamento);
    this.hud?.anunciarDepartamento(tramo.departamento);
  }

  spawnSucursal() {
    const datos = this.proximaSucursal();
    if (!datos) return;
    const x = this.ancho + 170;
    this.sucursales.push(new Branch(this, x, datos));
    // Ventana sin obstáculos de suelo, para que el local sea alcanzable.
    this.xLibreHasta = x + 230;
  }

  spawnObstaculo() {
    const candidatos = tiposDisponibles(this.tiempo);
    let tipo = elegirTipo(candidatos);

    // Si justo hay una sucursal llegando, no ponemos una antena encima:
    // tapar el objetivo con algo que te mata no es dificultad, es bronca.
    const x = this.ancho + 120;
    if (TIPOS[tipo].anclaje === 'suelo' && x < (this.xLibreHasta ?? -1)) {
      const aereos = candidatos.filter((t) => TIPOS[t].anclaje === 'aire');
      if (aereos.length) tipo = elegirTipo(aereos);
      else return;
    }

    /** @type {Obstacle | null} */
    const o = this.obstaculos.get(x, 0);
    if (o) o.aparecer(tipo, x);
  }

  /** Los conitos dorados salen en arcos, como en cualquier runner. */
  spawnConitos() {
    const cantidad = Phaser.Math.Between(3, 6);
    const baseY = Phaser.Math.Between(VISTA.techo + 140, this.suelo - 220);
    const x0 = this.ancho + 60;

    for (let i = 0; i < cantidad; i++) {
      /** @type {Pickup | null} */
      const p = this.pickups.get(x0, baseY);
      if (!p) break;
      const arco = Math.sin((i / (cantidad - 1 || 1)) * Math.PI) * 90;
      p.aparecer('conito', x0 + i * 62, baseY - arco);
    }
  }

  spawnCaja() {
    const x = this.ancho + 80;
    /** @type {Pickup | null} */
    const p = this.pickups.get(x, 0);
    if (p) p.aparecer('caja', x);
  }

  spawnPowerUp() {
    // No repetimos el que ya está activo: agarrar un escudo teniendo
    // escudo es un premio que no se siente.
    const candidatos = TIPOS_PU.filter((t) => !this.tieneActivo(t));
    if (!candidatos.length) return;

    const tipo = Phaser.Utils.Array.GetRandom(candidatos);
    const x = this.ancho + 90;
    /** @type {PowerUp | null} */
    const pu = this.powerups.get(x, 0);
    if (pu) pu.aparecer(tipo, x);
  }

  spawnFuego() {
    /** @type {Firework | null} */
    const f = this.fuegos.get(this.ancho + 120, 0);
    if (f) f.aparecer();
  }

  spawnArbol() {
    const a = this.add
      .image(this.ancho + 60, this.suelo + 18, 'arbol')
      .setOrigin(0.5, 1)
      .setDepth(7)
      .setScale(Phaser.Math.FloatBetween(0.45, 0.75));
    this.arboles.push(a);
  }

  // ======================================================================
  // Entregas
  // ======================================================================

  tirarCono() {
    if (this.terminada || this.pausado || !this.jugador.vivo) return;

    const ahora = this.time.now;
    if (ahora - this.ultimoLanzamiento < LANZAMIENTO.cadencia) return;

    if (this.conos <= 0) {
      this.hud.flotante(this.jugador.x, this.jugador.y - 90, T.sinConos, COLOR.rojo);
      audio.sfx('sinConos');
      return;
    }

    this.ultimoLanzamiento = ahora;
    this.conos -= 1;
    this.hud.setConos(this.conos);
    this.hud.pulsarBoton();

    /** @type {Cone | null} */
    const cono = this.conosGrupo.get(this.jugador.manoX(), this.jugador.manoY());
    if (cono) cono.lanzar(this.jugador.manoX(), this.jugador.manoY());
    audio.sfx('boton');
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
    const ganado = base * this.combo * (this.tieneActivo('doble') ? 2 : 1);

    this.puntaje += ganado;
    this.entregas += 1;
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
    const brillo = this.add
      .image(x, y, 'tex-brillo')
      .setDepth(15)
      .setScale(0.4)
      .setTint(HEX.dorado)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.tweens.add({
      targets: brillo,
      scale: 2.4,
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
    } else {
      this.conitos += 1;
      this.puntaje += PUNTOS.conitoDorado;
      this.hud.setPuntaje(this.puntaje);
      audio.sfx('conito');
    }
    p.recoger();
  }

  // ======================================================================
  // Power-ups
  // ======================================================================

  /** @param {string} tipo */
  tieneActivo(tipo) {
    return (this.activos[tipo]?.restante ?? 0) > 0;
  }

  /** @param {PowerUp} pu */
  agarrarPowerUp(pu) {
    const tipo = pu.tipo;
    pu.recoger();

    this.powerupsAgarrados += 1;
    this.activarPowerUp(tipo);

    const etiquetas = {
      doble: T.puDoble,
      turbo: T.puTurbo,
      iman: T.puIman,
      escudo: T.puEscudo,
    };
    this.hud.flotante(pu.x, pu.y - 40, etiquetas[tipo], COLOR.dorado);
    this.volarAlIndicador(tipo, pu.x, pu.y);
    audio.sfx('powerup');
    vibrar([18, 40, 18]);
  }

  /**
   * La chapita del power-up vuela hasta su fila del HUD.
   *
   * Es la respuesta a "¿y esto dónde se ve?": el primer power-up que
   * agarrás te enseña dónde mirar el tiempo que te queda, sin un tutorial.
   *
   * @param {string} tipo
   * @param {number} x
   * @param {number} y
   */
  volarAlIndicador(tipo, x, y) {
    if (this.efectosReducidos) return;

    const destino = this.hud.posicionIndicador(tipo);
    if (!destino) return;

    const chapa = this.add
      .image(x, y, `tex-pu-${tipo}`)
      .setDisplaySize(64, 64)
      .setDepth(120);

    this.tweens.add({
      targets: chapa,
      x: destino.x,
      y: destino.y,
      displayWidth: 38,
      displayHeight: 38,
      duration: 420,
      ease: 'Cubic.easeIn',
      onComplete: () => chapa.destroy(),
    });
  }

  /** @param {string} tipo */
  activarPowerUp(tipo) {
    const duracion = POWERUPS[tipo].duracion;
    this.activos[tipo] = { restante: duracion, duracion };
    if (tipo === 'escudo') this.jugador.setEscudo(true);
    this.hud.setPowerUps(this.activos);
  }

  actualizarPowerUps(dt) {
    let cambio = false;

    // `for...in` y no `Object.entries`: esto corre a 60 fps y `entries`
    // arma un array por clave en cada frame.
    //
    // Tampoco se puede cachear la lista de claves: `activos` arranca
    // vacío y se le van agregando los power-ups cuando se agarran, y la
    // gracia posterior al escudo aparece recién en un choque. Cachearla
    // en el primer frame dejaba la lista vacía para siempre y nada
    // caducaba nunca: el turbo quedaba pegado y la gracia te hacía
    // invulnerable el resto de la partida.
    for (const tipo in this.activos) {
      const estado = this.activos[tipo];
      if (estado.restante <= 0) continue;
      estado.restante -= dt;
      cambio = true;
      if (estado.restante <= 0) {
        estado.restante = 0;
        if (tipo === 'escudo') this.jugador.setEscudo(false);
      }
    }

    if (cambio) this.hud.setPowerUps(this.activos);
  }

  /**
   * Imán: los conitos dorados cercanos vienen solos.
   *
   * Es movimiento directo y no fuerza de física porque los pickups no
   * tienen gravedad ni velocidad propia: los mueve `moverMundo`. Acá
   * simplemente los corremos hacia el jugador además de eso.
   */
  atraerConitos(dt) {
    const { radio, fuerza } = POWERUPS.iman;
    const jx = this.jugador.x;
    const jy = this.jugador.y;

    for (const p of this.pickups.getChildren()) {
      if (!p.active || p.tipo !== 'conito') continue;

      const dx = jx - p.x;
      const dy = jy - p.y;
      const d = Math.hypot(dx, dy);
      if (d > radio || d < 1) continue;

      // Cuanto más cerca, más rápido: el conito "salta" a la mano.
      const paso = (fuerza * dt * (1 - d / radio)) + fuerza * dt * 0.35;
      p.x += (dx / d) * paso;
      p.y += (dy / d) * paso;
      p.yBase = p.y; // si no, el bamboleo lo devuelve a su altura original
    }
  }

  chocar() {
    // El turbo te hace pasar por arriba de todo: es el power-up más
    // poderoso y por eso es el más corto.
    if (this.tieneActivo('turbo')) return;

    // El escudo de frío se gasta en un choque y te deja seguir.
    if (this.tieneActivo('escudo')) {
      this.activos.escudo.restante = 0;
      this.jugador.setEscudo(false);
      this.hud.setPowerUps(this.activos);
      this.hud.flotante(this.jugador.x, this.jugador.y - 90, T.escudoAguanto, COLOR.celeste);
      audio.sfx('powerup');
      this.sacudir(180, 0.008);
      vibrar([30, 50, 30]);
      // Medio segundo de gracia, si no el mismo obstáculo te mata en el
      // frame siguiente y el escudo no habría servido para nada.
      this.activos.gracia = { restante: 0.6, duracion: 0.6 };
      return;
    }

    if (this.tieneActivo('gracia')) return;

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

  /** @param {'choque'|'derretido'|'amanecer'} motivo */
  terminar(motivo) {
    if (this.terminada) return;
    this.terminada = true;
    this.motivo = motivo;

    this.jugador.morir();
    this.sacudir(260, 0.012);
    audio.sfx(motivo === 'derretido' ? 'derretido' : 'choque');
    audio.musica(false);
    vibrar(motivo === 'amanecer' ? 20 : 120);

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
        duracion: Math.round(this.tiempo),
        comboMax: this.comboMax,
        powerups: this.powerupsAgarrados,
        token: this.token,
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
