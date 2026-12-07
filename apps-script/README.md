# Backend — Google Apps Script + Google Sheet

El código está en [`Codigo.gs`](Codigo.gs). Es un solo archivo, a propósito: el
editor de Apps Script no es un IDE y repartirlo en cinco archivos sólo hace más
difícil encontrar las cosas cuando algo falla un domingo.

---

## Puesta en marcha (unos 15 minutos, una sola vez)

### 1. Crear la planilla

Nueva Google Sheet, con la cuenta de Google que vaya a ser dueña de los datos.
**Idealmente una cuenta Workspace de Grido**, no la de alguien de la agencia: los
datos personales de los participantes van a vivir ahí y tienen que quedar del
lado del responsable de la base.

Nombre sugerido: `Grido Navidad — Juego`.

### 2. Pegar el código

En la planilla: **Extensiones → Apps Script**. Borrá el `function myFunction()`
que viene y pegá todo el contenido de `Codigo.gs`. Guardá.

### 3. Correr `instalar`

En el selector de funciones de arriba, elegí **`instalar`** y dale a *Ejecutar*.
Google va a pedir permisos la primera vez (es normal: el script escribe en tu
planilla). Aceptá.

Eso crea las cinco pestañas y genera dos secretos. El PIN queda en el registro
de ejecución (**Ver → Registro**): **anotalo, es el que usan las sucursales.**

Los dos secretos quedan en **Configuración del proyecto → Propiedades del
script**:

| Propiedad | Qué es |
|---|---|
| `SECRETO` | Clave con la que se firman los tokens. Si se cambia, se invalidan las partidas en curso. |
| `PIN_VALIDAR` | PIN de la página de validación en sucursal. Se puede editar a mano. |
| `SHEET_ID` | Opcional. Sólo si el script no está dentro de la planilla. |

### 4. Publicar como Web App

**Implementar → Nueva implementación → Aplicación web**:

| Campo | Valor |
|---|---|
| Ejecutar como | **Yo** (el dueño de la planilla) |
| Quién tiene acceso | **Cualquier usuario** |

"Cualquier usuario" suena fuerte pero es lo que hace falta: la gente que juega no
tiene cuenta de Google ni va a iniciar sesión. La protección no es el acceso, son
los tokens firmados y el PIN.

Copiá la URL que termina en **`/exec`**.

### 5. Enchufar la URL en el juego

Dos lugares, la misma URL:

1. `src/config/config.js` → `API.url`
2. `public/validar.html` → `const API_URL = '…'`

Commit, push, y GitHub Actions publica solo.

### 6. Probar que anda

Abrí la URL `/exec` en el navegador con `?accion=ping` al final. Tiene que
contestar algo como `{"ok":true,"hora":"…"}`.

### 7. (Opcional) Cerrar la semana automáticamente

El ranking se calcula al vuelo, así que esto **no hace falta** para que funcione.
Sirve para tener el histórico: en **Activadores → Añadir activador**, función
`cerrarSemana`, basado en tiempo, semanal, lunes entre 3 y 4 a. m.

---

## Si algo se cambia

Cada vez que se edita el código hay que hacer **Implementar → Gestionar
implementaciones → editar (lápiz) → Versión: Nueva versión**. Si se hace
"Nueva implementación" en vez de editar la existente, **la URL cambia** y hay
que actualizarla en los dos lugares del punto 5.

---

## Qué guarda cada pestaña

| Pestaña | Qué hay | Quién la mira |
|---|---|---|
| `Partidas` | Una fila por partida terminada: fecha, semana, puntaje, duración, entregas, perfectas, departamentos, apodo, departamento del jugador, id de dispositivo | Para métricas y para calcular el ranking |
| `Leads` | Nombre, contacto, departamento y los dos consentimientos por separado | **Esta es la base de datos personales.** Es la que importa para la Ley 18.331 |
| `Cupones` | Código, a quién se le dio, vencimiento, estado (`emitido` / `canjeado`) | Fuente de verdad del cupón |
| `Canjes` | Log de cada canje: cuándo, qué código, qué sucursal | Para auditar |
| `Ranking` | Histórico congelado de semanas cerradas | Para responder "quién ganó la semana 2" |

El `id de dispositivo` es un número al azar que vive en el navegador del
jugador. No identifica a una persona y no se cruza con `Leads` salvo que la
persona complete el formulario. Está para medir y para frenar abusos.

---

