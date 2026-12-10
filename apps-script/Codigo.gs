/**
 * Backend del juego de Navidad de Grido.
 *
 * Google Apps Script publicado como Web App, con una Google Sheet como base
 * de datos. Ver README.md de esta carpeta para el paso a paso de publicación.
 *
 * ---------------------------------------------------------------------------
 * UNA COSA IMPORTANTE SOBRE CORS
 * ---------------------------------------------------------------------------
 * Apps Script no responde el preflight OPTIONS. Si el navegador manda un POST
 * con `Content-Type: application/json`, el navegador dispara un preflight y la
 * llamada falla, sin importar lo que devuelva este archivo.
 *
 * La solución es que el frontend mande `Content-Type: text/plain;charset=utf-8`
 * (eso lo convierte en "simple request" y no hay preflight) con el JSON en el
 * cuerpo. Acá lo parseamos a mano. Está implementado así en
 * `src/services/api.js`; si alguien lo "arregla" a application/json, se rompe.
 * ---------------------------------------------------------------------------
 */

// ===========================================================================
// Configuración
// ===========================================================================

/** Propiedades que hay que cargar a mano en Configuración del proyecto. */
const PROP = PropertiesService.getScriptProperties();

/** Clave para firmar los tokens. Si no está, el script se niega a funcionar. */
function secreto_() {
  const s = PROP.getProperty('SECRETO');
  if (!s) throw new Error('Falta la propiedad SECRETO');
  return s;
}

const CONFIG = {
  /**
   * Sucursales abastecidas que hacen falta para el cupón. Tiene que
   * coincidir con CUPON.sucursales del juego.
   *
   * Era un puntaje mínimo. Cambió cuando la partida dejó de ser una
   * carrera de noventa segundos y pasó a ser la vuelta al país: con
   * quince minutos de juego el puntaje depende demasiado de la suerte
   * con las transformaciones, y las sucursales son lo que el jugador
   * entiende que hizo.
   */
  sucursalesCupon: 18,

  /** Hasta cuándo vale el cupón (formato ISO, zona horaria de Uruguay). */
  venceEl: '2027-01-31',

  /**
   * Duración máxima de una partida, en segundos. Viene de
   * PARTIDA.duracionMaxima (330) con aire para la latencia del cierre.
   *
   * Es anticheat: una partida más larga que esto no pudo existir. Si se
   * vuelve a cambiar el largo del recorrido, hay que tocar esto o el
   * backend empieza a rechazar partidas legítimas.
   */
  duracionMaxima: 360,

  /**
   * Techo de puntaje por segundo que aceptamos como humanamente posible.
   *
   * Cálculo: una entrega perfecta con combo x8 y cucurucho doble son
   * 150 × 8 × 2 = 2400 puntos, y en el mejor de los casos entra una entrega
   * cada 2,5 s ≈ 960 puntos/s. Dejamos 1200 de margen: queremos cortar al que
   * manda 999.999, no al que juega muy bien.
   */
  puntosPorSegundo: 1200,

  /** Piso absoluto: por debajo de esto no miramos la relación con el tiempo. */
  puntajeLibre: 500,

  /** Minutos que vale un token de partida. */
  minutosToken: 30,

  /** Zona horaria para la semana del ranking y las fechas de la planilla. */
  zona: 'America/Montevideo',

  /** Cuántos entran al top. */
  topRanking: 10,
};

/** Alfabeto de los códigos: sin 0/O ni 1/I/L, que se leen mal por teléfono. */
const ALFABETO = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Nombres de las pestañas y sus encabezados. Se crean solas si no existen. */
const HOJAS = {
  Partidas: ['fecha', 'semana', 'puntaje', 'duracion', 'entregas', 'perfectas', 'departamentos', 'alias', 'departamento', 'dispositivo'],
  Leads: ['fecha', 'nombre', 'contacto', 'tipoContacto', 'departamento', 'aceptaBases', 'aceptaComercial', 'codigo'],
  Cupones: ['codigo', 'fecha', 'contacto', 'nombre', 'departamento', 'puntaje', 'vence', 'estado'],
  Canjes: ['fecha', 'codigo', 'sucursal', 'quien'],
  Ranking: ['semana', 'puesto', 'alias', 'departamento', 'puntaje', 'fecha'],
};

