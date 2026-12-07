# Prompt para Claude Code — Juego navideño de Grido (Uruguay)

## Contexto

Vamos a desarrollar un juego web promocional para **Grido Uruguay** (cadena de heladerías) para la campaña de Navidad. Es un *endless runner* de scroll horizontal con la mecánica de Jetpack Joyride: tomamos la mecánica, no el arte, los nombres ni ningún asset de ese juego.

El personaje es **Papá Noel en un trineo**, empujado por un **reno genérico de nariz roja** con nombre propio (placeholder: "Copito"; no usar "Rudolph" ni nada que remita a ese personaje con derechos de autor). Papá Noel vuela sobre Uruguay entregando **conos de helado Grido** en sucursales de **los 19 departamentos**.

El objetivo de negocio es triple: entretener y que se comparta, llevar tráfico a las sucursales con un **cupón real de 10% de descuento** y capturar leads medibles para campañas de Meta.

Yo te voy a pasar los materiales de marca (logos, paleta, tipografías, fotos de producto, ilustraciones si las hay, lista de sucursales). Mientras tanto, usá **placeholders simples y fáciles de reemplazar**, sin inventar logos de Grido.

## Stack y deploy

- **Phaser 3** + **Vite** + JavaScript (o TypeScript si lo ves mejor; justificalo).
- Hosting en **GitHub Pages**, con deploy automático por **GitHub Actions** en cada push a `main`. Configurá bien el `base` de Vite para el subpath del repo.
- **Mobile-first, en vertical (portrait)**. Tiene que andar fluido en celulares de gama media (60 fps como objetivo, 30 como mínimo aceptable). En desktop se ve centrado, con letterbox.
- Va a abrirse desde links de Instagram y Facebook, así que **probá que funcione en el navegador interno de esas apps** (webview): nada de APIs que fallen ahí sin un fallback.
- Peso inicial bajo: menos de 3 MB idealmente, con pantalla de carga y barra de progreso.
- Como GitHub Pages es estático, todo lo que necesite servidor (leads, ranking, cupones únicos) va contra un **backend liviano gratuito**. Propuesta: **Google Apps Script publicado como Web App, que escribe en una Google Sheet**. Si tenés una alternativa mejor (Supabase, Firebase), proponela antes de implementarla, explicando pros y contras.

## Mecánica principal

- **Partida de entre 60 y 90 segundos.** La dificultad está calibrada para que una partida promedio dure eso. Puede haber un modo "ruta" con final: la noche termina al amanecer, a los 90 segundos como máximo, o antes si chocás o si se derrite todo el stock.
- **Vuelo**: mantener presionada la mitad izquierda de la pantalla hace subir el trineo y soltar lo hace bajar (física tipo jetpack, con inercia). En desktop: barra espaciadora o click.
- **Entrega**: un botón en la mitad derecha (o tecla) lanza un cono hacia abajo con trayectoria parabólica. Las sucursales aparecen en el suelo y el cono tiene que caer en la puerta o zona de entrega:
  - **Perfecta** (centro): máximo puntaje y efecto visual especial.
  - **Buena** (borde): puntaje medio.
  - **Errada**: no suma y gasta un cono.
- **Stock de conos** limitado, que se recarga con pickups en el aire.
- **Barra de temperatura / derretido**: es verano navideño en Uruguay. La barra sube con el tiempo y baja con cada entrega exitosa. Si llega al máximo, el stock se derrite y termina la partida. Este es el gancho principal: apura a entregar.
- **Combos**: entregas exitosas seguidas suben un multiplicador (x2, x3, x4…) que se corta con un error o un choque.
- **Dificultad progresiva**: suben la velocidad y la densidad de obstáculos, y las sucursales aparecen más espaciadas.
- **Vidas**: 1 choque termina la partida, salvo que tengas escudo.

## Recorrido por Uruguay

