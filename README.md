# Papá Noel Grido — juego de Navidad

**En línea:** https://apimienta-cloud.github.io/juego-papa-noel-grido/

Endless runner vertical para la campaña de Navidad de **Grido Uruguay**. Papá Noel vuela con un jetpack de cucuruchos abasteciendo las heladerías Grido de los 19 departamentos, antes de que el calor le derrita todo el stock.

Mobile-first, en vertical, pensado para abrirse desde un link de Instagram o Facebook.

---

## Tres nubes y un piso que se cierra (30/12/2026)

Quinta pasada sobre los obstáculos, y la primera que agrega algo en vez
de sacar. Grido pidió tres cosas en una línea: que las nubes sean tres
—una con lluvia, otra con rayo, otra con nieve—, que la pared de lluvia
no esté más, y que haya nubes abajo "para que no se pueda hacer todo por
abajo".

### Las tres nubes

| Pieza | Medida | Qué cuelga |
|---|---|---|
| `tex-nube-lluvia` | 230×210 | Hilos de agua en diagonal |
| `tex-nube-rayo` | 230×210 | Un rayo dorado con contorno oscuro |
| `tex-nube-nieve` | 230×210 | Cinco copos de seis puntas |

El cuerpo de nube es **uno solo**, compartido (`cuerpoNube`). No es
ahorro de trabajo: las tres se esquivan exactamente igual, y tres
siluetas distintas le prometerían al jugador tres mecánicas que no
existen.

Se fue la cortina de lluvia que colgaba del techo. Era la única pieza
que pedía algo distinto —bajar, en vez de elegir altura—, así que el
juego perdió esa mecánica a propósito. Con ella se fue el anclaje
`'techo'` entero de `Obstacle.js`.

### El carril de abajo, que es el pedido de fondo

"Que no se pueda hacer todo por abajo" no se arregla bajando las nubes:
se arregla **garantizando** que bajen. Antes la altura salía de un
sorteo uniforme en una banda única, y el azar deja rachas; con cuatro
nubes altas seguidas el jugador descubre que pegado al piso no lo toca
nada, y a partir de ahí la partida es sostener el dedo abajo cuatro
minutos.

Ahora hay tres carriles —`alto`, `medio`, `bajo`— y una regla: después
de dos nubes que dejaron el piso libre, la tercera va abajo sí o sí.
Medido en cuatro minutos de partida, el carril de abajo se lleva el 46 %
de las nubes y nunca hay más de dos altas seguidas (tres si justo hay
una sucursal al lado, que manda la nube arriba por otra razón).

"Abajo" quiere decir **apoyada en el piso**, no cerca: el clamp la deja
con el punto más bajo de su vaivén exactamente sobre el pavimento.
Cerca del piso deja un hueco de 70 u 80 px y el repartidor entra igual,
que es justo el agujero que había que tapar.

La prueba más clara es un jugador que no toca nada. Sin dedo en la
pantalla la gravedad lo lleva al piso y se queda ahí:

| | Aguanta |
|---|---|
| Antes, banda única | la partida entera |
| Con el carril de abajo | **9,6 s** |

### Tres cosas que salieron de probarlo

- **La primera nube de la partida no puede ir abajo.** Con el carril
  habilitado desde el arranque, el jugador quieto moría a los **4 s**,
  antes de haber tocado la pantalla una sola vez. Eso no enseña nada.
  Ahora la primera va siempre al medio, que deja hueco de los dos lados.
- **El velo rectangular se veía.** Detrás de la lluvia y de la nieve va
  un velo que le da cuerpo a la cola, para que el hitbox no cobre
  golpes contra lo que parece aire. La primera versión era un rectángulo
  redondeado y en pantalla se leía la caja: un rectángulo gris flotando
  abajo de la nube. Ahora son ocho franjas cada vez más angostas y más
  transparentes, y la cola se deshace en el aire.
- **Los copos redondos no eran nieve.** Círculos blancos con anillo
  oscuro: sobre la vidriera de una sucursal parecían agujeros. Son
  estrellas de seis puntas, que es como dibuja la nieve todo el mundo.
  El miedo a que una estrella chica se volviera mancha no tenía base: la
  textura se dibuja a 1:1 de la resolución lógica y en un celular el
  canvas se **agranda**.

### El hitbox ahora perdona distinto a lo ancho que a lo alto

0,62 de ancho contra 0,78 de alto. El dibujo mide 230 de ancho, pero de
la panza para abajo sólo ocupa los 105 del medio: las dos esquinas de
abajo son aire, y un hitbox del ancho entero cobraría esos golpes.
A lo ancho el perdón casi no se nota, porque el obstáculo entra de
costado y lo que decide el choque es el perfil vertical.

### Lo que esto no dice

`npm run balance` sigue dando los mismos números y sigue sin medir nada
de esto: el simulador no modela carriles ni alturas de obstáculo. Y el
piloto automático que usé para las pruebas es demasiado tonto para decir
si la dificultad quedó bien —sólo mira el obstáculo más cercano—, así
que eso hay que jugarlo.

---

## Sólo la nube y la lluvia, y la tira de nubes cierra (30/12/2026)

Cuarta pasada sobre los obstáculos, y el arreglo de la nube
cortada. Son dos cosas distintas que se tocan en el mismo lugar.

### De ocho obstáculos a dos

Grido pidió que **los únicos obstáculos sean la nube y la lluvia**. De
los ocho de clima quedan dos:

| Queda | Era | Qué pide del jugador |
|---|---|---|
| `nube` | la `tormenta`, sin la lluvia colgando | Elegir altura |
| `lluvia` | la mecánica del `rayo`, con otro dibujo | Pasar por abajo |

Se fueron `remolino`, `ola`, `rafaga`, `centella`, `pedrisco`, `rayo` y
`granizo`, y con ellos **todo el código que sólo ellos usaban**: los
movimientos de escalón, rebote y caída, los anclajes `suelo` y `alto`,
las constantes `GRAVEDAD` y `REBOTE`, y `limpiarTipo()` en `Game.js`,
que se quedó sin llamadores. Nada de eso quedó comentado ni "por si
acaso": está en el commit `c1da122` y de ahí se saca si hace falta. Un
`case` que nadie ejecuta se pudre sin que nadie se entere.

**Dos tipos es poco y se nota.** Lo que antes daba variedad eran ocho
siluetas; ahora tiene que darlo el lugar donde aparecen. Quedan dos
perillas y son las únicas:

- la nube usa casi toda la columna de aire (`banda` de 0,06 a 0,82,
  antes de 0,12 a 0,62), así que aparece tan arriba como abajo;
- la lluvia cambia de largo en cada aparición (260 a 460 px).

Si el juego se siente repetitivo, es por acá y no por la dificultad.

### Dos arreglos que salieron de esto

**La nube se metía en el HUD.** `banda` son proporciones y no sabe
cuánto mide el dibujo, así que en la pantalla más baja que admite el
juego (1150) la nube salía centrada en y=202 —borde de arriba en 142,
18 px adentro del HUD—. Ahora `aparecer()` la recorta contra el techo y
el piso midiendo el sprite ya puesto, así que vale para cualquier alto y
para cualquier dibujo que venga después.

**Tapar la sucursal.** La guarda que evitaba poner un obstáculo encima
de una sucursal cambió de forma: antes cambiaba el tipo, ahora manda la
nube bien arriba. La lluvia no la necesita, porque cuelga del techo y
baja 460 px como mucho, o sea que nunca llega al piso, que es donde está
el local.