## Antitrampa: qué hace y qué no

Esto protege un cupón de 10 %. El objetivo es que no sea **trivial**
falsificarlo, no que sea imposible: el frontend es inspeccionable y alguien con
ganas va a poder forjar una partida. Gastar más en esto que lo que cuesta el
descuento sería al revés.

**Lo que sí hace:**

- **Token firmado.** `iniciarPartida` devuelve un token con la hora del servidor
  firmada con HMAC-SHA256. No hay sesiones guardadas: el token se valida solo.
- **Un solo uso.** El nonce del token se marca en `CacheService` al cerrar la
  partida. Reenviar el mismo token devuelve `repetido`.
- **Coherencia con el tiempo real.** El servidor compara la duración declarada
  contra el tiempo real que pasó entre las dos llamadas. Una partida de 80
  segundos reportada 3 segundos después de empezar se rechaza.
- **Techo de puntaje.** 1.200 puntos por segundo de partida. El máximo teórico
  jugando perfecto es ~960 (entrega perfecta con combo x8 y cucurucho doble,
  una cada 2,5 s), así que el margen corta al que manda 999.999 sin tocar a
  nadie que juegue bien.
- **Vale firmado para el cupón.** El puntaje viaja firmado desde
  `terminarPartida` hasta `pedirCupon`, así el formulario no puede declarar un
  puntaje distinto del que tuvo la partida.
- **Un cupón por contacto.** El celular se normaliza (`099 123 456`,
  `+598 99 123 456` y `099123456` son la misma persona), así que no se sacan
  tres cupones cambiando el formato.
- **Bloqueo al emitir.** `LockService` evita que dos pedidos simultáneos generen
  dos cupones para el mismo contacto o el mismo código para dos personas.

**Lo que no hace, y por qué:**

- **Rate limit por IP.** *No se puede*: Apps Script no le da al script la IP de
  quien llama. No hay forma de hacerlo sin meter un proxy adelante, que es
  cambiar toda la arquitectura. El límite real es el de contacto, que es el que
  importa porque es el que acota cuántos cupones se emiten.
- **Impedir partidas automatizadas.** Alguien puede pedir un token, esperar 60
  segundos y reportar 50.000 puntos: es coherente con el tiempo y pasa el techo.
  Para frenar eso haría falta validar la partida jugada (enviar la secuencia de
  eventos y simularla en el servidor), que es mucho más trabajo del que justifica
  un 10 %. Si aparece abuso, la pestaña `Partidas` deja ver el patrón (mismo
  dispositivo, muchas partidas idénticas) y se pueden anular cupones a mano.

---

## Cuota

Apps Script tiene un límite de **runtime diario**: 90 minutos en una cuenta
gratuita, 6 horas en Workspace. Cada partida son tres llamadas cortas
(`iniciarPartida`, `terminarPartida`, y el cupón sólo si llega al puntaje).

A ojo: **≈ 10.000 partidas/día con cuenta gratuita, 40.000+ con Workspace.**
Para una campaña uruguaya de dos semanas alcanza, pero si la pauta de Meta mete
mucho volumen conviene Workspace.

Lo que más cuota come es el ranking, porque lee toda la pestaña `Partidas` en
cada consulta. Si la planilla pasa de ~20.000 filas, el paso siguiente es
cachear el top por unos minutos en `CacheService`.

---

## Si se migra a otro backend

Todo el juego habla con el servidor a través de `src/services/api.js` y nada
más. Cambiar a Supabase, Cloudflare Workers o lo que sea es reescribir ese
archivo y `public/validar.html`, manteniendo los mismos cuatro verbos
(`iniciarPartida`, `terminarPartida`, `pedirCupon`, `ranking`).

Lo que haría falta para justificarlo: volumen por encima de la cuota, o que
Grido quiera que los datos no vivan en una planilla.

---

## Decisiones que todavía faltan de Grido

- [ ] Con qué cuenta de Google se publica (idealmente Workspace de Grido).
- [ ] Fecha exacta de vigencia del cupón → `CONFIG.venceEl` acá y `CUPON.vence`
      en `src/config/config.js`. **Los dos tienen que decir lo mismo.**
- [ ] Alcance del descuento (¿sobre qué compra? ¿hay tope?) → va en los legales.
- [ ] Revisión legal de `src/config/legales.js`, donde están marcados todos los
      `[COMPLETAR]`.
- [ ] Quién del lado de Grido tiene acceso a la planilla.