- La partida recorre departamentos en secuencia (por ejemplo, de Montevideo hacia el interior, o un orden aleatorio por partida). Cada tramo muestra un cartel tipo "Ahora volando sobre: **Salto**".
- Las sucursales que aparecen salen de un **JSON configurable** (`src/data/sucursales.json`) con este formato:
  ```json
  { "id": "mvd-pocitos", "nombre": "Pocitos", "departamento": "Montevideo", "direccion": "...", "lat": 0, "lng": 0 }
  ```
  Armalo con datos de ejemplo para los 19 departamentos; yo después lo reemplazo por la lista real. El cartel de cada local muestra el nombre del barrio o la ciudad para que la gente reconozca el suyo.
- **Colección de departamentos**: el progreso se guarda en localStorage (con try/catch y fallback en memoria si falla). Al final se muestra un **mapa de Uruguay** con los departamentos completados. Completar los 19 desbloquea un logro y una skin.

## Obstáculos

Antenas y torres, chimeneas con humo, globos, gaviotas, fuegos artificiales que explotan (con aviso previo, como los misiles de Jetpack Joyride) y nubes de tormenta. Todos con hitbox justa: un poco más chica que el sprite, para que el juego se sienta justo.

## Power-ups

- **Cucurucho doble**: cada entrega vale doble durante unos segundos.
- **Turbo del reno**: tramo rápido e invencible que atraviesa obstáculos.
- **Imán**: atrae conitos y pickups.
- **Escudo de frío**: congela la barra de derretido y absorbe un choque.

## Coleccionables y progresión

- **Conitos dorados** en el aire, que funcionan como moneda del juego.
- **Skins desbloqueables** (gorro, trineo, color del reno) con conitos o logros.
- **Misiones diarias** simples (por ejemplo: "Hacé 5 entregas perfectas", "Visitá 3 departamentos"), guardadas en localStorage.

## Cupón real de 10%

- Se desbloquea al superar un **puntaje mínimo configurable** (`config.js`), con un puntaje alcanzable en 1 a 3 partidas para un jugador normal.
- Para recibirlo, el usuario deja **nombre, email o celular, y departamento**, y acepta las bases y condiciones y la política de privacidad (dos checkboxes separados, ninguno premarcado; ver Legal).
- El backend genera un **código único por persona** (por ejemplo `GRIDO-XMAS-7F3K9`), lo guarda en la Sheet con fecha y datos, y lo devuelve. **Un solo cupón por email o celular.**
- La pantalla del cupón muestra: código grande, QR con el código, "10% de descuento", vigencia (configurable), "válido en sucursales Grido de Uruguay" y botones para **copiar** y **guardar como imagen**.
- El código **nunca puede estar hardcodeado en el frontend**. Agregá validación básica antitrampa en el backend: rate limit por IP o email, chequeo de que el puntaje sea plausible para la duración de la partida y un token de sesión emitido al empezar la partida.
- Dejá en la Sheet una pestaña de **"Canjes"** para que las sucursales puedan marcar un código como usado, o, si es simple, una mini página `/validar` protegida con un PIN para el personal.

## Ranking semanal

- Leaderboard con top 10 de la semana: alias, departamento y puntaje. El alias pasa por un filtro de malas palabras.
- Se resetea los lunes a las 00:00 (hora de Uruguay). Guardá el histórico.
- Mostrá en qué puesto quedó el jugador aunque no esté en el top 10.

## Compartir

- Al terminar, el juego genera una **imagen 9:16 para Stories** (canvas → PNG) con el puntaje, los departamentos visitados, el personaje y un CTA tipo "¿Me ganás?" con la URL.
- Botón de compartir con la **Web Share API** (con archivo cuando el navegador lo soporte), y fallback de descargar imagen y copiar link.
- Meta tags Open Graph para que el link se vea bien al compartirlo.

## Medición (Meta Pixel + GA4)

- Integrá el **Meta Pixel** y **GA4**, con los IDs configurables en `config.js` (vacíos por defecto, sin errores si no están).
- Eventos:
  - `game_start`
  - `game_over` (con puntaje y duración)
  - `coupon_unlocked`
  - `Lead` (estándar de Meta, al enviar el formulario)
  - `coupon_shown`
  - `share`
  - `mission_completed`
- Mostrá un banner de consentimiento de cookies o seguimiento antes de cargar los píxeles.

