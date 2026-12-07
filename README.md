# Papá Noel Grido — juego de Navidad

**En línea:** https://apimienta-cloud.github.io/juego-papa-noel-grido/

Endless runner vertical para la campaña de Navidad de **Grido Uruguay**. Papá Noel vuela con una mochila-freezer repartiendo conitos en sucursales de los 19 departamentos, antes de que el calor le derrita todo el stock.

Mobile-first, en vertical, pensado para abrirse desde un link de Instagram o Facebook.

---

## Estado: fase 2 (juego completo)

**Listo**

- Vuelo tipo jetpack con inercia (mantener apretado / barra espaciadora)
- Scroll horizontal con dificultad progresiva
- Entrega de conos con trayectoria parabólica y zonas perfecta / buena / errada
- Barra de calor (derretido) como reloj de la partida
- Combos, puntaje, stock de conos y recargas
- Conitos dorados como moneda del juego
- Cinco obstáculos: chimenea, antena, globo, gaviota y nube
- Fuegos artificiales con aviso previo, cohete y explosión
- Cuatro power-ups: cucurucho doble, turbo del reno, imán y escudo de frío
- Recorrido por departamentos con cartel de barrio en cada local
- Mapa de Uruguay con la colección de departamentos y logro por completar los 19
- Cinco mochilas desbloqueables (cuatro con conitos, una por logro)
- Tres misiones diarias, iguales para todos, que se renuevan a medianoche
- Música y efectos sintetizados con WebAudio (cero kB de descarga)
- Tutorial de cuatro pasos, salteable, que se muestra una sola vez
- Opciones de accesibilidad: sonido, efectos reducidos y vibración
- Pantallas de carga, menú, tutorial, juego, pausa, fin de partida, mochilas, misiones y opciones
- Progreso en localStorage con fallback en memoria
- Arte de marca real (no placeholders): personaje oficial, logo, guirnalda, árbol y tipografía Gotham Rounded

**Pendiente**

| Fase | Qué falta |
|---|---|
| 3 | Backend en Apps Script, cupón único, formulario, antitrampa, ranking semanal |
| 4 | Imagen para Stories, Web Share API, Meta Pixel, GA4, Open Graph, consentimiento, legales |
| 5 | Arte final (mochila-freezer definitiva, animaciones) |
| 6 | QA en dispositivos reales y balance de dificultad |

---

## Correr en local

```bash
npm install
npm run dev
```

Abre en `http://localhost:5173`. El servidor escucha en toda la red (`host: true`), así que desde el celular se entra con `http://<ip-de-tu-máquina>:5173` — que es la única forma honesta de probar el feeling táctil.

En desarrollo hay un gancho de QA en la consola del navegador:

```js
__GRIDO__.scene.getScene('Game').calor = 95   // forzar el derretido
__GRIDO__.scene.getScene('Game').puntaje = 5000
```

No existe en el build de producción.

### Otros comandos

```bash
npm run build      # build de producción en dist/
npm run preview    # servir dist/ para probar el build real
npm run assets     # regenerar public/assets/ desde materiales/
```

---

## Deploy

El deploy es automático: cada push a `main` dispara `.github/workflows/deploy.yml`, que buildea y publica en GitHub Pages.

**Setup, una sola vez:**

1. En el repo: *Settings → Pages → Source → **GitHub Actions***.
2. Listo. El workflow resuelve solo el subpath (`/nombre-del-repo/`) y se lo pasa a Vite por la variable `BASE_PATH`.

Si mañana el juego va a un dominio propio (`navidad.grido.com.uy`), se configura el dominio en *Settings → Pages* y el workflow sigue andando sin cambios.

---

## Dónde se toca cada cosa

Todo lo configurable vive en tres archivos y nadie debería tener que entrar a las escenas para cambiar contenido:

| Archivo | Qué contiene |
|---|---|
| `src/config/config.js` | **Todo el balance**: gravedad, empuje, velocidad de scroll, velocidad de la barra de calor, puntajes, frecuencia de spawn, hitboxes, umbral del cupón |
| `src/config/brand.js` | Colores, tipografías y nombres de archivos de assets |
| `src/config/texts.js` | Todos los textos, en español rioplatense (voseo) |
| `src/data/sucursales.json` | Lista de sucursales (hoy son datos de ejemplo) |
| `src/services/misiones.js` | Catálogo de misiones diarias y cuántos conitos paga cada una |
| `src/services/skins.js` | Mochilas desbloqueables y su precio en conitos |
| `src/data/departamentos.js` | Posiciones de los 19 departamentos en el mapa esquemático |

### Ajustar la duración de la partida