### La nube cortada: eran dos cortes, no uno

El reporte era "la nube sigue cortada". Mirando el juego había **dos
cosas distintas**, y la pasada anterior no había arreglado ninguna de
las dos de raíz.

**1. La tira del fondo no cerraba consigo misma.** `fondo-nubes.webp` se
dibuja con `tileSprite`, o sea que se repite de costado. Medido sobre el
archivo: la columna 0 tenía 32 píxeles de nube opaca y la 719 tenía 64.
Son dos nubes distintas, y al repetirse quedaban pegadas una a la otra:
un corte vertical cada 720 px, toda la partida. El origen está en el
dibujo entregado, que no está pensado como baldosa.

El arreglo va en `scripts/build_assets.py`, en un modo nuevo `"tira"`:

- busca la columna con menos tinta de todo el dibujo y lo **rota** para
  que esa columna caiga en el borde. La costura queda en el hueco entre
  dos nubes. No se pierde nada: sólo cambia el orden en que pasan las
  nubes;
- no mira una columna sola sino la **ventana** del ancho que después va
  a promediar el reescalado. Con una sola columna quedaban 6 píxeles de
  nube contra el borde; con la ventana quedan 2, con alfa 16 sobre 255.

**2. El build cortaba las nubes de arriba y de abajo.** `recortar_alpha`
le saca el aire transparente a los bordes. Para una pieza suelta está
bien; para una tira que se dibuja con el alto exacto de la textura
significa que las nubes quedan pegadas al borde de la banda y se ven
rebanadas. El modo `"tira"` **no recorta** y encima agrega un 5 % de
aire arriba y abajo.

Medido en el archivo que entra al juego, antes y después:

| Borde | Antes | Ahora |
|---|---|---|
| columna 0 | 32 px opacos | alfa máximo 1 |
| columna 719 | 64 px opacos | alfa máximo 16, 2 px |
| fila 0 | alfa hasta 116 | vacía |
| fila 199 | alfa hasta 197 | vacía |

De paso el archivo bajó de 31,4 a 23,1 KB.

**Y una tercera, que era la que se veía de cerca:** el dibujo por código
de la nube de tormenta tenía el círculo de arriba centrado en y=44 con
radio 52 — empezaba en y=−8 y Phaser lo recortaba al generar la textura.
La nube tenía la cúpula plana. El dibujo nuevo (`texNube`) deja 8 px de
aire en los cuatro bordes.

El respaldo por código de la tira (`texNubesDia`, que corre si el `.webp`
no baja) tenía el mismo problema de costura: la nube de x=648 se partía
contra el borde. Ahora cada nube se dibuja tres veces —en su x, un ancho
antes y un ancho después— así que la tira cierra con ella misma.

### Lo que esto no dice

Igual que la vez pasada: **`npm run balance` no mide nada de esto.** Da
los mismos números porque el simulador no modela tipos de obstáculo ni
anclajes. Pasar de ocho obstáculos a dos cambia el juego de una forma
que ese script no ve.

---

## Todos los obstáculos son clima (30/12/2026)

Tercera pasada: los seis obstáculos que quedaban sin ser clima se
convirtieron. **Las mecánicas no se tocaron** — cada uno de los
nuevos hereda el anclaje, la velocidad y el movimiento del que
reemplaza, así que el juego se juega igual y se ve distinto.

| Salió | Entró | Mecánica que hereda |
|---|---|---|
| `antena` | `remolino` | Suelo, alto y angosto |
| `chimenea` | `ola` | Suelo, ancha |
| `gaviota` | `rafaga` | Aire, rápida y baja, de frente |
| `dron` | `centella` | Aire, cambia de altura a saltos |
| `pelota` | `pedrisco` | Aire, pica contra el piso |
| `coco` | — se fundió en `granizo` | Cae de arriba girando |

El coco y el granizo hacían exactamente lo mismo con la misma física:
dos cosas que caen de arriba no son dos obstáculos, son uno con dos
dibujos. El peso del granizo subió de 0.7 a 0.9 para que la cantidad de
cosas que caen quede igual.

Quedan ocho tipos, todos clima. Los cinco dibujos nuevos están por
código en `Boot.js` y anotados en `DISEÑO.md` §5 con sus medidas; los
diez `.webp` de obstáculos salieron de `public/assets`.

### El bug que escondía: nunca hubo obstáculos de suelo

Al medir el reparto de tipos en una partida de 240 s aparecieron
**cero** `remolino` y cero `ola`. Y revisando las corridas anteriores,
tampoco había habido nunca una `antena` ni una `chimenea`.

La causa estaba en `spawnObstaculo`:

```js
const x = this.ancho + 120;               // 840, siempre
if (TIPOS[tipo].anclaje === 'suelo' && x < (this.xLibreHasta ?? -1)) {
```

`xLibreHasta` se escribía al soltar una sucursal (`x + 230`, o sea 1120)
y no se tocaba nunca más. `840 < 1120` daba verdadera desde la primera
sucursal de la partida y para siempre, así que **todo obstáculo de suelo
se cambiaba por uno de aire**. Se estaba midiendo la distancia entre una
cosa que se mueve y un número que no.

Ahora se consultan las sucursales vivas, que tienen su `x` al día:

```js
sucursalCerca(x) {
  return this.sucursales.some((s) => Math.abs(s.x - x) < 230);
}
```

Con el arreglo la partida reparte los ocho tipos parejo (en una corrida
de 240 s: tormenta 25, remolino 22, ola 16, pedrisco 14, ráfaga 13,
granizo 13, centella 13, rayo 10).

**Ojo con esto:** el juego ahora tiene obstáculos de piso que hay que
saltar, y nunca los tuvo. Es más difícil que antes. `npm run balance` da
los mismos números, pero el simulador no modela tipos ni anclajes, así
que esa igualdad no dice nada sobre este cambio — hay que probarlo a
mano.

### Cuatro dibujos que hubo que rehacer

Quedan anotados porque el diseñador se va a topar con lo mismo:

- el **remolino** empezó como elipses apiladas (una pila de platos) y
  después como un embudo beige con galones cruzados, que se leía como
  **un cucurucho dado vuelta** — justo lo que el jugador junta. Va en
  gris tierra;
- la **ola** pasó por dispenser de jabón y por canilla antes de
  funcionar. Lo que la hace ola es la asimetría, no la espuma;
- la **ráfaga** eran tres rayas rectas que parecían un logo. El gancho
  al final de cada trazo es lo que la vuelve viento;
- la **centella** era una bola dorada con rayos parejos, o sea **el
  sol**, que además está dibujado en el fondo de todas las partidas.
  Ahora el núcleo es oscuro y lo dorado son sólo los zigzags.

---

## Sólo el clima choca (30/12/2026)

Segunda pasada sobre lo mismo: Grido pidió que **todo lo que mata sea
clima**. Salieron cuatro obstáculos y un sistema entero.

| Qué salió | Era |
|---|---|
| `cometa` | Barrilete. Dibujo del diseñador, ahora sin uso. |
| `globo` | Globo de playa. Había quedado de adorno; se fue también el adorno. |
| `avioneta` | Avioneta de publicidad, la única con aviso lateral. |
| `banderines` | Tira de banderines colgando del techo. |
| `Firework.js` | El fuego artificial: entraba desde la derecha más rápido que el scroll, avisaba con un triángulo y explotaba a media pantalla. Último resto del juego de Navidad. |

