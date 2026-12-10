# QA en celulares reales

Esto es lo único de todo el proyecto que no se puede hacer desde una compu.
El juego ya está medido, balanceado y revisado en escritorio; lo que falta
es que alguien lo abra en un celular de verdad, y sobre todo **dentro del
webview de Instagram**, que es por donde va a entrar la mayoría de la gente.

Lleva unos 40 minutos por dispositivo. Se puede repartir entre varias
personas: cada una hace una columna.

---

## Medidor de FPS

El juego trae un medidor que no se ve nunca, salvo que se lo pida:

```
https://apimienta-cloud.github.io/juego-papa-noel-grido/?qa=1
```

Arriba a la izquierda aparece un recuadro con:

- **FPS promedio** del último medio segundo
- **peor 3s**: el peor frame de los últimos tres segundos, convertido a FPS.
  Este es el número que importa: un tirón de 100 ms se ve, aunque el
  promedio diga 60.
- **peor total**: el peor frame de toda la sesión
- la escena activa y la resolución lógica
- el heap de JavaScript (sólo en Android/Chrome)

Se pone **verde** arriba de 50, **amarillo** entre 30 y 50 y **rojo** cuando
bajó de 30, que es el piso que pide el brief.

Para pasarlo dentro de Instagram: poné el link con `?qa=1` en la bio o en
una story de prueba y entrá desde ahí. Escribirlo a mano en el navegador de
Instagram no se puede.

---

## Sondeo de superposiciones (automático)

El alto lógico va de 1150 a 1700 px y casi todo está puesto en fracciones de
esa altura, así que **a 1150 las cosas se juntan**. Peor: `Boton` agrega 32 px
de zona sensible alrededor del dibujo, así que dos botones que se ven
separados pueden compartir píxeles táctiles.

Para no buscarlo a ojo, pegá esto en la consola con el juego abierto. Sondea
la pantalla punto por punto preguntándole a Phaser qué hay debajo, así mide lo
que toca el dedo y no lo que uno cree que dibujó:

```js
const g = window.__GRIDO__;
const LISTA = (sc) => { const ip = sc.input;
  // Los recién creados viven en _pendingInsertion hasta el primer update.
  return [...(ip._list||[]), ...(ip._pendingInsertion||[])]
    .filter(o => o.input && o.input.enabled && o.visible); };
const TACTIL = (sc, H, paso = 4) => {
  const W = 720, cam = sc.cameras.main, lista = LISTA(sc);
  const nom = (o) => o.text ? o.text.slice(0,22).replace(/\n/g,'·')
    : (o.list && o.list.find(c=>c.text)?.text?.slice(0,22)) || o.type+'@'+Math.round(o.y);
  const ch = new Map(), vistos = new Set(), p = {x:0,y:0};
  for (let y=2;y<H;y+=paso) for (let x=2;x<W;x+=paso) { p.x=x; p.y=y;
    const hits = sc.input.manager.hitTest(p, lista, cam);
    hits.forEach(o=>vistos.add(o));
    for (let i=0;i<hits.length;i++) for (let j=i+1;j<hits.length;j++)
      ch.set(nom(hits[i])+' | '+nom(hits[j]), 1);
  }
  return { choques: [...ch.keys()], mudos: lista.filter(o=>!vistos.has(o)).map(nom) };
};
// Cambiá la altura y recorré las pantallas:
g.scale.resize(720, 1150); g.scene.start('Menu');
```

`choques` son zonas táctiles pisadas y `mudos` son interactivos a los que no
llega ni un píxel (tapados o fuera de pantalla). Las dos listas tienen que
dar vacías a 1150 **y** a 1559.

El sondeo **no ve** las superposiciones que son sólo visuales: un texto que
cruza un botón sin ser tocable no aparece. Para eso hay que comparar las
cajas de dibujo de los textos, y ojo que la caja de texto de Phaser es más
alta que la letra (deja lugar para acentos y colas), así que una pantalla de
pares etiqueta-arriba/valor-abajo como Récords da falsos positivos.

## Dispositivos mínimos