// ===========================================================================
// Entradas HTTP
// ===========================================================================

/**
 * GET: sólo lecturas, para poder probar desde el navegador.
 * Ej.: ?accion=ranking   ?accion=ping
 */
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    switch (p.accion) {
      case 'ping':
        return json_({ ok: true, hora: new Date().toISOString() });
      case 'ranking':
        return json_(ranking_(p));
      case 'validar':
        return json_(validar_(p));
      default:
        return json_({ ok: false, error: 'accion desconocida' });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/** POST: todo lo que escribe. El cuerpo es JSON mandado como text/plain. */
function doPost(e) {
  try {
    const cuerpo = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const p = JSON.parse(cuerpo);

    switch (p.accion) {
      case 'iniciarPartida':
        return json_(iniciarPartida_());
      case 'terminarPartida':
        return json_(terminarPartida_(p));
      case 'pedirCupon':
        return json_(pedirCupon_(p));
      case 'ranking':
        return json_(ranking_(p));
      case 'validar':
        return json_(validar_(p));
      case 'canjear':
        return json_(canjear_(p));
      default:
        return json_({ ok: false, error: 'accion desconocida' });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/** @param {object} obj */
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

// ===========================================================================
// Tokens firmados
// ===========================================================================
//
// No guardamos sesiones en ningún lado: el token lleva su propio contenido y
// la firma HMAC es lo que impide que lo inventen. Guardar sesiones en la Sheet
// costaría una escritura por partida empezada, que es el doble de escrituras
// de las que necesitamos y lo primero que haría reventar la cuota diaria.

function base64url_(bytes) {
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '');
}

function firmar_(texto) {
  return base64url_(Utilities.computeHmacSha256Signature(texto, secreto_()));
}

/** @param {object} datos @returns {string} */
function emitirToken_(datos) {
  const cuerpo = base64url_(Utilities.newBlob(JSON.stringify(datos)).getBytes());
  return cuerpo + '.' + firmar_(cuerpo);
}

/**
 * Verifica firma y antigüedad.
 * @returns {object|null} el contenido, o null si no vale
 */
function leerToken_(token) {
  if (!token || typeof token !== 'string') return null;

  const partes = token.split('.');
  if (partes.length !== 2) return null;

  if (firmar_(partes[0]) !== partes[1]) return null;

  let datos;
  try {
    datos = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(partes[0])).getDataAsString());
  } catch (err) {
    return null;
  }

  const edad = Date.now() - (datos.t || 0);
  if (edad < 0 || edad > CONFIG.minutosToken * 60 * 1000) return null;

  return datos;
}

/**
 * Marca un nonce como usado. Devuelve false si ya estaba.
 *
 * Usamos CacheService y no la Sheet porque esto se consulta en cada partida
 * terminada y escribir una fila por cada una sería tirar la cuota a la basura.
 * El cache de Apps Script dura como mucho 6 horas, que es mucho más que los
 * 30 minutos que vale un token.
 */
function marcarUsado_(nonce) {
  const cache = CacheService.getScriptCache();
  const clave = 'n:' + nonce;
  if (cache.get(clave)) return false;
  cache.put(clave, '1', 21600);
  return true;
}

// ===========================================================================
// Hojas
// ===========================================================================

function libro_() {
  const id = PROP.getProperty('SHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

/** Devuelve la pestaña, creándola con encabezados si hace falta. */
function hoja_(nombre) {
  const ss = libro_();
  let h = ss.getSheetByName(nombre);
  if (!h) {
    h = ss.insertSheet(nombre);
    h.appendRow(HOJAS[nombre]);
    h.setFrozenRows(1);
  }
  return h;
}

/** Todas las filas de una pestaña como objetos, sin el encabezado. */
function filas_(nombre) {
  const h = hoja_(nombre);
  const datos = h.getDataRange().getValues();
  if (datos.length < 2) return [];

  const cols = datos[0];
  return datos.slice(1).map(function (fila) {
    const o = {};
    cols.forEach(function (c, i) {
      o[c] = fila[i];
    });
    return o;
  });
}

// ===========================================================================
// Fechas y semanas
// ===========================================================================

function ahora_() {
  return new Date();
}

function fechaIso_(d) {
  return Utilities.formatDate(d, CONFIG.zona, "yyyy-MM-dd'T'HH:mm:ss");
}

/**
 * Clave de la semana del ranking: el lunes de esa semana, en hora uruguaya.
 *
 * El ranking se reinicia los lunes a las 00:00 de Uruguay, así que la semana
 * es simplemente "qué lunes le corresponde a esta fecha". Calcularlo con el
 * lunes y no con el número ISO de semana evita los líos de fin de año.
 */
function semanaDe_(d) {
  const diaSemana = Number(Utilities.formatDate(d, CONFIG.zona, 'u')); // 1 = lunes
  const soloFecha = Utilities.formatDate(d, CONFIG.zona, 'yyyy-MM-dd');
  const partes = soloFecha.split('-').map(Number);

  // Usamos UTC para restar días sin que el horario de verano mueva nada.
  const base = Date.UTC(partes[0], partes[1] - 1, partes[2]);
  const lunes = new Date(base - (diaSemana - 1) * 86400000);

  return Utilities.formatDate(lunes, 'UTC', 'yyyy-MM-dd');
}

// ===========================================================================
// Acciones
// ===========================================================================

/** Arranca una partida: devuelve el token que después hay que presentar. */
function iniciarPartida_() {
  const nonce = Utilities.getUuid();
  return {
    ok: true,
    token: emitirToken_({ n: nonce, t: Date.now(), k: 'partida' }),
  };
}

/**
 * Cierra una partida.
 *
 * Valida que el token sea nuestro, que no se haya usado, y que el puntaje sea
 * alcanzable en el tiempo real que pasó entre que se pidió el token y ahora.
 * Si viene alias, además entra al ranking de la semana.
 */
function terminarPartida_(p) {
  const datos = leerToken_(p.token);
  if (!datos || datos.k !== 'partida') return { ok: false, error: 'token' };
  if (!marcarUsado_(datos.n)) return { ok: false, error: 'repetido' };

  const puntaje = Math.round(Number(p.puntaje) || 0);
  const duracion = Math.round(Number(p.duracion) || 0);
  const entregas = Math.round(Number(p.entregas) || 0);

  const motivo = implausible_(puntaje, duracion, Date.now() - datos.t);
  if (motivo) return { ok: false, error: 'implausible', motivo: motivo };

  const fecha = ahora_();
  const semana = semanaDe_(fecha);
  const alias = limpiarAlias_(p.alias);
  const departamento = String(p.departamento || '').slice(0, 40);

  hoja_('Partidas').appendRow([
    fechaIso_(fecha),
    semana,
    puntaje,
    duracion,
    entregas,
    Math.round(Number(p.perfectas) || 0),
    Math.round(Number(p.departamentos) || 0),
    alias || '',
    departamento,
    String(p.dispositivo || '').slice(0, 64),
  ]);

  const resultado = { ok: true, semana: semana };

  if (alias) {
    resultado.puesto = puestoDe_(semana, puntaje);
    resultado.alias = alias;
  }

  // Vale para pedir el cupón: lleva las entregas firmadas, así el
  // formulario no puede decir que abasteció 40 sucursales cuando
  // abasteció 3. Se sigue guardando el puntaje para la planilla.
  if (entregas >= CONFIG.sucursalesCupon) {
    resultado.vale = emitirToken_({
      n: Utilities.getUuid(),
      t: Date.now(),
      k: 'cupon',
      p: puntaje,
      e: entregas,
    });
  }

  return resultado;
}

/**
 * ¿Este puntaje es posible en este tiempo?
 * @returns {string} motivo del rechazo, o '' si pasa
 */
function implausible_(puntaje, duracion, transcurridoMs) {
  if (puntaje < 0 || duracion < 0) return 'negativo';
  if (puntaje <= CONFIG.puntajeLibre) return '';
  if (duracion > CONFIG.duracionMaxima) return 'duracion';

  // La partida no puede haber durado más que el tiempo real transcurrido.
  // Dejamos 3 s de colchón por la latencia de las dos llamadas.
  if (duracion * 1000 > transcurridoMs + 3000) return 'viajeEnElTiempo';

  if (puntaje > duracion * CONFIG.puntosPorSegundo) return 'puntaje';

  return '';
}

/** Puesto que le correspondería a este puntaje en la semana. */
function puestoDe_(semana, puntaje) {
  const mejores = partidasDeLaSemana_(semana);
  let mejor = 1;
  for (let i = 0; i < mejores.length; i++) {
    if (mejores[i].puntaje > puntaje) mejor++;
  }
  return mejor;
}

/** El mejor puntaje de cada alias en una semana, ordenado de mayor a menor. */
function partidasDeLaSemana_(semana) {
  const porAlias = {};

  filas_('Partidas').forEach(function (f) {
    if (String(f.semana) !== semana) return;
    const alias = String(f.alias || '').trim();
    if (!alias) return;

    const puntaje = Number(f.puntaje) || 0;
    if (!porAlias[alias] || puntaje > porAlias[alias].puntaje) {
      porAlias[alias] = {
        alias: alias,
        departamento: String(f.departamento || ''),
        puntaje: puntaje,
      };
    }
  });

  return Object.keys(porAlias)
    .map(function (k) {
      return porAlias[k];
    })
    .sort(function (a, b) {
      return b.puntaje - a.puntaje;
    });
}

/**
 * Top de la semana. Si viene `alias`, además devuelve su puesto aunque esté
 * fuera del top, que es la parte que hace que la gente vuelva a jugar.
 */
function ranking_(p) {
  const semana = p && p.semana ? String(p.semana) : semanaDe_(ahora_());
  const todos = partidasDeLaSemana_(semana);

  const top = todos.slice(0, CONFIG.topRanking).map(function (r, i) {
    return { puesto: i + 1, alias: r.alias, departamento: r.departamento, puntaje: r.puntaje };
  });

  const resultado = { ok: true, semana: semana, top: top, total: todos.length };

  const alias = p && p.alias ? limpiarAlias_(p.alias) : '';
  if (alias) {
    for (let i = 0; i < todos.length; i++) {
      if (todos[i].alias === alias) {
        resultado.yo = {
          puesto: i + 1,
          alias: todos[i].alias,
          departamento: todos[i].departamento,
          puntaje: todos[i].puntaje,
        };
        break;
      }
    }
  }

  return resultado;
}

/**
 * Emite el cupón.
 *
 * Un cupón por contacto. Si el mismo mail vuelve a pedir, le devolvemos el
 * que ya tenía en vez de un error: perdió el mail, no está haciendo trampa.
 */
function pedirCupon_(p) {
  const vale = leerToken_(p.vale);
  if (!vale || vale.k !== 'cupon') return { ok: false, error: 'token' };
  if (Number(vale.e) < CONFIG.sucursalesCupon) return { ok: false, error: 'entregas' };

  const nombre = String(p.nombre || '').trim().slice(0, 60);
  const departamento = String(p.departamento || '').trim().slice(0, 40);
  const contactoCrudo = String(p.contacto || '').trim();
  const contacto = normalizarContacto_(contactoCrudo);

  if (nombre.length < 2) return { ok: false, error: 'nombre' };
  if (!contacto.valido) return { ok: false, error: 'contacto' };
  if (!departamento) return { ok: false, error: 'departamento' };
  if (p.aceptaBases !== true) return { ok: false, error: 'bases' };

  // El consentimiento comercial es opcional a propósito: la Ley 18.331 pide
  // que sea separado y libre. Si lo hiciéramos obligatorio para dar el cupón
  // dejaría de ser consentimiento.
  const aceptaComercial = p.aceptaComercial === true;

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    const existente = cuponDe_(contacto.valor);
    if (existente) {
      return {
        ok: true,
        yaTenias: true,
        codigo: existente.codigo,
        vence: String(existente.vence),
      };
    }

    const codigo = codigoLibre_();
    const fecha = ahora_();

    hoja_('Cupones').appendRow([
      codigo,
      fechaIso_(fecha),
      contacto.valor,
      nombre,
      departamento,
      Number(vale.p),
      CONFIG.venceEl,
      'emitido',
    ]);

    hoja_('Leads').appendRow([
      fechaIso_(fecha),
      nombre,
      contacto.valor,
      contacto.tipo,
      departamento,
      true,
      aceptaComercial,
      codigo,
    ]);

    return { ok: true, codigo: codigo, vence: CONFIG.venceEl };
  } finally {
    lock.releaseLock();
  }
}

/** Busca el cupón de un contacto ya normalizado. */
function cuponDe_(contacto) {
  const todos = filas_('Cupones');
  for (let i = 0; i < todos.length; i++) {
    if (String(todos[i].contacto) === contacto) return todos[i];
  }
  return null;
}

/** Código nuevo que no exista todavía. */
function codigoLibre_() {
  const usados = {};
  filas_('Cupones').forEach(function (f) {
    usados[String(f.codigo)] = true;
  });

  for (let intento = 0; intento < 50; intento++) {
    let sufijo = '';
    const bytes = Utilities.getUuid().replace(/-/g, '');
    for (let i = 0; i < 5; i++) {
      sufijo += ALFABETO.charAt(parseInt(bytes.substr(i * 2, 2), 16) % ALFABETO.length);
    }
    const codigo = 'GRIDO-XMAS-' + sufijo;
    if (!usados[codigo]) return codigo;
  }

  throw new Error('No se pudo generar un código libre');
}

/**
 * Normaliza email o celular uruguayo.
 *
 * El celular se guarda sin espacios ni guiones y con el 0 de adelante sacado,
 * así `099 123 456`, `099123456` y `+598 99 123 456` son la misma persona y
 * no se llevan tres cupones.
 */
function normalizarContacto_(valor) {
  const v = String(valor || '').trim().toLowerCase();

  if (v.indexOf('@') >= 0) {
    const ok = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(v);
    return { valido: ok, valor: v, tipo: 'email' };
  }

  let digitos = v.replace(/[^0-9]/g, '');
  if (digitos.indexOf('598') === 0) digitos = digitos.slice(3);
  if (digitos.indexOf('0') === 0) digitos = digitos.slice(1);

  // Celular uruguayo sin el 0: 9 seguido de 7 dígitos.
  const ok = /^9[0-9]{7}$/.test(digitos);
  return { valido: ok, valor: '598' + digitos, tipo: 'celular' };
}

/**
 * Filtro de alias.
 *
 * La lista está duplicada en `src/services/malasPalabras.js` para que el
 * jugador tenga aviso inmediato, pero la que manda es ésta: el cliente es
 * inspeccionable y el ranking es lo que después se publica en redes.
 */
const PALABRAS = [
  'puta', 'puto', 'conch', 'verga', 'pija', 'pene', 'culi', 'culo', 'mierd',
  'joder', 'carajo', 'boludo', 'pelotud', 'forro', 'gil', 'tarad', 'idiot',
  'imbecil', 'estupid', 'maric', 'trava', 'negrat', 'judio', 'nazi', 'hitler',
  'violad', 'coger', 'garch', 'orto', 'teta', 'poronga', 'chupala', 'sorete',
  'cagad', 'pendej', 'puto', 'fuck', 'shit', 'bitch', 'cunt', 'dick', 'nigg',
  'rape', 'nazi', 'sexo', 'porno',
];

/** @returns {string} el alias limpio, o '' si no sirve */
function limpiarAlias_(valor) {
  let a = String(valor || '').trim().slice(0, 14);
  if (a.length < 2) return '';

  // Sólo letras, números, espacio y guion. Nada de emojis ni markup.
  if (!/^[\p{L}0-9 ._-]+$/u.test(a)) return '';

  const plano = a
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Sustituciones típicas para esquivar filtros: put4, p0to, m13rda.
    .replace(/[4@]/g, 'a')
    .replace(/[3]/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[5$]/g, 's')
    .replace(/[^a-z]/g, '');

  for (let i = 0; i < PALABRAS.length; i++) {
    if (plano.indexOf(PALABRAS[i]) >= 0) return '';
  }

  return a;
}

// ===========================================================================
// Validación en sucursal
// ===========================================================================

/** Consulta el estado de un código. Necesita el PIN. */
function validar_(p) {
  if (!pinOk_(p && p.pin)) return { ok: false, error: 'pin' };

  const codigo = String((p && p.codigo) || '').trim().toUpperCase();
  if (!codigo) return { ok: false, error: 'codigo' };

  const todos = filas_('Cupones');
  for (let i = 0; i < todos.length; i++) {
    if (String(todos[i].codigo).toUpperCase() !== codigo) continue;

    const vencido = String(todos[i].vence) < Utilities.formatDate(ahora_(), CONFIG.zona, 'yyyy-MM-dd');

    return {
      ok: true,
      existe: true,
      codigo: String(todos[i].codigo),
      nombre: String(todos[i].nombre),
      estado: vencido ? 'vencido' : String(todos[i].estado),
      vence: String(todos[i].vence),
      fila: i + 2,
    };
  }

  return { ok: true, existe: false };
}

/** Marca un código como canjeado. */
function canjear_(p) {
  if (!pinOk_(p && p.pin)) return { ok: false, error: 'pin' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    const info = validar_(p);
    if (!info.ok || !info.existe) return { ok: false, error: 'noExiste' };
    if (info.estado === 'canjeado') return { ok: false, error: 'yaCanjeado', nombre: info.nombre };
    if (info.estado === 'vencido') return { ok: false, error: 'vencido' };

    const h = hoja_('Cupones');
    const col = HOJAS.Cupones.indexOf('estado') + 1;
    h.getRange(info.fila, col).setValue('canjeado');

    hoja_('Canjes').appendRow([
      fechaIso_(ahora_()),
      info.codigo,
      String((p && p.sucursal) || '').slice(0, 60),
      String((p && p.quien) || '').slice(0, 60),
    ]);

    return { ok: true, codigo: info.codigo, nombre: info.nombre };
  } finally {
    lock.releaseLock();
  }
}

function pinOk_(pin) {
  const esperado = PROP.getProperty('PIN_VALIDAR');
  if (!esperado) return false;
  return String(pin || '') === esperado;
}

// ===========================================================================
// Mantenimiento (se corren a mano desde el editor)
// ===========================================================================

/** Crea las cinco pestañas y una clave secreta, si no existen. */
function instalar() {
  Object.keys(HOJAS).forEach(function (n) {
    hoja_(n);
  });

  if (!PROP.getProperty('SECRETO')) {
    PROP.setProperty('SECRETO', Utilities.getUuid() + Utilities.getUuid());
  }
  if (!PROP.getProperty('PIN_VALIDAR')) {
    PROP.setProperty('PIN_VALIDAR', String(Math.floor(100000 + Math.random() * 900000)));
  }

  Logger.log('Listo. PIN de validación: ' + PROP.getProperty('PIN_VALIDAR'));
}

/**
 * Congela el ranking de la semana que terminó.
 *
 * Pensado para un disparador de tiempo los lunes de madrugada. No hace falta
 * para que el ranking funcione (se calcula al vuelo desde Partidas); es para
 * tener el histórico a mano cuando alguien pregunte quién ganó la semana 2.
 */
function cerrarSemana() {
  const hace7 = new Date(Date.now() - 7 * 86400000);
  const semana = semanaDe_(hace7);

  const yaEsta = filas_('Ranking').some(function (f) {
    return String(f.semana) === semana;
  });
  if (yaEsta) return;

  const top = partidasDeLaSemana_(semana).slice(0, CONFIG.topRanking);
  const hoy = fechaIso_(ahora_());
  const h = hoja_('Ranking');

  top.forEach(function (r, i) {
    h.appendRow([semana, i + 1, r.alias, r.departamento, r.puntaje, hoy]);
  });
}