Con el fuego artificial se fueron `FUEGOS` en `config.js`, las texturas
`tex-cohete` y `tex-aviso`, el grupo `this.fuegos` y su overlap, y
`avisarYSoltar()` con `AVISO_RAPIDO` — nadie más los usaba.

Quedan nueve obstáculos: `tormenta`, `rayo`, `granizo` (clima) más
`antena`, `chimenea`, `gaviota`, `dron`, `pelota` y `coco`. Los seis
últimos **no son clima**; están pendientes de decisión.

`npm run balance` no se movió: la cadencia de spawn es la misma, sólo
cambió el reparto entre tipos.

### Las nubes del menú estaban cortadas

`tex-nubes-dia` no es una nube: es una tira de 720×200, del ancho entero
de la pantalla, hecha para repetirse de costado. En `fondo.js` se ponía
como tres a cinco imágenes sueltas en posiciones al azar, y como cada una
mide lo mismo que la pantalla, la mitad quedaba afuera — de ahí las nubes
cortadas contra los bordes del menú, Récords, Misiones y el fin de
partida. La partida nunca tuvo el problema porque ahí ya era un
`tileSprite`.

Ahora son dos bandas `tileSprite` a distinta altura y escala, con el
arranque del patrón al azar para que no se repitan iguales entre
pantallas.

---

## El clima como obstáculo (30/12/2026)

El globo dejó de chocar. Un globo de playa no amenaza a nadie y lo que
amenaza a una partida de helado es el tiempo, así que los obstáculos del
aire pasaron a ser referencias al verano uruguayo.

Qué cambió en `src/objects/Obstacle.js`:

- **Se fue `globo`.** El dibujo del diseñador no se tiró: `spawnGlobo()`
  en `Game.js` lo hace pasar flotando de adorno cada 7–13 s, a
  profundidad 6, sin cuerpo físico. Va en `this.arboles`, que es la
  lista de "lo que se mueve con el mundo y se destruye al salir".
- **`nube` pasó a llamarse `tormenta`.** Siempre fue una nube de
  tormenta; el nombre hacía pensar en las nubes blancas del fondo, que
  son decoración. Ahora el dibujo tiene la lluvia colgando y la panza
  oscura, y es el primer obstáculo del aire que aparece (reemplaza al
  globo en el tramo de 0 a 12 s).
- **Entró `rayo`.** Cuelga desde arriba como los banderines, más angosto
  (78 px) y más largo (260–460 al azar). Se desbloquea a los 55 s.
- **Entró `granizo`.** Cae girando como el coco, pero claro, celeste y
  anguloso para que no se confundan. Se desbloquea a los 24 s.

Los tres se dibujan por código en `Boot.js` hasta que lleguen del
diseñador; están anotados en `DISEÑO.md` §5 con sus medidas.

Dos cosas que costaron un par de pasadas y quedaron escritas en el
código por si alguien las toca:

- el rayo empezó siendo un polígono de zigzag fino y a 78×400 se leía
  como dos rayas paralelas, no como un rayo; son tres tramos rectos
  anchos;
- el granizo empezó siendo círculos celestes translúcidos y parecía
  burbujas de jabón; son hexágonos con contorno grueso, que es el
  recurso que usa todo el arte del juego.

La partida de 240 s corre entera con los diez tipos desbloqueados y sin
errores; `npm run balance` da lo mismo que antes, porque la cadencia de
spawn no se tocó.

---

## Arte del diseñador (30/12/2026)

Entraron **32 piezas dibujadas** que hasta ahora se generaban por código
en `Boot.js`: el repartidor en sus cuatro poses, la heladería, las ocho
transformaciones, los diez obstáculos, los diez coleccionables y tres de
las diez capas de fondo. Lo que todavía no llegó —las tres costas, los
tres suelos y los 19 hitos departamentales— lo sigue dibujando Boot, y
las dos cosas conviven sin problema porque cada pieza es su propia
textura.

Cómo entran, para la próxima tanda:

1. Los PNG crudos van a `materiales/verano/` (esa carpeta no se commitea:
   son 29 MB).
2. Se agrega la fila a `PIEZAS` en `scripts/build_assets.py` — archivo de
   origen, nombre del WebP y la caja en píxeles— y se corre
   `npm run assets`. Salen 615 KB de WebP para las 32 piezas; el total de
   `public/assets/` quedó en 924 KB, dentro del presupuesto de 3 MB.
3. Se agrega la clave a `IMAGENES` en `src/config/brand.js`. Preload borra
   el dibujo de Boot que tuviera esa clave y carga la imagen en su lugar,
   antes de que exista un solo objeto que la use. Ninguna escena se
   entera.

La caja de cada pieza es el tamaño con el que Boot la dibujaba, así que
reemplazarla no mueve nada. Donde el dibujo nuevo tenía otra proporción
—la patineta y el cohete son apaisados, el personaje volando es más ancho
que alto, la pose de choque es horizontal porque se está cayendo— se movió
la caja a la proporción del dibujo y se ajustó el tamaño en pantalla, que
es un número en `vehiculos.js` o en `Player.js`. El personaje pasó de
83×120 a 97×103: misma superficie, hitbox de 60×64 en vez de 51×74.

Tres cosas cambiaron de verdad, no sólo de dibujo:

- **La bolsa mágica** pasó de `modo: 'mochila'` a `modo: 'sprite'`. El
  dibujo es el repartidor metido adentro de la bolsa, no una bolsa suelta.
- **Las skins** pasaron de ser cinco mochilas a ser cinco personajes,
  porque el repartidor dibujado ya trae la mochila puesta y una segunda
  mochila encima no se leía. Hoy existe sólo el de la clásica: las otras
  cuatro caen en `pnVuelo` y se ven iguales hasta que lleguen los
  recoloreos (ver `DISEÑO.md`). La mochila suelta sigue en el código,
  escondida, porque de su posición cuelga el chorro de bochas.
- **El tinte de calor** ahora se aplica al personaje entero en vez de a la
  mochila, que era la única pieza propia que había.

La imagen de preview del link (`og.jpg`, lo que se ve al pegar el link en
WhatsApp o Instagram) tambien se rehizo: era Papa Noel con una guirnalda de
Navidad. Ahora se arma con las piezas ya procesadas de `public/assets/`, no
con los materiales crudos, asi que es exactamente el dibujo que el jugador
ve al entrar.

### Lo que no hay que volver a probar a mano

El sondeo táctil de `QA.md` dio limpio en las diez pantallas a 1150, 1559
y 1700. De paso apareció una superposición vieja que el sondeo no ve
porque es sólo visual: las letras G-R-I-D-O del HUD pisaban la etiqueta
CALOR. Las letras se fueron al centro.

## Partida de cuatro minutos (10/12/2026)

Grido pidió partidas de **cuatro minutos que terminen llegando a un
lugar**. Antes la partida era la vuelta entera a las 98 sucursales en
quince minutos, con un reloj en pantalla.

- `RECORRIDO.sucursales` (28) es el largo de una partida. A ~8,7 s por
  local da los cuatro minutos. `PARTIDA.duracionMaxima` (330 s) ya no es
  el largo de la partida sino un tope duro que no se muestra: lo normal
  es terminar al llegar al final del recorrido.