El objetivo es **60 a 90 segundos**. A los 90 s amanece y la partida termina sola; antes de eso te puede matar un choque o el derretido.

Para que las partidas duren **más**: bajá `CALOR.subidaFinal` o subí `CALOR.bajaPerfecta`.
Para que duren **menos**: al revés, o subí `SPAWN.obstaculoFinal`.

Los números de hoy son una primera calibración hecha a mano. La fase 6 los ajusta con datos de jugadores reales.

### Reemplazar la lista de sucursales

Pisá `src/data/sucursales.json` con la lista real y rebuildeá. El formato es:

```json
{ "id": "mvd-pocitos", "nombre": "Pocitos", "departamento": "Montevideo", "direccion": "…", "lat": 0, "lng": 0 }
```

El juego sólo usa `nombre` (lo que se lee en el cartel del local) y `departamento`. `direccion`, `lat` y `lng` quedan reservados para el buscador de locales de la fase 4.

### Ajustar power-ups y misiones

Las duraciones y la frecuencia de los power-ups están en `POWERUPS` dentro de
`src/config/config.js`; los fuegos artificiales, en `FUEGOS` (ahí se toca
cuánto dura el aviso antes de que entre el cohete, que es el número más
sensible: menos de un segundo se siente injusto).

Las misiones son un catálogo en `src/services/misiones.js`. Cada una declara
`metas` (tres niveles de dificultad) y un `modo`: `suma` acumula a lo largo
del día, `max` se queda con el mejor valor de una sola partida. Las tres del
día se eligen con una semilla derivada de la fecha, así que son **las mismas
para todos los jugadores**, que es lo que permite comunicarlas en redes.

### Reemplazar assets

Ver [ASSETS.md](ASSETS.md). Resumen: los derivados de marca se regeneran con `npm run assets`; las piezas dibujadas por código se reemplazan cargando una imagen con la misma clave.

---

## Decisiones técnicas

**Phaser 3 + Vite + JavaScript.** Phaser 3 y no 4 porque la documentación y los casos probados en webviews móviles están todos en 3. JavaScript y no TypeScript porque Phaser tipa poco de lo que de verdad importa acá (config, JSON, payloads del backend) y la fricción de build no se paga en una campaña con fecha.

**Resolución lógica de 720 de ancho, alto variable.** Si fijáramos 720×1280, en un celular 19.5:9 quedan dos franjas negras. En cambio el alto se calcula según la proporción real del dispositivo (entre 1150 y 1700) y lo único que cambia es cuánto cielo se ve.

**Arcade Physics, no Matter.** Para jetpack + cajas alineadas alcanza, y es mucho más barato en gama media.

**Las texturas de obstáculos y del local se dibujan por código.** Cero peso de descarga y se iteran sin pasar por diseño. Cuando llegue el arte final se reemplazan por imagen sin tocar la lógica.

**Peso actual:** ~334 KB de JS comprimido (Phaser incluido) + 221 KB de assets + 21 KB de fuentes ≈ **580 KB** en la primera carga. El presupuesto era 3 MB.

### Compatibilidad con los webviews de Instagram y Facebook

El juego se va a abrir sobre todo desde un link de IG/FB, que no es Chrome ni Safari. Cosas que ya están contempladas:

- `localStorage` tira excepción en el incógnito de iOS → todo pasa por `src/services/storage.js`, con fallback en memoria.
- El audio está bloqueado hasta el primer gesto del usuario.
- `navigator.share({files})` no existe ahí → la fase 4 necesita fallback de descargar imagen + copiar link.
- Nada de `OffscreenCanvas` ni `screen.orientation.lock`.
- `overscroll-behavior: none` y `touch-action: none`, porque el "pull to refresh" cancela los gestos del juego.
- Pausa automática al perder el foco, escuchando `visibilitychange` además de `blur` (en estos webviews `blur` no siempre llega).

---

## Backend (fase 3)

Va a ser un **Google Apps Script publicado como Web App** que escribe en una Google Sheet. El código y las instrucciones de publicación van en [`apps-script/`](apps-script/).

El código del cupón **nunca** se genera en el frontend: lo emite el servidor, con token de sesión firmado, validación de puntaje plausible contra el tiempo real de partida, rate limit por IP y un cupón por email o celular.

---

## Marca

El personaje, el logo, los packshots y la tipografía son material de **Grido**. El árbol, la guirnalda y los lockups de campaña también. La mochila-freezer es la única pieza creada para este juego.

La mecánica está inspirada en el género de los endless runners con jetpack; no se usó ningún asset, nombre ni arte de ningún juego existente.
