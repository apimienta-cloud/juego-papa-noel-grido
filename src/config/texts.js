/**
 * Todos los textos del juego, en español rioplatense uruguayo (voseo).
 *
 * Nada de texto suelto dentro de las escenas: si hay que cambiar una
 * palabra, se cambia acá. Las funciones son para los textos que llevan
 * un número adentro.
 */

export const T = {
  // --- carga ---
  cargando: 'Cargando el freezer…',

  // --- menú ---
  menuJugar: 'JUGAR',
  menuComoSeJuega: 'Cómo se juega',
  menuRanking: 'Ranking',
  menuSonido: 'Sonido',
  menuBajada: 'Repartí conitos Grido\nen los 19 departamentos',
  menuSkins: 'Mochilas',
  menuMisiones: 'Misiones',
  menuOpciones: 'Opciones',

  // --- tutorial ---
  tutTitulo: 'Cómo se juega',
  tutVolar: 'Mantené apretado\npara subir',
  tutSoltar: 'Soltá para bajar',
  tutTirar: 'Tocá acá para\ntirar el cono',
  tutDerretido: 'Ojo con el calor:\ncada entrega lo baja',
  tutEmpezar: '¡Dale!',
  tutSaltear: 'Saltear',
  tutPaso: (n, total) => `${n} de ${total}`,
  tutSiguiente: 'Siguiente',
  tutIzquierda: 'Mitad izquierda',
  tutDerecha: 'Mitad derecha',
  tutDesktop: 'En computadora: espacio para volar, Enter para tirar',

  // --- HUD ---
  hudPuntos: 'PUNTOS',
  hudConos: 'CONOS',
  hudCalor: 'CALOR',
  hudCombo: (x) => `x${x}`,
  hudDepartamento: (nombre) => `Volando sobre ${nombre}`,

  // --- feedback de entrega ---
  entregaPerfecta: '¡PERFECTA!',
  entregaBuena: '¡BUENA!',
  entregaErrada: 'Erraste',
  sinConos: '¡Te quedaste sin conos!',
  recargaConos: '+Conos',

  // --- power-ups ---
  puDoble: 'Cucurucho doble',
  puDobleAyuda: 'Cada entrega vale doble',
  puTurbo: 'Turbo del reno',
  puTurboAyuda: 'Volás rápido y nada te toca',
  puIman: 'Imán',
  puImanAyuda: 'Los conitos vienen solos',
  puEscudo: 'Escudo de frío',
  puEscudoAyuda: 'Aguantás un choque',
  escudoAguanto: '¡Te salvó el escudo!',

  // --- misiones ---
  misionesTitulo: 'Misiones de hoy',
  misionesBajada: 'Se renuevan todos los días a medianoche',
  misionesPremio: (n) => `+${n} conitos`,
  misionesCompleta: '¡Lista!',
  misionesProgreso: (hecho, meta) => `${hecho} / ${meta}`,
  misionCumplida: '¡Misión cumplida!',

  // --- mochilas / skins ---
  skinsTitulo: 'Tu mochila',
  skinsBajada: 'Juntá conitos dorados para desbloquear',
  skinsElegir: 'Elegir',
  skinsElegida: 'En uso',
  skinsComprar: (precio) => `${precio} conitos`,
  skinsSinConitos: 'Te faltan conitos',
  skinsLogro: 'Completá los 19 departamentos',
  skinsConitos: (n) => `${n} conitos`,

  // --- logros ---
  logroLos19: '¡Completaste los 19 departamentos!',
  logroLos19Premio: 'Desbloqueaste la mochila celeste',

  // --- opciones / accesibilidad ---
  opcionesTitulo: 'Opciones',
  opcSonido: 'Música y efectos',
  opcEfectos: 'Efectos reducidos',
  opcEfectosAyuda: 'Menos partículas y sacudidas',
  opcVibracion: 'Vibración',
  opcVibracionAyuda: 'Sólo en Android',
  opcVolver: 'Volver',
  opcSi: 'Sí',
  opcNo: 'No',

  // --- fin de partida ---
  finChoque: 'Te estrellaste',
  finDerretido: 'Se te derritió todo',
  finAmanecer: '¡Amaneció!',
  finPuntaje: 'Puntaje',
  finRecord: 'Tu récord',
  finRecordNuevo: '¡Récord nuevo!',
  finDepartamentos: (n) => `${n} de 19 departamentos`,
  finEntregas: (n) => `${n} entregas`,
  finMapa: 'Tu recorrido',
  finConitos: (n) => `+${n} conitos`,
  finDeNuevo: 'JUGAR DE NUEVO',
  finCompartir: 'Compartir',
  finMenu: 'Menú',

  // --- cupón (fase 3) ---
  cuponGanaste: '¡Ganaste un 10% en Grido!',
  cuponFalta: (puntos) => `Te faltan ${puntos} puntos para el 10% de descuento`,
  cuponQuiero: 'QUIERO MI CUPÓN',

  // --- pausa ---
  pausa: 'PAUSA',
  pausaSeguir: 'Seguir',
  pausaSalir: 'Salir',

  // --- errores ---
  errorGenerico: 'Algo salió mal. Probá de nuevo en un rato.',
  errorSinConexion: 'No hay conexión. Fijate el wifi o los datos.',
};

/** Los 19 departamentos, en el orden en que se recorren por defecto. */
export const DEPARTAMENTOS = [
  'Montevideo',
  'Canelones',
  'Maldonado',
  'Rocha',
  'Treinta y Tres',
  'Cerro Largo',
  'Rivera',
  'Artigas',
  'Salto',
  'Paysandú',
  'Río Negro',
  'Soriano',
  'Colonia',
  'San José',
  'Flores',
  'Florida',
  'Durazno',
  'Tacuarembó',
  'Lavalleja',
];