- **No hay reloj.** Lo que el jugador necesita saber es cuánto le falta
  para llegar, y eso se lo dice el contador de sucursales del HUD.
- **Las 98 se completan entre partidas.** Cada recorrido elige primero
  departamentos que el jugador todavía no abasteció
  (`armarRecorrido(…, getDepartamentos())`), así que volver a jugar lo
  lleva a lugares nuevos y el mapa de la colección se va llenando.
- El cupón pasó de 25 sucursales a **18**, que con 28 por recorrido es
  llegar habiendo entregado la mayoría. Está medido: ver abajo.
- Las tres rampas de dificultad pasaron de 300 s a 200, para que el
  último tramo se juegue al tope y la llegada se gane.

## Chocar termina la partida (10/12/2026)

Pedido de Grido. Antes un golpe aturdía 2,5 s y dejaba seguir, porque
con partidas de quince minutos perder todo por un error del minuto trece
era cruel; con cuatro minutos esa razón desapareció.

- Sin vehículo, el golpe termina la partida (`motivo: 'choque'`).
- **Con vehículo puesto, el golpe rompe el vehículo y la partida sigue.**
  Es el único escudo que hay y es lo que le da sentido a ir a buscarlos.
- Se fue el aturdimiento entero: `CHOQUE.aturdido`, `Game.aturdido`,
  `actualizarAturdimiento` y `Hud.setAturdido`.

### Lo que esto le hace al cupón

Medido instrumentando el juego: **126 obstáculos por recorrido, uno cada
1,94 s**, y 23 conservadoras doradas (los escudos). Con muerte al primer
golpe eso cambia la partida de forma radical, y `npm run balance` ahora
lo simula —esquiva, escudo y calor— sobre 2000 partidas por perfil.

| perfil | duración mediana | entregas | llega | **cupón** |
|---|---|---|---|---|
| novato | 20 s | 1 | 0% | **0%** |
| flojo | 53 s | 3 | 0% | **1%** |
| promedio | 139 s | 13 | 23% | **35%** |
| bueno | 245 s | 24 | 57% | **69%** |
| experto | 245 s | 28 | 91% | **94%** |

**Bajar `CUPON.sucursales` no lo arregla.** Aun pidiendo 4 entregas, el
perfil flojo se gana el cupón el 47% de las veces y el novato el 8%: el
problema no es el umbral sino que las partidas débiles duran veinte
segundos. Si el cupón tiene que seguir siendo alcanzable, la regla tiene
que pasar a **acumular entregas entre partidas** en vez de pedirlas en
una sola. Está sin decidir.

Las columnas `esquiva` y `agarra` de los perfiles son supuestos, no
mediciones: son las dos perillas a calibrar con jugadores de verdad.

`npm run balance` ahora simula el recorrido completo y contesta lo único
que importa: si el jugador promedio llega y se gana el cupón.

| perfil | duración | final | entregas | cupón |
|---|---|---|---|---|
| novato | 163 s | derretido | 8 | no |
| flojo | 227 s | derretido | 18 | sí |
| promedio | 245 s | llegada | 23 | sí |
| bueno | 245 s | llegada | 25 | sí |
| experto | 245 s | llegada | 28 | sí |

Si se cambia `RECORRIDO.sucursales` o `CUPON.sucursales`, hay que tocar
también `CONFIG.sucursalesCupon` y `CONFIG.duracionMaxima` de
`apps-script/Codigo.gs`, que es quien valida de verdad.

El arte que falta pedirle a un diseñador está en [DISEÑO.md](DISEÑO.md).

## Rediseño del 10/12/2026

Grido pidió un cambio de fondo, no un ajuste. Lo que cambió:

- **Ya no es Papá Noel**: es un repartidor de Grido, de azul y con gorra de
  visera azul con el logo. Se dibuja por código en `texRepartidor()`
  (`src/scenes/Boot.js`), con las mismas claves que usaban los renders viejos
  (`pnVuelo`, `pnChoque`, `pnFestejo`, `pnHot`), así que el jugador, el menú y
  el fin de partida no se enteraron del cambio. Los cuatro `.webp` salieron de
  `IMAGENES`: si siguieran ahí, Preload correría después de Boot y los
  pisaría. Siguen en `public/assets/` por si se vuelve atrás. Es vectorial, no
  un render: si diseño hace uno, entra cambiando esas cuatro texturas.
- **Verano, de día.** Se fue la noche: cielo celeste, sol, nubes blancas. Las
  texturas viejas (`tex-lejania`, `tex-costa`, `tex-suelo`) quedaron sin uso;
  las nuevas son `tex-<capa>-<ambiente>`.
- **El helado cae solo.** No hay más botón de tirar ni mitad derecha de la
  pantalla: el repartidor suelta el helado al pasar por el local y el jugador
  sólo esquiva. Lo que sí decide es la altura — volar bajo entrega perfecto,
  y abajo es donde están los obstáculos de piso.
- **Chocar no mata**: aturde 2,5 s, y en esos segundos no se reparte, así que
  los locales que pasan se pierden. Por eso la barra de calor dejó de matar y
  ahora sólo frena.
- **Una partida es la vuelta al país**: 15 minutos y las 98 sucursales reales,
  en tres ambientaciones seguidas — ciudad (Montevideo), campo (interior) y
  playa (los locales de la costa). El ambiente de cada local está en
  `src/data/sucursales.json` y Grido lo puede cambiar sin tocar código.
- **Se fue el ranking** y con él `src/scenes/Ranking.js`, la pantalla del
  apodo (`src/scenes/Alias.js`) —existía sólo para el ranking— y `getRanking`
  en `src/services/api.js`. El formulario del cupón es ahora el único lugar
  donde el jugador dice de qué departamento es, y lo guarda para la próxima.
- **El cupón se gana con 25 sucursales abastecidas** (`CUPON.sucursales`), no
  con 3.000 puntos. El backend valida lo mismo: `CONFIG.sucursalesCupon` en
  `apps-script/Codigo.gs`, y el vale firmado lleva las entregas además del
  puntaje. `CONFIG.duracionMaxima` pasó de 95 a 920 segundos, que si no el
  anticheat rechazaba toda partida larga.
- Misiones, récords, medallas, mochilas y práctica quedan.

### Lo que era de Navidad y ya no está

Grido pidió sacarlo todo. Nada se borró: cada cosa se reemplazó por el
equivalente de verano, porque eran mecánicas que funcionaban y lo que
sobraba era el disfraz.

| Era | Es | Hace lo mismo |
|---|---|---|
| Trineo supersónico | **Camión Grido** | entrega solo, el más rápido |
| Rudolph | **Tabla de surf** | control invertido (ahora manda la ola) |
| Duende saltarín | **Patineta** | corre por el piso y salta |
| Megacascanueces | **Carrito heladero** | onda que limpia al aterrizar |
| Bola de nieve | **Pelota de playa** | rueda y crece con los cucuruchos |
| Guirnalda de luces | **Banderines** | cuelgan del techo, obligan a bajar |
| Regalo que cae | **Coco** | cae girando |
| Caja de regalo | **Conservadora dorada** | da una transformación |
| Bastón de caramelo | **Palito de agua** | coleccionable del medio |
| Arbolito (`arbol.webp`) | **Palmera** | adorno del suelo |
| "Estas Fiestas" (`.webp`) | **"Verano Grido"**, en texto | título de campaña |