## Pantallas

1. Carga (con barra de progreso y logo).
2. Inicio: jugar, ranking, skins, misiones y sonido on/off.
3. Tutorial interactivo la primera vez (de 10 a 15 segundos, salteable).
4. Juego: HUD con puntaje, combo, stock de conos, barra de derretido y departamento actual.
5. Pausa.
6. Fin de partida: puntaje, récord, departamentos visitados, mapa, botones de jugar de nuevo, compartir y ranking. Si alcanzó el puntaje, CTA grande: **"¡Ganaste un 10% en Grido!"**.
7. Formulario del cupón y pantalla del cupón.
8. Ranking.
9. Bases y condiciones / privacidad.

## Marca y arte

- Estilo cartoon, colorido, alegre y navideño-veraniego (noche estrellada con luces, pero se siente que es verano).
- Todos los colores, fuentes, textos y assets se centralizan en `src/config/brand.js` y en `public/assets/` con nombres claros, para que yo pueda reemplazar todo sin tocar la lógica.
- Mientras no tengas mis materiales, usá formas simples o placeholders dibujados por código (no bajes imágenes de internet) y armá un `ASSETS.md` con la lista exacta de assets necesarios: nombre de archivo, tamaño en px, si es spritesheet y cuántos frames.

## Audio

Música navideña-veraniega en loop y efectos (entrega perfecta, combo, choque, power-up). Usá placeholders libres de derechos o sonidos generados, con mute recordado. Tené en cuenta que en mobile el audio arranca recién después de la primera interacción.

## Textos

Todo en **español rioplatense uruguayo**, con voseo ("Mantené apretado para volar", "Tirá el cono"). Los textos van centralizados en `src/config/texts.js`.

## Legal (Uruguay)

- Páginas de **Bases y condiciones** y **Política de privacidad** con texto placeholder claramente marcado como `[COMPLETAR POR GRIDO / LEGAL]`, mencionando la Ley 18.331 de protección de datos personales.
- Checkbox de consentimiento explícito para el uso de datos con fines comerciales, separado del de bases.

## Accesibilidad y calidad

- Botones grandes y fáciles de tocar, buen contraste, opción de reducir efectos y vibración háptica opcional (Vibration API).
- Pausa automática cuando la pestaña pierde el foco.
- Sin errores en consola.

## Estructura sugerida

```
/
├─ .github/workflows/deploy.yml
├─ apps-script/            # Código del backend (Code.gs) + README de cómo publicarlo
├─ public/assets/
├─ src/
│  ├─ config/ (config.js, brand.js, texts.js)
│  ├─ data/sucursales.json
│  ├─ scenes/ (Boot, Preload, Menu, Tutorial, Game, GameOver, Coupon, Leaderboard)
│  ├─ objects/ (Player, Cone, Branch, Obstacle, PowerUp)
│  ├─ services/ (api.js, analytics.js, storage.js, share.js)
│  └─ main.js
├─ ASSETS.md
└─ README.md               # Cómo correr local, deployar, configurar la Sheet y reemplazar assets
```

## Forma de trabajo

Trabajá **por fases** y frená al final de cada una para que yo pruebe:

1. **Prototipo jugable**: vuelo, scroll, obstáculos, entrega de conos, barra de derretido y puntaje, con placeholders. Deploy a GitHub Pages funcionando.
2. **Juego completo**: combos, power-ups, recorrido por departamentos, dificultad, pantallas, audio y tutorial.
3. **Backend**: Apps Script, cupón único, formulario, antitrampa y ranking.
4. **Marketing**: compartir en Stories, Pixel, GA4, Open Graph, consentimiento y legales.
5. **Arte final**: integración de mis materiales de marca y pulido.
6. **QA**: pruebas en mobile (Chrome Android, Safari iOS y webview de Instagram), performance y balance de dificultad para que la partida dure entre 60 y 90 segundos.

Antes de empezar, hacéme las preguntas que necesites y proponé el plan técnico. Ante cualquier decisión con trade-offs, explicámela corta y recomendame una opción.