| # | Equipo | Navegador | Por qué |
|---|---|---|---|
| 1 | Android gama media (tipo Moto G, Samsung A2x) | Chrome | Es el equipo más común en Uruguay. Si acá anda a 60, anda en todos lados. |
| 2 | El mismo Android | **Webview de Instagram** | Es el camino real de la campaña. Tiene menos memoria y a veces no tiene WebGL acelerado. |
| 3 | iPhone (cualquiera de los últimos 4 años) | Safari | El audio, el `localStorage` en incógnito y el guardado de imágenes se comportan distinto. |
| 4 | El mismo iPhone | **Webview de Instagram** | Acá es donde `navigator.share` y la descarga de imágenes fallan. |
| 5 | Android o iPhone viejo (5+ años) | el que tenga | Para ver el piso. Si acá anda a 30 está bien. |

---

## Checklist

Marcá ✅ / ❌ y anotá el equipo al lado de cada ❌.

### Arranque

- [ ] El juego carga en menos de 5 segundos con datos móviles (no wifi)
- [ ] La pantalla de carga no se queda trabada
- [ ] **No hay franjas negras** arriba y abajo: el juego ocupa toda la pantalla
- [ ] El menú se lee entero sin scrollear
- [ ] El título, el personaje y el botón JUGAR no se pisan entre sí

### Partida

- [ ] Mantener apretada la mitad izquierda hace volar, y se siente inmediato
- [ ] Tocar la mitad derecha tira una conservadora
- [ ] Se puede **volar y tirar al mismo tiempo** con dos dedos
- [ ] El FPS promedio no baja de 50 en una partida completa
- [ ] El **peor 3s** no baja de 30 en ningún momento
- [ ] Los fuegos artificiales no hacen tirón cuando explotan
- [ ] El imán de la bolsa mágica, con muchos cucuruchos en pantalla, no hace tirón
- [ ] La caja de regalo dorada se ve venir y no se confunde con un cucurucho
- [ ] Las ocho transformaciones se controlan bien con el pulgar:
      trineo (vuela solo), Rudolph (mantener baja, soltar sube), duende y
      cascanueces (tocar = saltar), bola (brincos cortos), cohete (tocar =
      impulso), bolsa y escudo (control normal)
- [ ] Un golpe con un vehículo puesto lo rompe y **la partida sigue**
- [ ] Después de romperlo se nota el parpadeo de invulnerabilidad
- [ ] Con un vehículo de piso no aparece ninguna antena inesquivable
- [ ] Se puede entregar con las ocho transformaciones
- [ ] Las bochas del jetpack no hacen tirón volando sostenido
- [ ] La partida dura entre 60 y 90 segundos jugando normal
- [ ] Cuando la barra de calor pasa el 75% se nota el aviso sin tener que mirarla

### Obstáculos nuevos

- [ ] La **avioneta** siempre avisa antes con el triángulo del borde derecho,
      y el aviso aparece a la misma altura por la que después pasa
- [ ] El **regalo que cae** (verde y rojo) no se confunde con la caja de
      regalo dorada que da una transformación. Esto es lo primero que hay
      que mirar: son los dos regalos del juego y hacen cosas opuestas
- [ ] La **pelota de playa** se ve picar y se puede anticipar el rebote
- [ ] El **dron** cambia de altura y se nota que es un cambio, no un vaivén
- [ ] La **guirnalda** cuelga desde arriba y deja pasar por abajo sin pelearse
      con una antena o una chimenea al mismo tiempo
- [ ] La **cometa** se distingue del globo de lejos (la cola)
- [ ] Se nota el ritmo: tramos apretados y después un respiro corto
- [ ] En ningún momento queda un obstáculo inesquivable

### Coleccionables y paisajes

- [ ] Las letras **G-R-I-D-O** se ven venir y salen siempre de a una,
      la que falta
- [ ] La fila de letras del HUD se lee sobre cualquier fondo, y la que se
      junta prende en dorado
- [ ] Juntar las cinco festeja y se entiende que dio 600 puntos
- [ ] El bastón y la estrella se notan distintos de un cucurucho más
- [ ] Los helados de sabores no se confunden con los globos
- [ ] Las formaciones (líneas, arcos, ondas) marcan caminos que se pueden
      seguir sin chocar
