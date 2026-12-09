# Assets

Dos orígenes distintos, con reglas distintas:

| Origen | Dónde | Cómo se reemplaza |
|---|---|---|
| **Derivados de los materiales de marca** | `public/assets/*.webp` | Se regeneran con `npm run assets` desde `materiales/` |
| **Generados por código** | ninguno — se dibujan en runtime | Se reemplazan cargando una imagen con la misma clave |

`materiales/` está en `.gitignore`: pesa ~80 MB entre PSD y PNG de 4000 px y no tiene por qué viajar en el repo. Lo que sí se commitea es `public/assets/`, que es el resultado procesado (~220 KB en total).

---

## 1. Derivados de los materiales de marca

Los genera `scripts/build_assets.py` (`npm run assets`). Si cambian los originales, se corre de nuevo y se commitea el resultado.

| Archivo | Tamaño | Origen | Para qué |
|---|---|---|---|
| `pn-vuelo.webp` | 219×320 | `PN - SALTANDO.png` | Papá Noel volando (sprite del jugador) |
| `pn-choque.webp` | 193×320 | `PN - CONFUNDIDO.png` | Pose de choque |
| `pn-festejo.webp` | 255×420 | `PN - CELEBRANDO.png` | Menú y fin de partida |
| `pn-hot.webp` | 265×420 | `PN - HOT CON ANTEOJOS.png` | Pose de “se te derritió todo” |
| `conservadora.webp` | 128×112 | dibujada por código + logo de marca | La conservadora que se tira, y el ícono del botón |
| `arbol.webp` | 169×260 | `ARBOL DE NAVIDAD.png` | Decoración del suelo |
| `guirnalda.webp` | 760×138 | `Guirnalda de luces…png` | Borde superior del menú |
| `sucursal.webp` | 380×492 | recorte de `PN CON BUZÓN.png` | El buzón Grido: es la sucursal donde se entrega |
| `titulo-fiestas.webp` | 680×145 | `Estas Fiestas Brillantes.png` | Título del menú |
| `logo-grido.png` | 160×160 | `Logo_200x200.png` | Favicon y pantalla de carga |
| `og.jpg` | 1200×630 | composición de varios | Preview del link en WhatsApp, Instagram y Facebook |
| `prod-palito-frutilla.webp` | 184×120 | packshot | Reservado (pickups premium, fase 2) |
| `prod-palito-naranja.webp` | 142×120 | packshot | Reservado |
| `prod-bombon.webp` | 124×120 | packshot | Reservado |
| `mochila-clasica.webp` | 200×300 | dibujada por código | Jetpack de cucuruchos, skin por defecto |
| `mochila-roja.webp` | 200×300 | dibujada por código | Skin de 150 cucuruchos |
| `mochila-verano.webp` | 200×300 | dibujada por código | Skin de 300 cucuruchos |
| `mochila-dorada.webp` | 200×300 | dibujada por código | Skin de 600 cucuruchos |
| `mochila-celeste.webp` | 200×300 | dibujada por código | Skin del logro de los 19 departamentos |

Ninguno es spritesheet todavía: el personaje se anima por rotación e inercia, no por frames. Si en la fase 5 llegan ciclos de animación, el formato pedido es **spritesheet horizontal, frames del mismo ancho**, y hay que declarar nombre, ancho de frame y cantidad acá.

### Tipografía

`public/fonts/gotham-rounded-{bold,book}.woff2` — subset de Gotham Rounded con sólo los caracteres que usa el juego (~10 KB cada uno). Se generan en el mismo script.

> **Licencia:** Gotham Rounded es una tipografía comercial. Embeberla en una web requiere licencia *webfont* específica, distinta de la de escritorio. El proyecto asume que Grido la tiene. Los `.otf` crudos nunca se publican: sólo salen los WOFF2 subseteados.

---

## 1.b Imágenes que se arman en el navegador

Dos piezas no son archivos y no se pueden reemplazar desde `materiales/`:
se dibujan en un canvas en el momento, porque llevan datos de cada persona.

