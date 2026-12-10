/**
 * Todos los textos del juego, en español rioplatense uruguayo (voseo).
 *
 * Nada de texto suelto dentro de las escenas: si hay que cambiar una
 * palabra, se cambia acá. Las funciones son para los textos que llevan
 * un número adentro.
 *
 * **Ojo con "cucurucho".** Para el jugador hay una sola palabra, pero en
 * el código son dos cosas distintas que no se pueden unificar:
 *
 *   - `conos`   → el stock que tirás (`CONOS` en config, `this.conos`)
 *   - `conitos` → la moneda dorada (`PUNTOS.conitoDorado`, `getConitos()`)
 *
 * Los nombres internos quedaron como estaban a propósito: unificarlos
 * los haría chocar entre sí, y renombrar la clave de localStorage le
 * borraría los cucuruchos juntados a quien ya jugó.
 */

export const T = {
  // --- carga ---
  cargando: 'Cargando el freezer…',

  // --- menú ---
  menuJugar: 'JUGAR',
  menuComoSeJuega: 'Cómo se juega',
  /** Queda definido porque lo usan textos viejos, pero ya no hay pantalla. */
  menuRanking: 'Ranking',
  menuRecords: 'Récords',
  finPerdidas: (n) =>
    n === 1
      ? 'Se te pasó 1 sucursal sin abastecer'
      : `Se te pasaron ${n} sucursales sin abastecer`,
  menuSonido: 'Sonido',
  /**
   * El título de campaña.
   *
   * Era un render que decía "Estas Fiestas". Ahora se escribe con la
   * tipografía de marca, así que cambiarlo es cambiar esta línea y no
   * pedir un archivo nuevo. **El nombre definitivo lo decide Grido**:
   * esto describe el juego, no es una bajada de campaña aprobada.
   */
  titulo: 'Verano Grido',
  menuBajada: 'Abastecé las heladerías Grido\nen los 19 departamentos',
  menuSkins: 'Mochilas',
  menuLegales: 'Bases y condiciones',
  menuMisiones: 'Misiones',
  menuOpciones: 'Opciones',

  // --- tutorial ---
  tutTitulo: 'Cómo se juega',
  tutVolar: 'Mantené apretado\npara subir',
  tutSoltar: 'Soltá para bajar',
  tutTirar: 'El helado cae solo\nal pasar por el local',
  tutDerretido: 'Volá bajo sobre el local\ny la entrega sale perfecta',
  tutEmpezar: '¡Dale!',
  tutSaltear: 'Saltear',
  tutPaso: (n, total) => `${n} de ${total}`,
  tutSiguiente: 'Siguiente',
  tutIzquierda: 'Tocá donde quieras',
  tutDerecha: 'Sólo esquivá',
  tutDesktop: 'En computadora: espacio o flecha arriba para volar',

  // --- HUD ---
  hudPuntos: 'PUNTOS',
  hudConos: 'CONSERVADORAS',
  hudCalor: 'CALOR',
  hudCombo: (x) => `x${x}`,
  hudDepartamento: (nombre) => `Repartiendo en ${nombre}`,
  /** Avance de la vuelta: 07/98 locales abastecidos. */
  hudAvance: (n, total) => `${String(n).padStart(2, '0')}/${total}`,
  hudCuota: (hechas, cuota) => `${hechas}/${cuota}`,
  /** Cartel al cruzar de ambientación. */
  hudAmbiente: {
    ciudad: 'La ciudad',
    campo: 'El campo',
    playa: 'La costa',
  },
  golpe: '¡Se te cayó la carga!',
  deptoCompleto: (nombre) => `¡${nombre} abastecido!`,
  deptoProximo: (nombre) => `Próximo destino: ${nombre}`,

  // --- feedback de entrega ---
  entregaPerfecta: '¡ENTREGA PERFECTA!',
  entregaBuena: '¡GRIDO ABASTECIDO!',
  entregaErrada: 'Erraste',
  sinConos: '¡Sin conservadoras!',
  recargaConos: '+Conservadoras',

  // --- transformaciones ---
  // El nombre del vehículo sale de vehiculos.js, no de acá: ahí está
  // junto al control que le corresponde, que es lo que hay que leer
  // cuando se toca el balance.
  transformacion: (nombre) => `¡${nombre}!`,
  vehiculoRoto: '¡Se rompió el vehículo!',
  gridoCompleto: '¡G-R-I-D-O completo!',

  // --- práctica (punto 8) ---
  practicaCartel: 'PRÁCTICA · no cuenta para el récord',
  practicaTitulo: 'Practicar',
  practicaBajada:
    'Elegí un departamento que ya hayas visitado.\n' +
    'Las partidas de práctica no cuentan para el récord,\n' +
    'el ranking ni el cupón.',
  practicaVacio: 'Todavía no llegaste a ningún departamento.\n¡Jugá una partida y volvé!',
  /**
   * Dos renglones a propósito: "Seguir desde Tacuarembó" en una sola
   * línea no entra en medio botón sin achicar la tipografía hasta que
   * deja de leerse.
   *
   * @param {string} depto
   */
  practicaSeguir: (depto) => `Seguir desde
${depto}`,
  finPractica: 'Partida de práctica: no cuenta para el récord ni para el cupón',
  menuPracticar: 'Practicar',

  // --- récords y medallas (prioridad Baja del punto 13) ---
  /** @param {string} nombre */
  medallaNueva: (nombre) => `¡Medalla nueva: ${nombre}!`,
  /** @param {number} n */
  medallasNuevas: (n) => `¡${n} medallas nuevas!`,
  /** @param {number} n */
  recordNuevoPersonal: (n) => (n === 1 ? 'Superaste un récord personal' : `Superaste ${n} récords personales`),
  recordsTitulo: 'Récords y medallas',
  recordsVerTodo: 'Ver mis récords',
  recordsMejorPuntaje: 'Mejor puntaje',
  recordsVacio: 'Jugá una partida y acá van a aparecer tus mejores marcas.',
  recordsMedallas: 'Medallas',
  /** @param {number} h @param {number} t */
  recordsMedallasCuenta: (h, t) => `${h} de ${t}`,
  medallaBloqueada: 'Todavía no',
  /** @param {number} n */
  medallaPremio: (n) => `+${n} cucuruchos`,

  // --- cierre de los 19 (punto 12) ---
  cierreTitulo: '¡Lo lograste!',
  cierreTexto:
    'Llevaste el sabor de Grido a todo Uruguay, de la ciudad a la playa.' +
    '\n¡Misión cumplida!',

  puntosDistancia: 'Por distancia',
  puntosColeccion: 'Por coleccionables',
  puntosEntrega: 'Por entregas',
  escudoAguanto: '¡Te salvó el escudo!',

  // --- misiones ---
  misionesTitulo: 'Misiones de hoy',
  misionesBajada: 'Se renuevan todos los días a medianoche',
  misionesPremio: (n) => `+${n} cucuruchos`,
  misionesCompleta: '¡Lista!',
  misionesProgreso: (hecho, meta) => `${hecho} / ${meta}`,
  misionCumplida: '¡Misión cumplida!',

  // --- mochilas / skins ---
  skinsTitulo: 'Tu mochila',
  skinsBajada: 'Juntá cucuruchos dorados para desbloquear',
  skinsElegir: 'Elegir',
  skinsElegida: 'En uso',
  skinsComprar: (precio) => `${precio} cucuruchos`,
  skinsSinConitos: 'Te faltan cucuruchos',
  skinsLogro: 'Completá los 19 departamentos',
  skinsConitos: (n) => `${n} cucuruchos`,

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
  /** Los dos finales. Ninguno es perder: uno es terminarlo. */
  finVuelta: '¡Diste la vuelta al país!',
  finTiempo: 'Se terminó el día',
  /** Quedan por compatibilidad con partidas viejas guardadas. */
  finChoque: 'Se terminó el día',
  finDerretido: 'Se terminó el día',
  finAmanecer: 'Se terminó el día',
  finPuntaje: 'Puntaje',
  finRecord: 'Tu récord',
  finRecordNuevo: '¡Récord nuevo!',
  finDepartamentos: (n) => `${n} de 19 departamentos`,
  finEntregas: (n) => `${n} entregas`,
  finMapa: 'Tu recorrido',
  finConitos: (n) => `+${n} cucuruchos`,
  finDeNuevo: 'JUGAR DE NUEVO',
  finCompartir: 'Compartir',
  finMenu: 'Menú',

  // --- compartir ---
  compartirTitulo: 'Mirá lo que hice',
  compartirTexto: (puntaje, deptos) =>
    `Hice ${puntaje} puntos abasteciendo heladerías Grido en ${deptos} de 19 departamentos. ¿Me ganás?`,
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
  cuponFalta: (locales) =>
    locales === 1
      ? 'Te falta una sucursal para el 10% de descuento'
      : `Te faltan ${locales} sucursales para el 10% de descuento`,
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

/**
 * Nombre de departamento a clave de textura.
 *
 * "Treinta y Tres" -> "treintaytres", "Paysandú" -> "paysandu". Lo usan
 * el Boot (para generar los hitos) y la partida (para pedirlos), así que
 * tiene que vivir en un solo lado: si las dos puntas lo calcularan por
 * su cuenta, un acento de más dejaría un departamento sin paisaje y
 * nadie se daría cuenta hasta verlo en pantalla.
 *
 * @param {string} nombre
 * @returns {string}
 */
export function slugDepartamento(nombre) {
  return nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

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
