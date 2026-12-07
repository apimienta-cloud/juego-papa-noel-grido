# Backend — Google Apps Script + Google Sheet

> **Fase 3.** Esta carpeta todavía está vacía de código: acá va `Code.gs` y el detalle de cómo publicarlo. Lo que sigue es el diseño acordado, para que quede fijado antes de escribirlo.

## Por qué Apps Script y no Supabase

Porque el cuello de botella real de este proyecto no es la base de datos: es que una persona en una sucursal de Salto pueda marcar un cupón como canjeado sin que le construyamos una herramienta nueva. Con una Google Sheet, esa herramienta ya existe y el equipo de Grido ya la sabe usar.

El costo es la cuota de runtime diario de Apps Script: **90 min/día** en una cuenta gratuita (≈ 10.000 partidas) contra **6 h/día** en Google Workspace (≈ 40.000+). Hay que publicar el Web App con una cuenta Workspace de Grido o de la agencia.

La capa `src/services/api.js` va a exponer una interfaz única, así que migrar a Supabase más adelante es tocar un solo archivo.

## Endpoints previstos

| Acción | Qué hace |
|---|---|
| `iniciarPartida` | Devuelve un token de sesión firmado con HMAC y marca de tiempo del servidor |
| `terminarPartida` | Recibe token + puntaje; valida que el puntaje sea plausible para el tiempo real transcurrido; guarda la partida y devuelve el puesto en el ranking |
| `pedirCupon` | Recibe token + datos del formulario; valida, genera un código único (`GRIDO-XMAS-XXXXX`), lo guarda y lo devuelve |
| `ranking` | Top 10 de la semana + el puesto del jugador |

## Pestañas de la Sheet

| Pestaña | Para qué |
|---|---|
| `Partidas` | Log de partidas: fecha, puntaje, duración, departamentos |
| `Leads` | Nombre, email o celular, departamento, consentimientos, fecha |
| `Cupones` | Código, lead asociado, fecha de emisión, vigencia |
| `Canjes` | Donde la sucursal marca un código como usado |
| `Ranking` | Semana actual + histórico de semanas anteriores |

## Antitrampa

Es un cupón de 10 %, así que el objetivo es que no sea *trivial* falsificarlo, no que sea imposible:

- Token de sesión firmado con HMAC, emitido al empezar la partida y válido una sola vez.
- El servidor compara el puntaje contra el tiempo real transcurrido entre `iniciarPartida` y `terminarPartida`, y rechaza lo que no sea físicamente alcanzable.
- Rate limit por IP y por email/celular.
- Un cupón por email o celular, chequeado del lado del servidor.

El frontend es inspeccionable: alguien con ganas puede forjar una partida. Ese riesgo se asume a cambio de no meterle fricción al 99 % que juega de buena fe.

## Lo que hay que decidir antes de empezar la fase 3

- Con qué cuenta de Google se publica el Web App (Workspace, idealmente de Grido).
- Vigencia del cupón (fecha de corte).
- Texto legal de bases y condiciones y de la política de privacidad, con la mención a la Ley 18.331.
- Si la validación en sucursal va por la pestaña `Canjes` o por una mini página `/validar` con PIN.