| Qué | Tamaño | Dónde se dibuja |
|---|---|---|
| Cupón para guardar | 1080×1350 (4:5) | `dibujarCupon()` en `src/services/imagen.js` |
| Resultado para Stories | 1080×1920 (9:16) | `dibujarStory()` en el mismo archivo |

La de Stories reutiliza el título, el personaje y la guirnalda que el juego
ya tiene cargados: se los pasa la escena desde el gestor de texturas de
Phaser, así que armarla no baja un byte.

---

## 2. Piezas dibujadas por código

Se generan en `src/scenes/Boot.js` con la API de `Graphics` de Phaser. **No se descarga nada**, y por eso se pueden iterar sin pasar por diseño.

Para reemplazar cualquiera por arte final: cargá una imagen con la misma clave en `src/scenes/Preload.js` y borrá su método en `Boot.js`. El resto del juego no se entera.

| Clave | Tamaño | Qué es | Nota para diseño |
|---|---|---|---|
| `tex-suelo` | 720×180 | Franja de suelo | Tileable en horizontal |
| `tex-nubes` | 720×200 | Capa 1 del parallax: nubes de noche | Tileable en horizontal |
| `tex-lejania` | 720×280 | Capa 2: cerros, mar y médanos | Tileable; horizonte en y=200 |
| `tex-costa` | 720×300 | Capa 4: rambla, edificios, palmeras y luces | Tileable; vereda en y=268 |
| `tex-hito-<departamento>` | 300×230 | Capa 3: el paisaje del departamento (19 texturas) | Silueta, base en y=206. La clave sale de `slugDepartamento()` |
| `tex-antena` | 78×330 | Obstáculo de suelo | Origen abajo-centro |
| `tex-chimenea` | 96×240 | Obstáculo de suelo | Origen abajo-centro |
| `tex-globo` | 92×132 | Obstáculo aéreo | |
| `tex-gaviota` | 96×52 | Obstáculo aéreo, viene más rápido | De frente, silueta clara |
| `tex-nube` | 230×120 | Obstáculo aéreo, viene más lento | |
| `tex-cometa` | 120×230 | Obstáculo aéreo que oscila lento y ancho | Rombo con cola de moñitos |
| `tex-dron` | 160×90 | Obstáculo aéreo que cambia de altura a saltos | |
| `tex-pelota` | 120×120 | Pelota de playa: pica contra el piso | |
| `tex-avioneta` | 200×90 | Obstáculo rápido, entra con aviso lateral | De frente, apunta a la izquierda |
| `tex-guirnalda` | 170×420 | Cuelga desde arriba y obliga a bajar | Origen arriba-centro; el alto se sortea |
| `tex-regalo-obs` | 110×110 | Regalo que cae girando | **Verde y rojo**: no se puede parecer a `tex-regalo` |
| `tex-conito-dorado` | 52×66 | Moneda del juego | |
| `tex-helado-0..3` | 90×90 | Cucuruchos de sabor (dulce de leche, frutilla, menta, chocolate) | Mismo valor que el dorado |
| `tex-baston` | 90×130 | Bastón de caramelo | Vale 30 |
| `tex-estrella-grande` | 90×90 | Estrella de juntar | Vale 50; no confundir con `tex-estrella` del fondo |
| `tex-letra-g/r/i/d/o` | 96×96 | Las cinco letras de GRIDO | Se arman con `RenderTexture` porque llevan texto |
| `tex-bocha` | 20×20 | Bocha que escupe el jetpack | Se dibuja blanca; el emisor la tiñe con los sabores |
| `tex-gota` | 18×26 | Gota de sudor del freezer | Sale cuando la barra de calor pasa el 72% |
| `tex-caja-conos` | 84×72 | Recarga de stock | |
| `tex-estrella` | 8×8 | Estrella de fondo | |
| `tex-brillo` | 128×128 | Destello de entrega perfecta y aura del escudo | Radial, blanco, se tiñe en runtime |
| `tex-regalo` | 120×120 | Caja de regalo **dorada**: activa una transformación | Late en el lugar y tiene halo, al revés que `tex-regalo-obs` |
| `tex-veh-trineo` | 300×150 | Trineo supersónico | Reemplaza al personaje; trae su propio Papá Noel |
| `tex-veh-rudolph` | 300×170 | Rudolph | idem |
| `tex-veh-duende` | 150×220 | Duende saltarín | idem |
| `tex-veh-cascanueces` | 160×220 | Megacascanueces | idem |
| `tex-veh-bola` | 210×210 | Bola de nieve | idem |
| `tex-veh-cohete` | 150×300 | Cohete Grido | idem |
| `tex-veh-bolsa` | 130×160 | Bolsa mágica | Reemplaza a la mochila, no al personaje |
| `tex-veh-hielo` | 110×110 | Escudo de hielo | Sólo el ícono del HUD: en la partida es el aura |
| `tex-aviso` | 64×58 | Triángulo de alerta del fuego artificial y de la avioneta | Parpadea en el borde derecho |
| `tex-cohete` | 58×26 | Cohete del fuego artificial | Apunta a la izquierda |
| `tex-pixel` | 1×1 | Base de barras | No tocar |

