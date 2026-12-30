# Qué hay que diseñar — Verano Grido

Pedido de arte para el juego. Hoy **casi todo está dibujado por código**:
funciona, se entiende y está en la paleta de marca, pero es geometría
simple y se nota. Esto es lo que un diseñador puede reemplazar, en orden
de cuánto mejora el juego por hora de trabajo.

Nada de esto frena el desarrollo. El juego está terminado y jugable con
el arte actual: las piezas se van cambiando de a una, sin tocar código,
mientras lleguen con el nombre y la medida de acá.

---

## 0. Estado al 30/12/2026

Llegaron y entraron **32 piezas**: el personaje, la heladería, las ocho
transformaciones, los diez obstáculos y los diez coleccionables. De esas,
**los diez obstáculos salieron después**, cuando Grido pidió que lo que
choca fuera todo clima — están listados en [§5](#5-prioridad-4--obstáculos-y-cosas-para-juntar)
y guardados en `materiales/`. Las otras 22 siguen en el juego tal cual.

Después de eso Grido acortó tres veces más: primero a ocho piezas de
clima, enseguida a dos —la nube y una cortina de lluvia—, y al final a
**tres nubes: una con lluvia, otra con rayo y otra con nieve**, sin la
cortina. Así que de los obstáculos queda por dibujar mucho menos de lo
que decía este documento hace unas horas: tres piezas en vez de ocho, y
las tres son la misma nube con distinto clima colgando.

Faltan tres cosas:

| Qué | Cuántas | Dónde está el detalle |
|---|---|---|
| Las tres costas y los tres suelos | 6 | [§6](#6-prioridad-5--los-fondos) |
| Los hitos departamentales | 19 | [§7](#7-prioridad-6--los-19-hitos-departamentales) |
| Los otros cuatro personajes (skins) | 4 | acá abajo |
| Las tres nubes: con lluvia, con rayo y con nieve | 3 | [§5](#5-prioridad-4--obstáculos-y-cosas-para-juntar) |

### Los cuatro personajes que faltan

Esto es nuevo y salió de integrar lo que ya llegó. El repartidor dibujado
trae la mochila de cucuruchos **puesta**, y la mochila era justamente lo
único que cambiaban las cinco skins desbloqueables. Así que la skin dejó
de ser una mochila y pasó a ser el personaje entero.

Hacen falta **cuatro recoloreos de la pose de vuelo** (la misma de
`pn-vuelo`, mismo dibujo, mismo tamaño, sólo cambia el color del helado
de la mochila):

| Archivo | Sabores de los dos cucuruchos |
|---|---|
| `pn-vuelo-roja.png` | frutilla y crema |
| `pn-vuelo-verano.png` | limón y naranja |
| `pn-vuelo-dorada.png` | dulce de leche |
| `pn-vuelo-celeste.png` | menta y crema |

Hasta que lleguen, las cinco skins se desbloquean y se eligen igual pero
se ven todas como la clásica. No rompe nada.

### Un archivo que quedó sin usar

`Caja de conos de helado con estrella.png`. El juego no distingue una caja
que trae un cucurucho dorado de una que no, así que no hay dónde ponerla.
Queda guardada por si algún día se quiere marcar la diferencia.

---

## 1. Cómo entregarlo (esto vale para todo)

| | |
|---|---|
| **Formato** | PNG-24 con transparencia (RGBA). Yo los paso a WebP. |
| **Medida** | La **proporción** de cada tabla; el tamaño, el doble o más. Si dice 220×320, cualquier cosa de 440×640 para arriba sirve: lo reescalo yo. Lo que importa es que la forma sea la de la tabla, porque de ahí sale el lugar que ocupa en pantalla. |
| **Fondo** | Transparente. Sin fondo blanco, sin cuadro de color. |
| **Recorte** | Pegado al contenido, sin margen transparente de más. |
| **Sombras** | **No hornear sombras ni glow.** El juego las agrega solo; si vienen en el PNG, salen dobles. |
| **Nombre** | El de la primera columna de cada tabla, tal cual, en minúscula y con guiones. |

### Lo que condiciona el dibujo

El juego es **vertical, de celular, y todo se mueve**. La pantalla es de
720 px de ancho en coordenadas de juego (de ahí salen las medidas) y entre
1150 y 1700 de alto según el teléfono.

- **Las piezas se ven chicas y en movimiento.** Siluetas claras y formas
  grandes. Un detalle de menos de 4 px no se ve nunca.
- **El fondo es cielo celeste de día.** Todo tiene que leerse sobre
  celeste claro, no sobre negro. Las piezas claras necesitan un borde o
  un contorno propio.
- **Mirada de perfil, mirando a la derecha.** El personaje y los
  vehículos avanzan hacia la derecha de la pantalla.
- **Estilo:** plano, vectorial, contornos limpios. No fotorrealista, no
  3D renderizado, no degradés sutiles.

### Paleta de marca

| | |
|---|---|
| Azul Grido | `#10069F` |
| Rojo | `#E62A29` |
| Dorado | `#FFC72C` |
| Celeste | `#5AB4F0` |
| Blanco | `#FFFFFF` |

### Presupuesto de peso

El juego entero tiene que cargar en menos de 3 MB para que ande en el
navegador de Instagram. Hoy usa 1,8 MB. **Queda ~1 MB para arte nuevo**,
ya convertido a WebP. Son unos 25 KB por pieza grande. No es poco para
arte plano, pero sí descarta texturas fotográficas.

---

## 2. Prioridad 1 — El personaje

**Lo más importante de la lista.** Es lo que el jugador mira durante los
cuatro minutos enteros de partida y lo que va a salir en las placas que
se comparten.

Es un **repartidor de Grido**: joven, uniforme azul de marca, gorra con
visera. Reparte helado desde el aire. Antes era Papá Noel; lo cambiamos y
el dibujo por código actual es el reemplazo provisorio.

| Nombre | Medida @1x | Qué es | Dónde se ve |
|---|---|---|---|
| `repartidor-vuelo` | 220×320 | Volando, de perfil, mirando a la derecha. Cuerpo apenas inclinado hacia adelante. | **Toda la partida.** La pose que más se ve. |
| `repartidor-choque` | 220×320 | El golpe: cara de susto, brazos abiertos, gorra saltando. | Cada vez que choca (2,5 s). |
| `repartidor-festejo` | 256×400 | Festejando, de frente, brazo arriba. | Pantalla de fin de partida si llegó. |
| `repartidor-calor` | 256×400 | Acalorado, derretido, agotado. | Pantalla de fin de partida si no llegó. |

**Las cuatro poses tienen que ser el mismo personaje**: misma cara,
mismas proporciones, mismo uniforme. Si se entrega una sola para
arrancar, que sea `repartidor-vuelo`.

Qué tiene que tener sí o sí:

- **Uniforme azul `#10069F`** con la sonrisa de Grido en el pecho.
- **Gorra con visera**, azul. La visera marcada: es lo que lo hace
  reconocible de perfil y chico.
- **Algo de helado en la mano** en la pose de vuelo (un cucurucho).
- Libertad total en edad, pelo y cara. **No** barba blanca.

---

## 3. Prioridad 2 — La heladería

| Nombre | Medida @1x | Qué es |
|---|---|---|
| `sucursal` | 380×492 | El local de Grido que hay que abastecer. |

El archivo que hay hoy (`public/assets/sucursal.webp`) **está mal
recortado**: es un primer plano de un costado del kiosco, cortado arriba
y abajo. En el juego se ve como una caja azul sin forma.

Hace falta **el kiosco entero**, de frente o en tres cuartos, con el
cartel de Grido legible y la silueta cerrada. Aparece 28 veces por
partida, así que es la segunda cosa que más se mira después del
personaje.

---

## 4. Prioridad 3 — Las ocho transformaciones

El repartidor se transforma mientras juega. Son ocho vehículos; se ven de
perfil, mirando a la derecha, **con el personaje arriba o adentro**.

| Nombre | Medida @1x | Qué es |
|---|---|---|
| `veh-camion` | 300×150 | El camión repartidor de Grido. |
| `veh-tabla` | 300×170 | Tabla de surf, el personaje agachado arriba. |
| `veh-patineta` | 150×220 | Patineta. |
| `veh-carrito` | 160×220 | Carrito de helados de calle. |
| `veh-pelota` | 210×210 | Pelota de playa gigante. |
| `veh-cohete` | 150×300 | Cohete. |
| `veh-bolsa` | 130×160 | Bolsa de mandados. |
| `veh-hielo` | 110×110 | Cubo de hielo. |

---

## 5. Prioridad 4 — Obstáculos y cosas para juntar

Piezas chicas. Se ven un segundo y hay que reconocerlas al instante, así
que importa más la silueta que el detalle.

### Obstáculos: son tres nubes, una por cada clima

Grido pidió primero que **lo que choca sea todo clima** —y salieron los
diez obstáculos que habías dibujado—, después que **los únicos
obstáculos sean la nube y la lluvia**, y ahora **tres nubes: una con
lluvia, otra con rayo y otra con nieve**, sin la cortina de agua que
colgaba del techo. Así quedó: tres piezas, hoy **dibujadas por código**.

| Nombre | Medida @1x | Qué es |
|---|---|---|
| `nube-lluvia` | 230×210 | Nube de tormenta con un chaparrón cayendo de la panza |
| `nube-rayo` | 230×210 | La misma nube con un rayo saliendo de la panza |
| `nube-nieve` | 230×210 | La misma nube con copos cayendo |

Lo importante de las tres está en cómo se parecen y en cómo se
diferencian, así que va aparte:

- **El cuerpo de nube es el mismo en las tres.** Misma silueta, mismo
  color, mismo tamaño. No es ahorro de trabajo: las tres se esquivan
  igual, y si tuvieran siluetas distintas el jugador creería que cada
  una pide algo distinto y perdería tiempo averiguando que no. Lo único
  que cambia es qué les cuelga.
- **Lo que cuelga ocupa el tercio de abajo**, más o menos de y=100 para
  abajo, y más angosto que la nube: unos 105 px de ancho, centrado.
- **Lo que cuelga tiene que deshacerse en el aire.** Nada de bordes
  rectos abajo. La primera versión de código le puso un velo
  rectangular detrás y en pantalla se veía la caja: un rectángulo gris
  flotando debajo de la nube. Un obstáculo de clima no puede tener
  esquinas.
- **Pero tiene que leerse lleno.** La caja entera mata, cola incluida.
  Si la cola es un puñado de rayitas sueltas sobre cielo, el jugador no
  ve un obstáculo y chocar se siente injusto. Tiene que verse tan sólida
  como la nube sin tener contorno. La versión de código lo resuelve con
  franjas cada vez más angostas y más transparentes.
- **Dejá 8 px de aire transparente** arriba y a los costados. Si el
  dibujo toca el borde del archivo, en pantalla se ve cortado.

Y tres cosas de las que no se pueden escapar:

- **Se ven sobre cielo celeste claro**, así que necesitan contorno
  oscuro propio. El rayo amarillo sin contorno se pierde contra el sol.
- **También se ven sobre la ciudad y sobre la sucursal.** Esto es
  nuevo: ahora hay nubes apoyadas en el piso, y ahí abajo el fondo no es
  cielo liso sino vidriera, cartel y gente. Los copos blancos sin
  contorno, sobre la vidriera azul de un local, parecen agujeros.
- **Ninguna puede parecerse a un cucurucho, a una caja de conos ni al
  sol**: son las tres cosas que el jugador ya tiene en pantalla y
  confundirlas cuesta una partida. Tampoco a las nubes blancas del
  fondo, que no hacen nada.

### Los siete dibujos de clima que no llegaron a pedirse

Entre un pedido y el otro hubo ocho obstáculos de clima, y este
documento llegó a listarlos. **No los dibujes.** Quedan acá sólo para
que no se pidan dos veces: `remolino` (112×300), `ola` (152×240),
`rafaga` (176×84), `centella` (128×128), `pedrisco` (124×124), `rayo`
(86×400) y la cortina de `lluvia` (110×400), que sí llegó a estar en el
juego y duró un día. El rayo volvió, pero como lo que le cuelga a una
nube, no como pieza suelta.

### Los diez dibujos de obstáculos que quedaron sin uso

No se tiraron, están en `materiales/`. Si alguna vez se vuelve atrás,
están.

| Archivo | Por qué salió |
|---|---|
| `Globo.png` | Un globo de playa no amenaza a nadie. |
| `Cometa.png` | Un barrilete tampoco. |
| `Avioneta.png` | No es clima. |
| `Guirnalda.png` (los banderines) | No es clima. |
| `Antena.png` | No es clima. |
| `Chimenea.png` | No es clima. |
| `Gaviota.png` | No es clima. |
| `Dron.png` | No es clima. |
| `Pelota.png` | No es clima. |
| `Icono.png` (el coco) | No es clima. |

Con ellos se fue también el **fuego artificial**, que entraba desde la
derecha más rápido que el mundo y explotaba. Era lo último que quedaba
del juego de Navidad y nunca tuvo dibujo tuyo: estaba hecho por código.

### Para juntar (dan puntos)

| Nombre | Medida @1x | Qué es |
|---|---|---|
| `conito-dorado` | 52×66 | Cucurucho dorado. La moneda del juego. |
| `caja-conos` | 84×72 | Caja de cucuruchos: recarga el stock. |
| `conservadora-dorada` | 120×120 | Conservadora dorada. Es el power-up. |
| `palito` | 90×130 | Palito de agua. |
| `helado-dulcedeleche` | 90×90 | Cucurucho de dos bochas. |
| `helado-frutilla` | 90×90 | Igual, otro color. |
| `helado-menta` | 90×90 | Igual, otro color. |
| `helado-chocolate` | 90×90 | Igual, otro color. |
| `estrella` | 90×90 | Estrella dorada. |
| `palmera` | 170×260 | Palmera de adorno (no choca). |

Los cuatro helados pueden ser **el mismo dibujo en cuatro colores**.

---

## 6. Prioridad 5 — Los fondos

Tres ambientaciones —**ciudad, campo, playa**— y el jugador las recorre en
ese orden en cada partida. Cada una son tres capas que se mueven a
distinta velocidad.

**Las nueve tienen que ser repetibles en horizontal**: el borde derecho
tiene que pegar exacto con el izquierdo, porque se repiten sin corte
durante minutos.

Esto es lo que más se rompió hasta ahora. `Nubes.png` llegó con media
nube pegada al borde izquierdo y otra media, distinta, pegada al
derecho; al repetirse quedaban una al lado de la otra y se veía un corte
vertical cada pantalla. Y como el dibujo llegaba pegado también a los
bordes de arriba y abajo, las nubes de las puntas se veían cortadas al
ras. El build ahora lo corrige solo —corre la tira para que la costura
caiga en un hueco y le agrega aire arriba y abajo—, pero el arreglo es
un parche: **si la tira viene cerrada de origen queda mejor**. Lo mismo
vale para el aire: dejá unos píxeles transparentes arriba y abajo, que
nada toque el borde de la caja.

| Nombre | Medida @1x | Capa |
|---|---|---|
| `nubes-dia` | 720×200 | Nubes. Una sola, sirve para las tres. |
| `lejania-ciudad` | 720×280 | Skyline lejano, lavado por la distancia. |
| `lejania-campo` | 720×280 | Lomadas lejanas. |
| `lejania-playa` | 720×280 | Horizonte de mar. |
| `costa-ciudad` | 720×300 | Edificios de media distancia. |
| `costa-campo` | 720×300 | Arboleda, molinos, campo. |
| `costa-playa` | 720×300 | Médanos, sombrillas. |
| `suelo-ciudad` | 720×180 | Vereda y calle. |
| `suelo-campo` | 720×180 | Ruta y pasto. |
| `suelo-playa` | 720×180 | Arena y orilla. |

El cielo **no** es una imagen: es un degradé que dibuja el juego, así que
las tres capas de arriba tienen que tener transparencia donde va el
cielo.

---

## 7. Prioridad 6 — Los 19 hitos departamentales

| Nombre | Medida @1x | Qué es |
|---|---|---|
| `hito-montevideo` … | 300×230 cada uno | Un monumento o paisaje reconocible por departamento. |

Diecinueve piezas, una por departamento (Montevideo, Canelones,
Maldonado, Rocha, Colonia, Salto, Paysandú, Soriano, Río Negro,
Tacuarembó, Rivera, Artigas, Cerro Largo, Treinta y Tres, Lavalleja,
Florida, Flores, Durazno, San José).

Aparecen de fondo cuando el jugador entra a cada departamento. Es lo que
hace que el recorrido se sienta uruguayo. **Es la prioridad más baja
porque son muchas piezas y las actuales cumplen**, pero es donde más se
nota el cariño si se hacen bien.

---

## 8. Lo que NO hay que diseñar

Para que no se trabaje de más:

- **Las cinco mochilas** (`mochila-*.webp`, 200×300). Ya están y
  funcionan. Son los skins que se desbloquean.
- **El logo de Grido** y las tres fotos de producto (palito frutilla,
  palito naranja, bombón). Son material de marca que ya vino de Grido.
- **La tipografía y los botones.** Son tipografía de marca dibujada por
  el juego; cambiarlos es tocar código, no un PNG.
- **El mapa de Uruguay** de la colección: es vectorial, generado.
- **Los fuegos artificiales y los efectos de partículas.**
- **`arbol.webp`, `guirnalda.webp` y `titulo-fiestas.webp`**: son los
  restos de la versión navideña. Ya no se usan. Se borran cuando se
  confirme que el juego de verano queda.

---

## 9. Orden sugerido de entrega

1. `repartidor-vuelo` — solo con esto el juego ya se ve distinto.
2. Las otras tres poses del personaje.
3. `sucursal`.
4. Las ocho transformaciones.
5. Obstáculos y coleccionables.
6. Los nueve fondos.
7. Los diecinueve hitos.

Cada tanda se puede meter al juego el mismo día que llega.
