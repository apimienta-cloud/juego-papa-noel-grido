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

  // --- tutorial ---
  tutVolar: 'Mantené apretado\npara subir',
  tutSoltar: 'Soltá para bajar',
  tutTirar: 'Tocá acá para\ntirar el cono',
  tutDerretido: 'Ojo con el calor:\ncada entrega lo baja',
  tutEmpezar: '¡Dale!',
  tutSaltear: 'Saltear',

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

  // --- fin de partida ---
  finChoque: 'Te estrellaste',
  finDerretido: 'Se te derritió todo',
  finAmanecer: '¡Amaneció!',
  finPuntaje: 'Puntaje',
  finRecord: 'Tu récord',
  finRecordNuevo: '¡Récord nuevo!',
  finDepartamentos: (n) => `${n} de 19 departamentos`,
  finEntregas: (n) => `${n} entregas`,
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