El título ahora es texto con la tipografía de marca (`T.titulo`), así que
cambiarlo es cambiar una línea. **El nombre definitivo lo decide Grido**:
"Verano Grido" describe el juego, no es una bajada aprobada.

Los `.webp` de Navidad siguen en `public/assets/` pero ya no se cargan.

Dos renombres de misión (`rudolph` → `tabla`, `bastones` → `palitos`) rompen
la regla de no tocar ids guardados en localStorage. Costaba el progreso de un
día y sólo donde se probó, porque el juego no está publicado; no es un
permiso para renombrar otro una vez que salga.

**Lo único que quedó**: los fuegos artificiales (`src/objects/Firework.js`).
No son de Navidad —en Uruguay son de verano y de playa— pero de día casi no
se ven; si molestan, es cambiar el dibujo, no la mecánica.

## Estado: ajustes pedidos por Grido (diciembre)

**Listo**

- Vuelo tipo jetpack con inercia (mantener apretado / barra espaciadora)
- Scroll horizontal con dificultad progresiva
- Entrega de conos con trayectoria parabólica y zonas perfecta / buena / errada
- Barra de calor (derretido) como reloj de la partida
- Combos, puntaje, stock de conos y recargas
- Cucuruchos dorados como moneda del juego
- Once obstáculos: chimenea, antena, globo, gaviota, nube, cometa, dron, pelota de playa, guirnalda, regalo que cae y avioneta
- Fuegos artificiales con aviso previo, cohete y explosión
- Ocho transformaciones, cada una con su propio control, que salen de cajas de regalo doradas
- Recorrido por departamentos con cartel de barrio en cada local
- Mapa de Uruguay con la colección de departamentos y logro por completar los 19
- Cinco mochilas desbloqueables (cuatro con cucuruchos, una por logro)
- Tres misiones diarias, iguales para todos, que se renuevan a medianoche
- Música y efectos sintetizados con WebAudio (cero kB de descarga)
- Tutorial de cuatro pasos, salteable, que se muestra una sola vez
- Opciones de accesibilidad: sonido, efectos reducidos y vibración
- Pantallas de carga, menú, tutorial, juego, pausa, fin de partida, mochilas, misiones, récords y medallas, práctica, opciones, cupón, ranking y legales
- Progreso en localStorage con fallback en memoria
- Arte de marca real (no placeholders): personaje oficial, logo, guirnalda, árbol y tipografía Gotham Rounded
- Backend completo en Apps Script: partidas, leads, cupones, canjes y ranking en una Google Sheet
- Cupón con código único emitido **por el servidor** (nunca por el navegador), con QR, copiar y guardar como imagen
- Formulario de lead con los dos consentimientos separados y sin tildar
- Un cupón por persona: el mismo celular en dos formatos distintos devuelve el mismo código
- Antitrampa: token de partida firmado (HMAC), de un solo uso, y chequeo de puntaje plausible contra el tiempo real
- Ranking semanal con top 10, tu puesto aunque estés afuera, y reinicio los lunes a las 00:00 de Uruguay
- Filtro de alias con lista de palabras y des-sustitución de leet (`P3L0TUDO` no pasa)
- Página de validación en sucursal (`/validar.html`) protegida por PIN, con canje de un solo uso
- Bases y condiciones y política de privacidad, con los huecos marcados para legales de Grido
- El juego anda igual sin backend configurado: el cupón y el ranking avisan que todavía no están activos
- Imagen de resultado 9:16 para Stories, armada en el navegador con el puntaje, los departamentos y un QR al juego
- Compartir con Web Share API y la cadena de respaldo compartir → descargar → abrir, para los webviews de Instagram y Facebook
- Meta Pixel y GA4 con los siete eventos del brief, con los IDs vacíos en el repo
- Cartel de consentimiento: no se carga **ni un script** de medición hasta que la persona conteste, y rechazar es tan fácil como aceptar
- Interruptor de medición en Opciones, para cambiar de opinión después
- Open Graph completo con imagen de preview 1200×630, para que el link no se vea pelado en WhatsApp
- Mochila-freezer definitiva en cinco skins, dibujada con el lenguaje de diseño del freezer real de Grido (colores muestreados de los materiales)
- El buzón Grido real como sucursal: la ranura queda centrada en X, que es justo la zona de entrega perfecta
- Reacción al calor: la mochila se va tiñendo, le salen gotas y el chorro de frío se corta cuando está por reventar
- La mochila se hincha un 6% mientras apretás, para que el toque tenga respuesta
- El local rebota al recibir el cono y la ranura larga un destello dorado en la entrega perfecta
- Salpicón de helado cuando el cono erra el tiro
- La caja de regalo vuela hasta el indicador del HUD
- Pose de fin de partida según cómo perdiste: choque, derretido o amanecer
- La mochila equipada flota al lado de Papá Noel en el menú
- Partida calibrada a 60-90 s con un simulador del reloj de calor (`npm run balance`)
- Medidor de FPS para probar en celulares reales, apagado salvo que se pida con `?qa=1`
- El loop de 60 fps dejó de generar basura para el recolector (barra de calor, tinte y efectos con tiempo)
- En iOS la imagen se muestra a pantalla completa para guardarla a mano, que es el único camino que funciona ahí
- El alto lógico se recalcula si el webview miente al arrancar, así no quedan franjas negras toda la sesión
- Checklist de QA en dispositivos reales en [`QA.md`](QA.md)

**Ajustes del documento de Grido** (prioridad Alta del punto 13)

- Papá Noel 30% más chico y corrido al primer cuarto de pantalla: más aire y más campo visual hacia adelante
- Jetpack de dos cucuruchos de dos bochas cada uno, que escupe bochas de helado hacia abajo y atrás. Sin fuego
- La conservadora Grido cerrada reemplaza al cucurucho como lo que se tira
- Sucursales 50% más grandes, con las zonas de entrega escaladas en la misma proporción
- Globos y gaviotas sorteados con peso, ~18% menos frecuentes, sin cambiar la cantidad total de obstáculos

**Ajustes del documento de Grido** (prioridad Media del punto 13: poderes)

Los cuatro power-ups se fueron y en su lugar están las ocho transformaciones
del punto 5. Lo que define a cada una no es el dibujo sino **qué hace el dedo**:

| Vehículo | Control | Qué cambia |
|---|---|---|
| Trineo supersónico | vuela solo, el dedo no hace nada | atraviesa todo y entrega solo al pasar |
| Rudolph | mantener baja, soltar sube | el control al revés |
| Duende saltarín | tocar = saltar, con salto doble | corre por el piso, no vuela |
| Megacascanueces | tocar = saltar | al aterrizar tira una onda que limpia |
| Bola de nieve | brincos cortos | rueda, atraviesa todo y crece con lo que junta |
| Cohete Grido | cada toque es un impulso | mantener no sirve |
| Bolsa mágica | el control normal | imán de cucuruchos y entregas al doble |
| Escudo de hielo | el control normal | aguanta un impacto |

Y las reglas del punto 9: salen de **cajas de regalo doradas** al azar, duran
de 10 a 15 segundos, limpian los obstáculos cercanos al aparecer, y **un
impacto rompe el vehículo sin terminar la partida** — después quedan 0,9 s de
invulnerabilidad con el personaje parpadeando.

**Ajustes del documento de Grido** (resto de la prioridad Media)