### Mochila-freezer

Las cinco `mochila-*.webp` (200×300) son la única pieza **nueva** de este juego: no existe en los materiales de marca. Hoy están dibujadas por código en `scripts/build_assets.py` (`SKINS` define el color de cuerpo y de franja de cada una) y se ven como lo que son, placeholders funcionales.

Lo que hace falta de diseño: un render de mochila-freezer Grido, de frente/tres cuartos, con **toberas abajo** (de ahí sale el aire frío) y proporción aproximada 2:3. Se apoya detrás del personaje y rota con él. Hacen falta **cinco variantes de color** con la misma silueta, porque son las skins desbloqueables.

Las skins son de la mochila y no del personaje a propósito: el Papá Noel es un render de marca y teñirlo rompería el manual.

### Mapa de Uruguay

El mapa del fin de partida está dibujado por código a partir de `src/data/departamentos.js`: un contorno de 18 puntos y una posición normalizada por departamento. **No es geográficamente exacto**, es esquemático y está pensado para leerse a 300 px de ancho en un celular.

Si Grido quiere el mapa real, lo que hace falta es un SVG o un PNG con fondo transparente de 600×700 y la lista de coordenadas de los 19 puntos sobre esa imagen.

---

## 3. Lo que todavía falta

Todo lo de la fase 2 ya existe dibujado por código o sintetizado. Lo que sigue es lo que haría falta para reemplazarlo por arte definitivo.

| Qué | Para qué fase |
|---|---|
| Cinco mochilas-freezer definitivas (misma silueta, cinco colores) | 5 |
| Ilustraciones de las ocho transformaciones y de la caja de regalo | 5 |
| Mapa de Uruguay real, si se quiere reemplazar el esquemático | 5 |
| Fuegos artificiales (aviso + explosión) | 5 |
| Música en loop + efectos, si se quieren reemplazar los sintetizados | 5 |
| Plantilla 9:16 para la imagen de Stories | 4 |
| Imagen de Open Graph 1200×630 | 4 |

### Audio

**Hoy el juego no descarga un solo byte de audio.** La música y todos los
efectos se sintetizan con WebAudio en `src/services/audio.js`: una melodía
de 32 pasos a 112 BPM con bajo, y efectos hechos con osciladores y ruido
filtrado. Eso resuelve dos problemas de una: el peso (un loop decente son
400–600 kB, casi un quinto del presupuesto de 3 MB) y la licencia.

Si en la fase 5 Grido quiere música producida, esto es lo que habría que
entregar, y el servicio de audio pasa a cargar archivos en vez de sintetizar.

| Archivo | Formato | Duración |
|---|---|---|
| `musica-loop` | `.webm` (opus) + `.m4a` de fallback para iOS | 30–60 s, loop limpio |
| `sfx-perfecta` | idem | < 0,5 s |
| `sfx-buena` | idem | < 0,5 s |
| `sfx-combo` | idem | < 0,5 s |
| `sfx-choque` | idem | < 1 s |
| `sfx-powerup` | idem | < 0,8 s |

El doble formato es porque Safari de iOS no reproduce Opus en todos los contenedores.
