import Phaser from 'phaser';

import {
  CALOR,
  CONOS,
  LANZAMIENTO,
  PARTIDA,
  PUNTOS,
  SCROLL,
  SPAWN,
  VISTA,
} from '../config/config.js';
import { COLOR, HEX, estilo } from '../config/brand.js';
import { T } from '../config/texts.js';
import { armarRecorrido } from '../services/sucursales.js';

import Player from '../objects/Player.js';
import Cone from '../objects/Cone.js';
import Branch from '../objects/Branch.js';
import Obstacle, { TIPOS, tiposDisponibles } from '../objects/Obstacle.js';
import Pickup from '../objects/Pickup.js';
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

    // Acumuladores de spawn, en segundos.
    this.tSucursal = 1.0;
    this.tObstaculo = 2.2;
    this.tConito = 1.0;
    this.tCaja = 5.0;
    this.tArbol = 0.5;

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

    this.events.once('shutdown', () => this.limpiar());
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
    this.jugador = new Player(this, 190, this.alto * 0.42);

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
  }

  construirInput() {
    // Hasta tres dedos: hay que poder mantener apretado a la izquierda y
    // tocar a la derecha al mismo tiempo. Con el default (dos punteros)
    // el segundo toque a veces se pierde.
    this.input.addPointer(2);

    const esDerecha = (p) => p.x > this.scale.width * 0.5;

    this.input.on('pointerdown', (p) => {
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
      this.actualizarDificultad();
      this.actualizarCalor(dt);
      this.spawnear(dt);
    }

    this.moverFondo(dt);
    this.moverMundo(dt);
    this.actualizarTeclado();
    this.jugador.actualizar(dt);
    this.resolverConos();

    if (!this.terminada && this.tiempo >= PARTIDA.duracionMaxima) {
      this.terminar('amanecer');
    }
  }

  actualizarDificultad() {
    this.velocidad = rampa(
      SCROLL.inicial,
      SCROLL.final,
      this.tiempo,
      SCROLL.rampaSegundos,
    );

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
    let tipo = Phaser.Utils.Array.GetRandom(candidatos);

    // Si justo hay una sucursal llegando, no ponemos una antena encima:
    // tapar el objetivo con algo que te mata no es dificultad, es bronca.
    const x = this.ancho + 120;
    if (TIPOS[tipo].anclaje === 'suelo' && x < (this.xLibreHasta ?? -1)) {
      const aereos = candidatos.filter((t) => TIPOS[t].anclaje === 'aire');
      if (aereos.length) tipo = Phaser.Utils.Array.GetRandom(aereos);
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
      return;
    }

    this.ultimoLanzamiento = ahora;
    this.conos -= 1;
    this.hud.setConos(this.conos);
    this.hud.pulsarBoton();

    /** @type {Cone | null} */
    const cono = this.conosGrupo.get(this.jugador.manoX(), this.jugador.manoY());
    if (cono) cono.lanzar(this.jugador.manoX(), this.jugador.manoY());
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
      } else {
        const resultado = objetivo.evaluarImpacto(cono.x);
        objetivo.marcar(resultado);
        if (resultado === 'errada') this.registrarErrada(cono.x, yImpacto);
        else this.registrarAcierto(resultado, objetivo);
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
    const ganado = base * this.combo;

    this.puntaje += ganado;
    this.entregas += 1;
    if (perfecta) this.perfectas += 1;

    this.calor = Math.max(
      0,
      this.calor - (perfecta ? CALOR.bajaPerfecta : CALOR.bajaBuena),
    );

    this.combo = Math.min(PUNTOS.comboMaximo, this.combo + 1);

    this.hud.setPuntaje(this.puntaje);
    this.hud.setCalor(this.calor);
    this.hud.setCombo(this.combo);

    const y = sucursal.y - 190;
    this.hud.flotante(
      sucursal.x,
      y,
      perfecta ? T.entregaPerfecta : T.entregaBuena,
      perfecta ? COLOR.dorado : COLOR.verde,
    );
    this.hud.flotante(sucursal.x, y + 42, `+${ganado}`, COLOR.blanco);

    if (perfecta) this.destelloPerfecta(sucursal.x, sucursal.y - 60);

    this.cameras.main.shake(perfecta ? 90 : 50, perfecta ? 0.004 : 0.002);
  }

  registrarErrada(x, y) {
    this.combo = 1;
    this.hud.setCombo(this.combo);
    this.hud.flotante(x, y - 80, T.entregaErrada, COLOR.gris);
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
    } else {
      this.conitos += 1;
      this.puntaje += PUNTOS.conitoDorado;
      this.hud.setPuntaje(this.puntaje);
    }
    p.recoger();
  }

  chocar() {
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
      this.mostrarOverlayPausa();
    } else {
      this.physics.world.resume();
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
    this.cameras.main.shake(260, 0.012);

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
      });
    });
  }

  limpiar() {
    this.overlayPausa?.destroy();
    this.overlayPausa = null;
    this.input.removeAllListeners();
    this.input.keyboard?.removeAllListeners();
  }
}