*Cuota por departamento (punto 8).* Cada departamento pide **3 sucursales**
(o todas las que tenga, si tiene menos: Flores tiene una sola). El HUD muestra
`01/19` arriba, el nombre del departamento y el contador `2/3`. El departamento
cambia recién cuando la última sucursal de la cuota **sale de pantalla**, no
cuando aparece: así el contador nunca se da vuelta con una entrega en el aire.
Abastecerlo entero da 250 puntos y una celebración, y el mapa del final pinta
los **abastecidos**, no los sobrevolados.

*Seis obstáculos nuevos (punto 4).* Cometa que oscila lento y ancho, dron que
cambia de altura a saltos, pelota de playa que pica contra el piso, guirnalda
que cuelga desde arriba y obliga a bajar, regalo que cae girando y avioneta que
entra al doble de velocidad **con aviso lateral previo**. Se suman de a poco:
los primeros 12 segundos son chimenea y globo, y recién pasados los 55 están
los once.

*Ritmo y ventanas de reacción (punto 4).* El espacio entre obstáculos ahora se
mide en **píxeles** y no en segundos, así la ventana de reacción crece con la
velocidad en vez de achicarse por los dos lados. Y lleva ritmo: cinco a siete
obstáculos apretados y un respiro corto. El promedio de obstáculos por partida
no cambió.

*Parallax de cinco capas (punto 7).* Cielo y nubes (0,05), cerros y mar (0,12),
los hitos del departamento (0,30), la rambla con palmeras y luces (0,55) y los
objetos de juego (1). Navidad uruguaya de verano, sin nieve.

*Los 19 paisajes departamentales (punto 6).* Una silueta reconocible por
departamento, dibujada por código: el Palacio Salvo y la Torre Antel, Los Dedos
de Maldonado, el faro de Cabo Polonio, la chimenea del Anglo, el Castillo Mauá,
la Plaza de Toros de Colonia, las Grutas del Palacio, el Toro de Paso de los
Toros… Pasan en la tercera capa mientras volás por ese departamento.

*Coleccionables y desglose de puntaje (punto 10).* Además del cucurucho
dorado: helados de cuatro sabores, bastones de caramelo, estrellas y las letras
**G-R-I-D-O**, que salen de a una, siempre la que falta, y juntar las cinco da
600 puntos. Salen en formaciones de líneas, arcos, ondas, escaleras y racimos.
El fin de partida muestra el puntaje separado por entregas, coleccionables y
distancia.

| Coleccionable | Puntos |
|---|---|
| Cucurucho dorado / helado de sabor | 10 |
| Bastón de caramelo | 30 |
| Estrella | 50 |
| Letra de GRIDO | 60 |
| G-R-I-D-O completo | 600 |
| Cada 100 px recorridos | 2 |

*Práctica (punto 8).* Al perder, el fin de partida ofrece **Seguir desde
&lt;departamento&gt;** — el que estabas jugando cuando perdiste — al lado del
JUGAR DE NUEVO de siempre. Y en el menú hay **Practicar**, con la grilla de
todos los departamentos a los que llegaste alguna vez.

Una partida de práctica **no cuenta para nada**: ni récord, ni ranking, ni
cupón, ni misiones, ni cucuruchos, ni el mapa. Decisión tomada con Grido, y
por dos motivos: una partida que arranca en el departamento 15 no es
comparable con una carrera entera, y el cupón —que es la pata comercial de
todo esto— se podría farmear eligiendo el departamento más cómodo. Está
dicho en la bajada de la pantalla, en un cartel fijo durante la partida y
otra vez al terminar; que alguien haga un récord practicando y se entere al
final sería peor que no tener la función.

Se desbloquea **llegando** a un departamento, no abasteciéndolo: si hubiera
que completarlo para poder practicarlo, la práctica no serviría para lo
único que sirve, que es aprender el tramo que te está costando. Por eso son
dos listas distintas en localStorage — `deptos-desbloqueados` (los que
pisaste, habilitan la práctica) y `departamentos` (los que abasteciste
enteros, los que pinta el mapa).

### Misiones, récords y medallas (prioridad Baja)

Lo último del punto 13: *"misiones adicionales, récords y recompensas
secundarias"*.

*Misiones.* El catálogo pasó de 8 a **16**, y siguen saliendo 3 por día,
iguales para todo el mundo. Entre las nuevas están las tres que nombra el
punto 10 del documento: cinco entregas sin daño, juntar helados, y
abastecer un departamento con Rudolph. Con dieciséis y tres por día, dos
días seguidos no repiten la misma terna: probados 120 días corridos,
todas salen entre 15 y 27 veces y no hay dos días iguales pegados.

De paso, el barajado pasó de `sort(() => rnd() - 0.5)` a Fisher-Yates. Un
comparador al azar no baraja parejo —tiende a dejar los primeros
adelante— y con ocho misiones casi no se notaba, pero con dieciséis las
últimas del catálogo casi no salían.

*Récords.* Ocho marcas personales además del puntaje: entregas, entregas
perfectas, mejor combo, entregas seguidas sin chocar, departamentos
abastecidos, partida más larga, distancia y coleccionables. El mejor
puntaje **no** se guarda con ellos: vive en su propia clave desde la
primera versión, lo usan el ranking y el texto de compartir, y tenerlo en
dos lados sería pedir que algún día no coincidan.

*Medallas.* Once logros permanentes, de "entregá tu primera conservadora"
a "abastecé los 19 departamentos", y cada uno paga 120 cucuruchos una
sola vez. Son la recompensa secundaria que pide el documento, y pagan en
la misma moneda que las misiones porque esa moneda ya desbloquea las
mochilas: una sola economía y tres motivos distintos para volver —hoy las
misiones, esta semana los récords, alguna vez las medallas—.

Todo junto en **Récords y medallas**, que se entra desde Misiones. Las
once medallas son fichas redondas y el nombre y la pista de la que tocás
se leen en un renglón fijo abajo: once medallas con su texto al lado no
entran en ninguna pantalla de celular, y así la grilla no crece cuando se
agregue la número doce.

### El cierre de los 19 (punto 12)

Al completar los diecinueve departamentos, el fin de partida se tapa con
el cierre que pide el documento: el mapa de Uruguay con los 19 puntos
encendiéndose en los colores de Grido —corriendo como una guirnalda, no
parpadeando todos juntos, que se vería como un error—, Papá Noel
sobrevolando el país en su trineo, y el mensaje *"¡Lo lograste! Llevaste
la magia de la Navidad y el sabor de Grido a todo Uruguay. ¡Misión
cumplida!"*. El botón para cerrarlo aparece recién a los 2,6 segundos: si
estuviera desde el principio, la mitad de la gente lo cierra antes de
leer. Debajo sigue estando la mochila celeste, que es lo que queda
después del momento.

### Pasada general antes de la entrega

Una revisión de punta a punta sobre el juego entero, no sobre lo último
que se tocó. Lo que apareció:

*Pausa en el celular.* No había. Se pausaba sola al perder el foco y con
ESC o P en la computadora, pero en el teléfono —que es donde se va a
jugar— no había forma de parar a mano, y el punto 11 del documento la
pide en la interfaz. Ahora hay un botón arriba a la derecha, debajo del
stock de conservadoras. Se come el toque para que el mismo dedo no tire
una conservadora al vacío justo antes de pausar.