- [ ] Las cinco capas del fondo se leen separadas, sin que ninguna compita
      con los obstáculos
- [ ] El paisaje **cambia** al cambiar de departamento y se reconoce
      (Montevideo, Maldonado y Río Negro son los más fáciles de chequear)
- [ ] El contador `01/19` y la cuota `2/3` se leen de reojo
- [ ] El departamento cambia recién cuando la última sucursal salió de
      pantalla, nunca con una entrega en el aire
- [ ] El fin de partida muestra el puntaje separado por entregas,
      coleccionables y distancia, y los números cierran con el total

### Práctica

- [ ] Después de la primera partida aparece **Practicar** en el menú
      (antes no tiene que estar)
- [ ] La grilla de departamentos entra entera en pantalla **sin scrollear**
- [ ] Tocar un departamento arranca ahí, y el cartel del nombre lo confirma
- [ ] El cartel `PRÁCTICA · no cuenta para el récord` se ve toda la partida
      y no tapa el `01/19` ni el nombre del departamento
- [ ] Hacer un puntaje más alto que el récord practicando **no** cambia el
      récord, ni suma cucuruchos, ni pinta el mapa, ni completa misiones
- [ ] El fin de una práctica dice que no contó, y no ofrece el cupón
- [ ] JUGAR DE NUEVO después de una práctica vuelve al departamento donde
      **arrancó** la práctica, no donde terminó
- [ ] **Importante:** salir de una práctica al menú y darle a JUGAR arranca
      una partida normal (desde Montevideo, con cartel de práctica apagado).
      Si arranca otra práctica, está el bug de los datos de escena de Phaser
- [ ] En una carrera normal, el fin de partida muestra **Seguir desde X**
      al lado de JUGAR DE NUEVO, y los dos se tocan sin que el dedo falle
- [ ] Si perdiste en Montevideo, el **Seguir desde** no aparece

### Récords y medallas

- [ ] Misiones → **Ver mis récords** abre la pantalla, y entra entera
      **sin scrollear** (probar en el celular más chico que tengas)
- [ ] Los ocho récords muestran `—` cuando todavía no hay marca, y el
      número en dorado cuando la hay
- [ ] El mejor puntaje de arriba coincide con el del menú y el del fin de
      partida
- [ ] Tocar una medalla muestra su nombre y su pista abajo; las ganadas
      salen en dorado y las que faltan dicen "Todavía no" y lo que pagan
- [ ] Al superar un récord, el fin de partida lo dice; al ganar una
      medalla, los cucuruchos que muestra ya incluyen los 120
- [ ] Una partida de **práctica** no cambia ningún récord ni gana medallas

### El cierre de los 19

- [ ] Al abastecer el departamento 19, el fin de partida se tapa con el
      cierre: mapa encendido, Papá Noel en trineo y el mensaje
- [ ] El botón para cerrarlo aparece a los ~2,6 s y recién ahí se puede salir
- [ ] Detrás del velo no se lee nada de la pantalla de resultados
- [ ] Al cerrarlo quedan los resultados de siempre, con la mochila celeste
      ya desbloqueada en Mochilas
- [ ] Pasa **una sola vez**: la partida siguiente no lo vuelve a mostrar

### Pausa

- [ ] El botón de pausa se ve arriba a la derecha durante toda la partida
      y no lo tapan el combo ni las letras G-R-I-D-O
- [ ] Tocarlo pausa **sin tirar una conservadora** (mirá el contador antes
      y después)
- [ ] "Seguir" retoma la partida donde estaba; "Salir" vuelve al menú
- [ ] Minimizar el juego o atender una llamada también lo pausa

### Lo que se pisaba (revisar en el celular más chico)

- [ ] Tutorial: "Siguiente" y "Saltear" no comparten zona táctil
- [ ] Cupón: "Copiar código" y "Guardar imagen" tampoco
- [ ] Cupón: el QR no tapa el "Mostralo en cualquier heladería Grido",
      y se escanea con la cámara del celular desde ~30 cm
- [ ] Práctica con los 19 desbloqueados: la grilla entra entera y el
      botón "Volver" se puede tocar

### Audio

