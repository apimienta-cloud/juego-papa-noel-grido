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
  menuLegales: 'Bases y condiciones',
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

  // --- compartir ---
  compartirTitulo: 'Mirá lo que hice',
  compartirTexto: (puntaje, deptos) =>
    `Hice ${puntaje} puntos repartiendo conitos Grido en ${deptos} de 19 departamentos. ¿Me ganás?`,
  compartirGuardada: 'Imagen guardada. Subila a tu historia 😉',
  compartirMostrada: 'Mantené apretada la imagen para guardarla en el celu',
  compartirError: 'No pudimos armar la imagen. Probá de nuevo.',
  compartirPreparando: 'Armando la imagen…',
  compartirLinkCopiado: 'Link copiado',

  // --- consentimiento de medición ---
  consentTitulo: 'Medición',
  consentTexto:
    'Usamos Meta Pixel y Google Analytics para saber cuánta gente juega y mejorar la campaña. Vos elegís.',
  consentDetalle:
    'Si aceptás, estas herramientas guardan cookies en tu celular y registran qué pantallas viste y si pediste el cupón. No guardan tu nombre ni tu contacto en esa medición. Si rechazás, el juego funciona exactamente igual y no se carga ninguna de las dos.',
  consentVerMas: 'Qué se mide',
  consentVerMenos: 'Ocultar',
  consentAceptar: 'Aceptar',
  consentRechazar: 'Rechazar',
  consentPrivacidad: 'Privacidad',
  consentCambiar: 'Medición',
  consentOpcAyuda: 'Meta Pixel y Google Analytics',
  consentEstadoSi: 'Aceptada',
  consentEstadoNo: 'Rechazada',

  // --- ranking ---
  rankingTitulo: 'Ranking de la semana',
  rankingBajada: 'Se reinicia los lunes a las 00:00',
  rankingVacio: 'Todavía no jugó nadie esta semana.\n¡Podés ser el primero!',
  rankingSinBackend: 'El ranking se activa cuando Grido conecte la planilla.',
  rankingError: 'No pudimos traer el ranking. Probá de nuevo en un rato.',
  rankingCargando: 'Trayendo el ranking…',
  rankingTuPuesto: (n) => `Tu puesto: ${n}º`,
  rankingFueraDelTop: 'Estás fuera del top 10, pero seguís en carrera',
  rankingEntrar: 'ENTRAR AL RANKING',
  rankingElegiAlias: 'Elegí tu apodo',
  rankingAliasAyuda: 'Lo van a ver todos. Hasta 14 caracteres.',
  rankingAliasCorto: 'Poné al menos 2 caracteres',
  rankingAliasCaracteres: 'Sólo letras, números, espacio, punto y guion',
  rankingAliasFeo: 'Ese apodo no lo podemos mostrar. Probá otro.',
  rankingGuardar: 'Guardar',
  rankingCambiarAlias: 'Cambiar apodo',

  // --- cupón ---
  cuponGanaste: '¡Ganaste un 10% en Grido!',
  cuponFalta: (puntos) => `Te faltan ${puntos} puntos para el 10% de descuento`,
  cuponQuiero: 'QUIERO MI CUPÓN',
  cuponVerMio: 'Ver mi cupón',

  // formulario
  formTitulo: 'Tu 10% de descuento',
  formBajada: 'Completá para recibir tu código. Un cupón por persona.',
  formNombre: 'Nombre y apellido',
  formContacto: 'Email o celular',
  formContactoAyuda: 'Te sirve cualquiera de los dos',
  formDepartamento: 'Departamento',
  formDepartamentoVacio: 'Elegí tu departamento',
  formBases: 'Acepto las bases y condiciones y la política de privacidad',
  formComercial: 'Quiero recibir novedades y promociones de Grido',
  formComercialAyuda: 'Es opcional: el cupón te lo damos igual',
  formEnviar: 'DAME MI CUPÓN',
  formEnviando: 'Generando tu código…',
  formVerLegales: 'Leer bases y condiciones',

  // errores del formulario
  formErrNombre: 'Escribí tu nombre',
  formErrContacto: 'Revisá el email o el celular',
  formErrDepartamento: 'Elegí tu departamento',
  formErrBases: 'Hay que aceptar las bases para poder darte el cupón',
  formErrPuntaje: 'Todavía no llegaste al puntaje del cupón',
  formErrRed: 'No pudimos conectarnos. Fijate el wifi o los datos y probá de nuevo.',
  formErrServidor: 'Algo falló de nuestro lado. Probá de nuevo en un rato.',
  formErrSinBackend: 'El cupón todavía no está activo. Falta que Grido conecte la planilla.',

  // cupón emitido
  cuponTitulo: '¡Listo! Este es tu cupón',
  cuponYaTenias: 'Ya tenías uno, es el mismo de antes',
  cuponComoUsar: 'Mostralo en cualquier sucursal Grido de Uruguay',
  cuponUnaVez: 'Se puede usar una sola vez',
  cuponCopiar: 'Copiar código',
  cuponCopiado: '¡Copiado!',
  cuponGuardar: 'Guardar imagen',
  cuponGuardado: 'Listo, fijate en tus descargas',
  cuponVolver: 'Volver al juego',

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