*Tres pares de botones que se pisaban* en el alto mínimo que soporta el
juego (1150 px lógicos): "Siguiente" con "Saltear" en el tutorial,
"Copiar código" con "Guardar imagen" en el cupón, y la última fila de
departamentos con "Volver" en la pantalla de práctica. El patrón es
siempre el mismo: `Boton` agrega 32 px de zona sensible alrededor del
dibujo, así que dos botones que se ven separados pueden compartir
píxeles táctiles. En la práctica, además, la grilla ahora se achica sola
cuando hay muchas filas: con los 19 departamentos desbloqueados tapaba
el botón de salir.

*El QR del cupón tapaba el "Mostralo en cualquier heladería Grido"* a
1150 px de alto. El QR se dimensionaba como el 46% del ancho sin mirar
el alto; ahora sale del hueco que queda entre la tarjeta del código y el
texto, con un piso de 170 px para que siga siendo escaneable.

*Récords, que no se encontraban.* La única puerta era un enlace adentro
de Misiones. Ahora la línea del fin de partida que avisa del récord o la
medalla también lleva ahí, que es el momento en que al jugador le
importa. Se abre como capa encima del fin de partida y no lo reemplaza:
montarlo de nuevo al volver contaría la partida dos veces, y además el
jugador se quedaría sin el botón del cupón por haber tocado un texto con
curiosidad.

Lo que se midió y está bien: 723 kB transferidos en la primera carga
(presupuesto: 3 MB), sin fugas en una partida de 90 segundos —objetos,
tweens y cuerpos físicos se mantienen estables, la memoria oscila con el
recolector—, ninguna pantalla con texto fuera de la pantalla ni botones
superpuestos a 1150 y 1559 px de alto, y cero errores de consola
recorriendo las quince pantallas con un perfil nuevo y con uno completo.

**Pendiente**

Del documento de Grido no queda nada: las tres prioridades del punto 13
están hechas.

Y lo que no se puede hacer desde una compu: pasar la checklist de
[`QA.md`](QA.md) en celulares de verdad, sobre todo dentro del webview de
Instagram.

Y lo que depende de Grido:

| Qué | Dónde se toca |
|---|---|
| Cuenta de Google para publicar el Web App | [`apps-script/README.md`](apps-script/README.md) |
| Fecha de vencimiento del cupón | `CUPON.vence` y `CONFIG.venceEl` |
| Alcance del descuento | `CUPON.descuento` y las bases |
| Revisión legal | [`src/config/legales.js`](src/config/legales.js) |
| IDs de Meta Pixel y GA4 | `ANALYTICS` en [`src/config/config.js`](src/config/config.js) |
| Dominio final | `SITIO.url` y las etiquetas Open Graph de `index.html` |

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
| `src/services/misiones.js` | Catálogo de misiones diarias y cuántos cucuruchos paga cada una |
| `src/services/skins.js` | Mochilas desbloqueables y su precio en cucuruchos |
| `src/data/departamentos.js` | Posiciones de los 19 departamentos en el mapa esquemático |
| `src/config/legales.js` | Bases y condiciones y política de privacidad (con `[COMPLETAR]` para legales) |
| `apps-script/Codigo.gs` | `CONFIG`: umbral del cupón, vencimiento, tope de duración, tamaño del top |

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

El juego sólo usa `nombre` (lo que se lee en el cartel del local) y `departamento`. `direccion`, `lat` y `lng` quedan reservados por si más adelante se suma un buscador de locales.

### Ajustar transformaciones y misiones

Los ocho vehículos están en `src/config/vehiculos.js`: ahí se tocan la
duración, el control de cada uno, la fuerza del salto de los que corren por
el piso y cada cuánto sale una caja de regalo. Lo que define a un vehículo
es `control` (qué hace el dedo apoyado en la pantalla), no el dibujo.

Los fuegos artificiales están en `FUEGOS`, dentro de `src/config/config.js`
(ahí se toca cuánto dura el aviso antes de que entre el cohete, que es el
número más sensible: menos de un segundo se siente injusto).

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

**El QR se genera en el navegador**, con `qrcode-generator` (MIT, 4 kB), y no con un servicio de imágenes tipo `api.qrserver.com`. Dos razones: en la sucursal el celular del cliente puede no tener señal, y el código del cupón de una persona no tiene por qué pasar por el servidor de un tercero.

**Las texturas de obstáculos y del local se dibujan por código.** Cero peso de descarga y se iteran sin pasar por diseño. Cuando llegue el arte final se reemplazan por imagen sin tocar la lógica.

**Peso actual:** ~364 KB de JS comprimido (Phaser y el generador de QR incluidos) + 245 KB de assets + 21 KB de fuentes ≈ **630 KB** en la primera carga. El presupuesto era 3 MB. (`og.jpg` pesa 96 KB más, pero no lo baja nadie que entre a jugar: lo piden WhatsApp y las redes cuando alguien pega el link.)

### Compatibilidad con los webviews de Instagram y Facebook

El juego se va a abrir sobre todo desde un link de IG/FB, que no es Chrome ni Safari. Cosas que ya están contempladas:

- `localStorage` tira excepción en el incógnito de iOS → todo pasa por `src/services/storage.js`, con fallback en memoria.
- El audio está bloqueado hasta el primer gesto del usuario.
- `navigator.share({files})` no existe ahí → `compartir()` baja sola a descargar la imagen y, si eso tampoco va, a abrirla en una pestaña.
- Nada de `OffscreenCanvas` ni `screen.orientation.lock`.
- `overscroll-behavior: none` y `touch-action: none`, porque el "pull to refresh" cancela los gestos del juego.
- Pausa automática al perder el foco, escuchando `visibilitychange` además de `blur` (en estos webviews `blur` no siempre llega).

---

## Backend

Es un **Google Apps Script publicado como Web App** que escribe en una Google Sheet. Todo el código está en [`apps-script/Codigo.gs`](apps-script/Codigo.gs) y el paso a paso para publicarlo, en [`apps-script/README.md`](apps-script/README.md).

La planilla tiene cinco pestañas: `Partidas`, `Leads`, `Cupones`, `Canjes` y `Ranking`.

**Para activarlo hay un solo lugar que tocar.** Una vez publicada la Web App, pegá su URL en:

| Archivo | Línea |
|---|---|
| `src/config/config.js` | `API.url` |
| `public/validar.html` | `const API_URL` |

Hasta que esa URL esté, el juego funciona completo: lo único que cambia es que la pantalla del cupón y el ranking avisan que todavía no están activos, en lugar de tirar error.

### Por qué el código del cupón se emite en el servidor

Es la única pieza del proyecto que se convierte en plata. Si el navegador pudiera armar el código, cualquiera lo genera sin jugar y Grido regala descuentos. Así que el frontend manda el resultado de la partida y recibe un código ya emitido; no hay forma de fabricarlo del lado del cliente.

### Antitrampa: qué hace y qué no

Lo que sí:

- **Token de partida firmado** con HMAC-SHA256 al arrancar, de un solo uso (nonce en `CacheService`). Sin token no se puede cerrar una partida.
- **Chequeo de plausibilidad**: se compara el puntaje declarado contra la duración declarada *y* contra el tiempo real transcurrido entre el token y el cierre. Puntajes imposibles se rechazan.
- **Un cupón por contacto**: el email se normaliza en minúsculas y el celular uruguayo a `598#########`, así que `099 123 456` y `+598 99 123 456` son la misma persona.
- **Canje de un solo uso**, con lock para que dos sucursales no canjeen el mismo código a la vez.