- [ ] No suena nada hasta el primer toque (así lo exigen iOS y Android)
- [ ] Después del primer toque sí suena
- [ ] El botón de mute funciona y se acuerda la próxima vez que entrás
- [ ] Al minimizar la app, la música se corta
- [ ] Al volver, el juego está **en pausa** y no perdiste la partida

### Interrupciones (esto rompe muchos juegos web)

- [ ] Entra una llamada → al volver, el juego está en pausa
- [ ] Llega una notificación y se baja la cortina → al volver, en pausa
- [ ] Se bloquea la pantalla y se desbloquea → en pausa, nada roto
- [ ] Girar el celular a horizontal y volver a vertical no rompe nada

### Cupón

- [ ] Al pasar el puntaje, el botón del cupón se habilita
- [ ] El formulario abre el **teclado correcto** (mail con @, teléfono numérico)
- [ ] Cuando el teclado se abre, **el campo que estás escribiendo se ve**
- [ ] El desplegable de departamento se puede usar con una mano
- [ ] No se puede enviar sin tildar los dos consentimientos
- [ ] El código llega y se ve grande
- [ ] El QR se escanea con la cámara de otro celular
- [ ] El botón de copiar copia de verdad (pegalo en WhatsApp para comprobar)
- [ ] El botón de guardar deja la imagen en la galería **o** muestra la imagen
      con el cartel "mantené apretada" (en iOS va a ser siempre esto último)

### Compartir

- [ ] "Compartir" abre el menú nativo del sistema, o
- [ ] descarga la imagen, o
- [ ] muestra la imagen a pantalla completa para guardarla a mano
- [ ] La imagen es 9:16 y entra en una story sin recortarse
- [ ] El QR de la imagen lleva al juego
- [ ] El link pegado en WhatsApp muestra la imagen de preview y el título

### Ranking

- [ ] Se puede poner un apodo
- [ ] Un apodo con insulto es rechazado
- [ ] Aparece tu puesto aunque estés afuera del top 10

### Accesibilidad

- [ ] Todos los botones se tocan cómodos con el pulgar, sin errarle
- [ ] Con "efectos reducidos" prendido el juego sigue siendo jugable
- [ ] Con la vibración prendida, vibra al chocar (Android; en iPhone no vibra
      y está bien: la API no existe)
- [ ] El texto se lee con el sol de frente (probalo afuera, en serio)

### Consentimiento y legales

- [ ] El cartel de cookies aparece **antes** de que se cargue ningún script
      de medición
- [ ] "Rechazar" se ve igual de fácil de apretar que "Aceptar"
- [ ] Rechazar no rompe nada y no vuelve a preguntar
- [ ] Los links a bases y condiciones y a privacidad abren y se leen

### Sin conexión / conexión mala

- [ ] Con el modo avión prendido, el juego avisa que el cupón y el ranking
      no están disponibles, y **se puede seguir jugando**
- [ ] Con 3G lento el juego carga igual (tarda, pero carga)

---

## Qué hacer con cada ❌

Anotá: **qué equipo, qué navegador, qué pasó y qué estabas haciendo**. Con
eso alcanza. Si es un problema de FPS, sacale captura al medidor en el
momento del tirón: el número de "peor 3s" dice cuánto duró.

---

## Lo que ya está medido y no hace falta volver a chequear

- **Peso de la primera carga**: 783 KB (375 KB de código y fuentes
  comprimidos + 408 KB de imágenes). El límite del brief son 3 MB.
- **Duración de la partida**, simulada con `npm run balance`:

  | Nivel | Dura | Cómo termina |
  |---|---|---|
  | Primera vez | 45 s | se derrite |
  | Ya le agarró la mano | 68 s | se derrite |
  | Promedio | 74 s | se derrite |
  | Bueno | 82 s | se derrite |
  | Experto | 90 s | amanece |

  La simulación no cuenta los choques, así que en la cancha los números dan
  un poco más cortos. El objetivo del brief (60–90 s) se cumple de "ya le
  agarró la mano" para arriba.
- **Errores de consola**: las 10 pantallas se arman sin un solo error.
- **Sintaxis**: el build sale en ES2020, sin nada que un webview viejo no
  entienda.