Lo que no, y conviene saberlo antes de que aparezca en una reunión:

- **No hay rate limit por IP.** Apps Script no le da al script la IP de quien llama. El límite real es un cupón por contacto normalizado.
- Alguien decidido puede pedir un token, esperar 70 segundos y reportar un puntaje falso pero plausible. Validar la partida de verdad (replay del input, simulación en el servidor) cuesta muchísimo más de lo que vale un 10% de descuento.

### Validar el cupón en la sucursal

[`public/validar.html`](public/validar.html) es una página suelta, sin build, de menos de 10 kB. Se abre escaneando el QR del cupón (que ya trae el código en la URL) o escribiendo el código a mano. Pide un PIN la primera vez y lo recuerda, igual que el nombre de la sucursal.

El PIN lo genera el script al instalarse y queda en las propiedades del proyecto; no está en el repo ni viaja al navegador más que para compararse.

### Ranking semanal

La semana arranca el lunes a las 00:00 de **Montevideo**, no UTC: con UTC, de domingo 21:00 a medianoche los puntajes caerían en la semana siguiente. La función que calcula el lunes está testeada incluyendo el borde de año (la semana del 2026-12-28 al 2027-01-03 se guarda como `2026-12-28`).

`cerrarSemana()` congela el top en la pestaña `Ranking` para que quede el historial.

### Probar el backend sin publicarlo

El `.gs` se puede correr en Node con los servicios de Google emulados, que es la forma de iterar sin esperar un deploy de 40 segundos por cambio. Se validaron así, antes de publicar: el cálculo de la semana (incluido el borde de año), la normalización de contactos, el filtro de alias, los rechazos por implausibilidad, el round-trip y el tamper del token, el nonce de un solo uso, y el flujo completo partida → cupón → lead → ranking → validar → canjear.

---

## Compartir y medición

### La imagen para Stories

Al terminar una partida, **Compartir** arma una imagen 1080×1920 con el
puntaje, los departamentos y un QR al juego, y la pasa por esta cadena:

1. `navigator.share({files})`, si el navegador lo soporta → se abre el menú
   de compartir del sistema y la persona la manda a su historia.
2. Si no, `<a download>` → la imagen queda en la galería.
3. Si tampoco (algunos webviews de iOS bloquean el click programático),
   se abre en una pestaña para guardarla con una pulsación larga.

El camino 2 es el que más gente va a ver: en los webviews de Instagram y
Facebook `navigator.share` con archivos no existe. Por eso el aviso dice
qué pasó en cada caso en vez de dar por hecho que se compartió.

La imagen se dibuja con el título, el personaje y la guirnalda que el juego
ya tiene en memoria, así que armarla no descarga nada.

### Preview del link

`public/assets/og.jpg` (1200×630) es lo que se ve cuando alguien pega el
link en WhatsApp o lo postea. Se genera con `npm run assets`.

Las etiquetas Open Graph están en `index.html` con **URLs absolutas**,
porque las redes no resuelven rutas relativas. Es HTML estático y no puede
leer `src/config`: si cambia el dominio hay que tocar `og:url`, `og:image`,
`canonical` y `SITIO.url` en `src/config/config.js`.

### Medición

Los IDs viven en `ANALYTICS`, en `src/config/config.js`, y **vienen vacíos**.
Con los IDs vacíos no se carga nada, no aparece el cartel de consentimiento
y el interruptor de Opciones no se muestra: un cartel de cookies cuando no
hay cookies es ruido y encima entrena a la gente a aceptar sin leer.

Eventos que manda el juego:

| Evento | Cuándo | Qué lleva |
|---|---|---|
| `game_start` | al empezar cada partida | el número de partida de esa persona |
| `game_over` | al terminar | puntaje, duración, entregas, perfectas, departamentos, motivo |
| `coupon_unlocked` | al pasar el umbral | puntaje |
| `coupon_shown` | al ver el cupón | nada |
| `Lead` | al emitirse el cupón | departamento, si aceptó comercial, si es nuevo |
| `share` | al compartir | cómo terminó (compartido / descargado / abierto) |
| `mission_completed` | por cada misión cumplida | cuál |

`Lead` va en mayúscula a propósito: es el evento **estándar** de Meta y
tiene que llamarse así para poder optimizar una campaña por él. Los otros
seis son custom. En GA4 todos van como `event`.

Lo que **no** se manda: ni el nombre, ni el contacto, ni el código del
cupón. El código es lo único del proyecto que se convierte en plata y no
tiene por qué viajar a Meta ni a Google.

### El orden del consentimiento

Primero se pregunta, después se carga. Es la parte que no se puede
negociar: cargar el píxel y después mostrar un cartel es exactamente lo
que la Ley 18.331 y el criterio de la URCDP no quieren.

- El cartel aparece en el menú, que es la primera pantalla donde se puede
  leer y decidir.
- Los dos botones son del mismo tamaño y el mismo peso visual. Hacer
  "Rechazar" más chico o más gris es un patrón oscuro.
- "Privacidad" abre la política directamente en la sección de medición, sin
  dar por contestado el cartel.
- Quien rechaza no vuelve a ver el cartel, y puede cambiar de opinión en
  *Opciones → Medición*.

Un detalle honesto: al apagar la medición, los scripts que ya se cargaron
siguen en memoria hasta que se cierre la pestaña. Lo que sí se hace es
dejar de mandarles eventos en el acto, y no cargarlos la próxima vez.

---

## Lo que falta definir con Grido

Nada de esto bloquea el desarrollo, pero sí el lanzamiento:

| Qué | Dónde se configura | Por qué importa |
|---|---|---|
| Cuenta de Google que publica la Web App | — | Define quién es dueño de la planilla con los leads. Conviene que sea una cuenta de Grido, no una personal. |
| Fecha de vencimiento del cupón | `CONFIG.venceEl` **y** `CUPON.vence` | Tienen que coincidir: una se imprime en el cupón, la otra la chequea el servidor al canjear. |
| Alcance del descuento | `src/config/texts.js` y legales | 10% sobre qué: el total, sólo helados, excluye promos. Hoy dice "10% de descuento" sin letra chica. |
| Revisión legal de bases y privacidad | `src/config/legales.js` | Los huecos están marcados con `[COMPLETAR POR GRIDO / LEGAL]` y se resaltan en amarillo en pantalla, para que no se escape ninguno. |
| Lista real de sucursales | `src/data/sucursales.json` | Hoy hay datos de ejemplo. |
| PIN de validación para las sucursales | Se genera solo al instalar el script | Hay que repartirlo a los locales por un canal interno, no por el repo. |
| ID del Meta Pixel y del GA4 | `ANALYTICS` en `src/config/config.js` | Sin ellos no se mide nada. Conviene que sean los de la cuenta con la que se va a pautar. |
| Dominio final | `index.html` (`og:url`, `og:image`, `canonical`) y `SITIO.url` | Si el juego se muda de GitHub Pages, el preview del link y el QR de la imagen de historia apuntan al lugar viejo. |

---

## Marca

El personaje, el logo, los packshots y la tipografía son material de **Grido**. El árbol, la guirnalda y los lockups de campaña también. La mochila-freezer es la única pieza creada para este juego.

La mecánica está inspirada en el género de los endless runners con jetpack; no se usó ningún asset, nombre ni arte de ningún juego existente.
