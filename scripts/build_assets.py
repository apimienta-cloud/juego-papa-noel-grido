#!/usr/bin/env python3
"""
Pipeline de assets: materiales/ (crudo, ~80 MB) -> public/assets/ (listo para web).

Que hace
--------
1. Recorta el alpha sobrante de cada PNG (los renders vienen con muchisimo aire).
2. Reescala al tamano exacto que el juego necesita (2x del tamano logico,
   porque la pantalla se renderiza hasta con DPR 2).
3. Exporta en WebP, que es lo que mejor comprime estos renders 3D y lo soporta
   todo lo que nos importa: Chrome Android, Safari iOS 14+, y los webviews
   de Instagram y Facebook (que son WKWebView / Android WebView).
4. Subsetea Gotham Rounded a WOFF2 con solo los caracteres que usamos.

Como se usa
-----------
    npm run assets        (o: python scripts/build_assets.py)

Requisitos: Python 3.9+ con Pillow y fonttools[woff].
    pip install Pillow "fonttools[woff]"

Los resultados se commitean al repo, asi que esto solo hay que correrlo
cuando cambian los materiales de marca. Nadie necesita Python para
levantar el juego ni para deployarlo.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "materiales"
DRIVE = SRC / "drive-download-20261125T193305Z-1-001"
OUT = ROOT / "public" / "assets"
SRC_BUZON = DRIVE / "PN CON BUZÓN.png"

# Paleta Grido, sampleada de los archivos originales.
AZUL = (16, 6, 159)
ROJO = (230, 42, 41)
ROJO_SONRISA = (206, 0, 55)
BLANCO = (255, 255, 255)
CELESTE = (90, 180, 240)


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------

def abrir(path: Path) -> Image.Image:
    im = Image.open(path)
    return im.convert("RGBA")


def recortar_alpha(im: Image.Image, umbral: int = 8) -> Image.Image:
    """Elimina el aire transparente de los bordes."""
    alpha = im.getchannel("A")
    mascara = alpha.point(lambda v: 255 if v > umbral else 0)
    caja = mascara.getbbox()
    return im.crop(caja) if caja else im


def tira(im: Image.Image, ancho: int, alto: int, aire: float = 0.05) -> Image.Image:
    """
    Prepara un dibujo para repetirse de costado con `tileSprite`.

    Hace dos cosas que `estirar` no hace, y que son toda la diferencia
    entre una baldosa y una imagen suelta:

    1. **La costura.** El dibujo entregado no esta pensado como baldosa:
       tiene una nube pegada al borde izquierdo y otra pegada al
       derecho, y no son la misma nube. Al repetirlo, esas dos mitades
       quedan una al lado de la otra y se ve un corte vertical cada
       ancho de pantalla. Buscamos la columna con menos tinta de todo el
       dibujo y lo rotamos para que esa columna caiga en el borde: la
       costura queda en el hueco entre dos nubes y deja de notarse. No
       se pierde nada; solo cambia el orden en que pasan las nubes.

    2. **El aire de arriba y de abajo.** `recortar_alpha` deja el dibujo
       pegado a los cuatro bordes de su caja, y la banda se dibuja con
       el alto exacto de la textura, asi que las nubes de arriba y de
       abajo quedaban cortadas al ras. Por eso la tira NO se recorta y
       encima se le agrega un margen transparente.

    `aire` es ese margen, en proporcion del alto.
    """
    im = im.convert("RGBA")
    alpha = im.getchannel("A")

    # Tinta por columna. `resize` a una sola fila lo hace en C: calcular
    # 2172 columnas a mano en Python tarda segundos.
    tinta = list(alpha.resize((im.width, 1), Image.BOX).getdata())

    # No alcanza con la columna mas vacia: despues viene un reescalado
    # que promedia varias columnas vecinas, asi que una columna limpia
    # pegada a una nube vuelve a ensuciarse. Buscamos la ventana mas
    # vacia, del ancho que va a pesar ese promedio.
    lupa = max(1, round(im.width / ancho)) * 2 + 1
    peor = lambda x: sum(tinta[(x + d) % im.width]
                         for d in range(-(lupa // 2), lupa // 2 + 1))
    corte = min(range(im.width), key=peor)

    rodado = Image.new("RGBA", im.size, (0, 0, 0, 0))
    rodado.paste(im.crop((corte, 0, im.width, im.height)), (0, 0))
    rodado.paste(im.crop((0, 0, corte, im.height)), (im.width - corte, 0))

    margen = max(1, round(im.height * aire))
    con_aire = Image.new("RGBA", (im.width, im.height + margen * 2), (0, 0, 0, 0))
    con_aire.paste(rodado, (0, margen))

    return con_aire.resize((ancho, alto), Image.LANCZOS)


def alto_a(im: Image.Image, alto: int) -> Image.Image:
    ancho = max(1, round(im.width * alto / im.height))
    return im.resize((ancho, alto), Image.LANCZOS)


def ancho_a(im: Image.Image, ancho: int) -> Image.Image:
    alto = max(1, round(im.height * ancho / im.width))
    return im.resize((ancho, alto), Image.LANCZOS)


def guardar(im: Image.Image, nombre: str, calidad: int = 88) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    destino = OUT / nombre
    if destino.suffix == ".webp":
        im.save(destino, "WEBP", quality=calidad, method=6)
    else:
        im.save(destino, optimize=True)
    kb = destino.stat().st_size / 1024
    print(f"  {nombre:28} {im.width:>4}x{im.height:<4}  {kb:6.1f} KB")


# --------------------------------------------------------------------------
# 1. Personaje y objetos sacados de los renders de marca
# --------------------------------------------------------------------------

def personaje() -> None:
    print("\nPersonaje")

    # Pose de vuelo: "saltando con cono". Es la unica pose con el cuerpo
    # despegado del piso, asi que es la que mejor lee volando.
    vuelo = recortar_alpha(abrir(DRIVE / "PN - SALTANDO.png"))
    guardar(alto_a(vuelo, 320), "pn-vuelo.webp")

    # Pose de choque / "se te derritio todo".
    choque = recortar_alpha(abrir(DRIVE / "PN - CONFUNDIDO.png"))
    guardar(alto_a(choque, 320), "pn-choque.webp")

    # Pose de festejo, para fin de partida y pantalla de cupon.
    festejo = recortar_alpha(abrir(DRIVE / "PN - CELEBRANDO.png"))
    guardar(alto_a(festejo, 420), "pn-festejo.webp")

    # Pose relajada con anteojos de sol: es la cara de "se me derritio todo
    # y ya fue". Se usa en el fin de partida cuando perdiste por calor.
    hot = recortar_alpha(abrir(DRIVE / "PN - HOT CON ANTEOJOS.png"))
    guardar(alto_a(hot, 420), "pn-hot.webp")


def conservadora() -> None:
    """La conservadora Grido: lo que Papa Noel tira a las sucursales.

    Antes se tiraba el mismo cucurucho que el personaje lleva en la mano.
    Grido pidio cambiarlo por una conservadora cerrada con el logo, y
    tiene razon por dos motivos: a 50 px el cucurucho se confundia con
    las bochas de la estela, y una caja cerrada se lee como "entrega".

    La etiqueta es el logo real recortado del material de marca, no un
    dibujo parecido: es lo unico de esta pieza que la gente reconoce.
    """
    print("")
    print("Conservadora")
    W, H = 128, 112
    e = 4  # supersampling
    im = Image.new("RGBA", (W * e, H * e), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    def rr(caja, radio, relleno=None, borde=None, grosor=0):
        d.rounded_rectangle([c * e for c in caja], radius=radio * e,
                            fill=relleno, outline=borde, width=grosor * e)

    # Manija, atras de la tapa.
    d.rounded_rectangle([52 * e, 6 * e, 76 * e, 26 * e], radius=9 * e,
                        outline=AZUL + (255,), width=6 * e)

    # Cuerpo blanco. Ocupa casi todo: la conservadora tiene que leerse
    # blanca, que es como son las de Grido en la calle.
    rr((8, 34, 120, 104), 11, relleno=BLANCO + (255,), borde=AZUL + (255,), grosor=5)
    # Sombra abajo, para que no sea una mancha plana.
    rr((14, 90, 114, 100), 5, relleno=(224, 231, 240, 255))

    # Tapa azul.
    rr((4, 18, 124, 42), 9, relleno=AZUL + (255,), borde=AZUL + (255,), grosor=4)
    # Filo claro de la tapa: le da volumen.
    d.line([9 * e, 23 * e, 119 * e, 23 * e], fill=(104, 96, 214, 255), width=4 * e)

    # Etiqueta: el logo de marca recortado, chico y centrado. Grande
    # tapaba la caja entera y la conservadora se leía azul.
    logo = abrir(SRC / "Logo_200x200.png").convert("RGBA")
    lado = 38 * e
    logo = logo.resize((lado, lado), Image.LANCZOS)
    mascara = Image.new("L", (lado, lado), 0)
    ImageDraw.Draw(mascara).rounded_rectangle([0, 0, lado - 1, lado - 1],
                                              radius=8 * e, fill=255)
    im.paste(logo, (45 * e, 50 * e), mascara)

    # Cierres laterales: el detalle que dice "esto está cerrado".
    for cx in (22, 106):
        rr((cx - 6, 54, cx + 6, 68), 3, relleno=(224, 231, 240, 255),
           borde=AZUL + (255,), grosor=4)

    im = im.resize((W, H), Image.LANCZOS)
    guardar(im, "conservadora.webp", calidad=92)


def decorados() -> None:
    print("\nDecorados")

    arbol = recortar_alpha(abrir(DRIVE / "ARBOL DE NAVIDAD.png"))
    guardar(alto_a(arbol, 260), "arbol.webp")

    guirnalda = recortar_alpha(abrir(SRC / "Guirnalda de luces navideñas coloridas.png"))
    guardar(ancho_a(guirnalda, 760), "guirnalda.webp")

    titulo = recortar_alpha(abrir(SRC / "Estas Fiestas Brillantes.png"))
    guardar(ancho_a(titulo, 680), "titulo-fiestas.webp", calidad=92)

    # El logo viene en RGB con fondo azul solido: lo dejamos en PNG porque
    # son 3 KB y asi conserva los bordes del wordmark perfectos.
    logo = abrir(SRC / "Logo_200x200.png")
    guardar(logo.resize((160, 160), Image.LANCZOS), "logo-grido.png")


def productos() -> None:
    """Packshots chicos, para usar como pickups premium y decoracion."""
    print("\nProductos")
    elegidos = {
        "33b04421-93c3-43c6-b1d0-1892aeb39303 (1).png": "prod-palito-frutilla.webp",
        "492af890-31c2-4a5b-92ce-9a729cee1c73.png": "prod-palito-naranja.webp",
        "3a02c7d7-a313-4e2f-b82b-28027cdb58aa.png": "prod-bombon.webp",
    }
    for origen, destino in elegidos.items():
        ruta = SRC / origen
        if not ruta.exists():
            print(f"  (falta {origen}, lo salteo)")
            continue
        im = recortar_alpha(abrir(ruta))
        guardar(alto_a(im, 120), destino)


# --------------------------------------------------------------------------
# 2. Piezas que no existen en los materiales y generamos nosotros
# --------------------------------------------------------------------------

# (cuerpo, franja) de cada skin de mochila.
# Las cinco mochilas. Cada una define el color del marco y el del panel
# de hielo. Los valores por defecto (clasica) estan sampleados del freezer
# real que aparece en "PN - SALIENDO FREEZER.png".
# Cada skin es un par de sabores. `bochas` son las dos bolas de cada
# cucurucho (la de abajo y la de arriba), `trim` el color del borde y de
# la montura, y `correa` las cintas que lo sujetan a la espalda.
SKINS = {
    "clasica": {
        "trim": (32, 82, 160), "correa": (36, 50, 94),
        "bochas": ((255, 243, 214), (122, 72, 40)),    # crema y chocolate
    },
    "roja": {
        "trim": (206, 0, 55), "correa": (92, 14, 24),
        "bochas": ((247, 150, 170), (255, 243, 224)),  # frutilla y crema
    },
    "verano": {
        "trim": (0, 160, 190), "correa": (10, 70, 84),
        "bochas": ((226, 238, 130), (255, 182, 92)),   # limon y naranja
    },
    "dorada": {
        "trim": (200, 146, 16), "correa": (92, 62, 8),
        "bochas": ((214, 160, 74), (255, 232, 170)),   # dulce de leche
    },
    "celeste": {
        "trim": (90, 180, 240), "correa": (28, 74, 118),
        "bochas": ((178, 234, 216), (255, 246, 232)),  # menta y crema
    },
}

# La galleta del cucurucho. Es la misma en todas las skins: lo que cambia
# es el helado.
GALLETA = (214, 158, 92)
GALLETA_OSCURA = (176, 119, 58)

def mochilas() -> None:
    """Los jetpacks de cucuruchos, uno por skin desbloqueable."""
    print("\nMochilas")
    for nombre, cfg in SKINS.items():
        mochila_freezer(nombre, cfg)


def mochila_freezer(nombre: str, cfg) -> None:
    """El jetpack de cucuruchos con el que vuela Papa Noel.

    Son dos cucuruchos de dos bochas cada uno, montados en la espalda con
    la galleta apuntando para abajo: por ahi salen las bochas chiquitas
    que hacen de propulsion. Nada de fuego —lo pidio Grido explicitamente,
    y ademas un helado que escupe llamas es una contradiccion de marca.

    Se dibuja por codigo a proposito: si manana llega el render definitivo
    del disenador, alcanza con dejar un WebP con este mismo nombre y esta
    misma proporcion y el juego no se entera.

    El archivo se sigue llamando `mochila-*` porque para el jugador esto
    es su mochila, y renombrarlo arrastraria las skins, el guardado y la
    pantalla de seleccion sin que nadie vea la diferencia.
    """
    W, H = 200, 300
    s = 4  # supersampling
    im = Image.new("RGBA", (W * s, H * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    trim = tuple(cfg["trim"])
    correa = tuple(cfg["correa"])
    bocha_baja, bocha_alta = (tuple(c) for c in cfg["bochas"])

    def circulo(cx, cy, r, relleno, borde=None, grosor=0):
        d.ellipse([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s],
                  fill=relleno, outline=borde, width=grosor * s)

    def bola(cx, cy, r, color):
        """Una bocha: el color, un borde mas oscuro y un brillo arriba."""
        oscuro = tuple(max(0, int(c * 0.72)) for c in color)
        circulo(cx, cy, r, color + (255,), oscuro + (255,), 2)
        # Lengueta de brillo arriba a la izquierda.
        claro = tuple(min(255, int(c + (255 - c) * 0.55)) for c in color)
        d.ellipse([(cx - r * 0.55) * s, (cy - r * 0.68) * s,
                   (cx + r * 0.05) * s, (cy - r * 0.18) * s], fill=claro + (210,))

    # --- correas, detras de todo ---
    claro = tuple(min(255, c + 38) for c in correa)
    for espejo in (False, True):
        pts = [(30, 8), (64, 8), (82, 104), (58, 104)]
        if espejo:
            pts = [(W - x, y) for x, y in pts]
        d.polygon([(x * s, y * s) for x, y in pts], fill=correa + (255,))
        hx = 54 if not espejo else W - 72
        d.rounded_rectangle([hx * s, 58 * s, (hx + 18) * s, 76 * s],
                            radius=4 * s, fill=claro + (255,))

    # --- montura: la pieza que une los dos cucuruchos a la espalda ---
    d.rounded_rectangle([34 * s, 92 * s, 166 * s, 136 * s], radius=18 * s,
                        fill=(250, 250, 248, 255), outline=trim + (255,), width=6 * s)
    # Sonrisa Grido en la montura, que es la unica superficie lisa.
    d.arc([76 * s, 100 * s, 124 * s, 130 * s], start=14, end=166,
          fill=trim + (255,), width=5 * s)

    # --- los dos cucuruchos, colgando de la montura ---
    for cx in (58, 142):
        # Cuello que baja de la montura hasta el helado.
        d.rounded_rectangle([(cx - 9) * s, 128 * s, (cx + 9) * s, 150 * s],
                            radius=5 * s, fill=trim + (255,))

        # Galleta: triangulo con la punta abajo. Va antes que las bochas
        # para que el helado se apoye encima, como en un cucurucho real.
        tope_y, punta_y, ancho = 198, 292, 29
        d.polygon([((cx - ancho) * s, tope_y * s),
                   ((cx + ancho) * s, tope_y * s),
                   (cx * s, punta_y * s)], fill=GALLETA + (255,))

        # Rombos de la galleta, recortados contra el triangulo.
        rejilla = Image.new("RGBA", im.size, (0, 0, 0, 0))
        dr = ImageDraw.Draw(rejilla)
        for k in range(-7, 8):
            dr.line([((cx + k * 9) * s, tope_y * s),
                     ((cx + k * 9 + 34) * s, punta_y * s)],
                    fill=GALLETA_OSCURA + (160,), width=2 * s)
            dr.line([((cx + k * 9) * s, tope_y * s),
                     ((cx + k * 9 - 34) * s, punta_y * s)],
                    fill=GALLETA_OSCURA + (160,), width=2 * s)
        mascara = Image.new("L", im.size, 0)
        ImageDraw.Draw(mascara).polygon(
            [((cx - ancho) * s, tope_y * s), ((cx + ancho) * s, tope_y * s),
             (cx * s, punta_y * s)], fill=255)
        im.alpha_composite(Image.composite(
            rejilla, Image.new("RGBA", im.size, (0, 0, 0, 0)), mascara))

        # Borde de la boca de la galleta.
        d.line([((cx - ancho) * s, tope_y * s), ((cx + ancho) * s, tope_y * s)],
               fill=GALLETA_OSCURA + (255,), width=3 * s)

        # Las dos bochas: la de abajo desborda la galleta, como en la vida.
        bola(cx, 192, 31, bocha_baja)
        bola(cx, 158, 25, bocha_alta)

    im = im.resize((W, H), Image.LANCZOS)
    guardar(im, f"mochila-{nombre}.webp", calidad=95)


def sucursal() -> None:
    """El buzon Grido: el objetivo de las entregas.

    Sale de "PN CON BUZON.png", recortando solo la caja (el personaje se
    apoya en la guirnalda de arriba, asi que esa parte no se puede usar sin
    que aparezca un brazo suelto).

    Dos cosas lo hacen bueno como objetivo de juego y por eso se eligio
    esta pieza y no un local dibujado: la ranura esta centrada en X, que es
    justo donde cae la zona de entrega perfecta, y la silueta azul con la
    sonrisa blanca se reconoce a 60 km/h de scroll.
    """
    print("")
    print("Sucursal")
    im = abrir(SRC_BUZON)
    caja = im.crop((2235, 2415, 3515, 4000))
    caja = recortar_alpha(caja)
    # 2x del tamano logico (190x235): el canvas se renderiza hasta con DPR 2.
    guardar(ancho_a(caja, 380), "sucursal.webp", calidad=90)


CARACTERES = (
    "abcdefghijklmnopqrstuvwxyz"
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    "0123456789"
    "áéíóúüñÁÉÍÓÚÜÑ"
    " .,:;!¡?¿'\"()[]{}-–—_/\|@#%&*+=<>°ªº$"
)


def og() -> None:
    """Imagen de preview del link (Open Graph), 1200x630.

    Es lo unico que ve alguien antes de decidir si entra, asi que es parte
    de la campana y no un detalle tecnico. WhatsApp, Instagram, Facebook y
    Twitter la recortan distinto, asi que todo lo importante vive dentro
    del 80% central.

    Se arma con las piezas ya procesadas de public/assets/ y no con los
    materiales crudos: asi es exactamente el mismo dibujo que el jugador
    va a ver cuando entre. Era una noche de Navidad con Papa Noel y una
    guirnalda; ahora es la playa de la partida.

    Sale en JPG: los recortadores de las redes reconvierten igual, y un
    PNG de 1200x630 con degrade pesa cuatro veces mas sin verse mejor.
    """
    print("\nOpen Graph")

    ANCHO, ALTO = 1200, 630
    im = Image.new("RGB", (ANCHO, ALTO), (47, 138, 212))

    # Cielo: el mismo degrade celeste que el juego.
    arriba, abajo = (47, 138, 212), (190, 224, 242)
    d = ImageDraw.Draw(im)
    for y in range(ALTO):
        t = y / (ALTO - 1)
        d.line([(0, y), (ANCHO, y)],
               fill=tuple(round(arriba[i] + (abajo[i] - arriba[i]) * t) for i in range(3)))

    def pieza(nombre: str) -> Image.Image | None:
        ruta = OUT / nombre
        return abrir(ruta) if ruta.exists() else None

    # Nubes arriba, repetidas para cubrir el ancho.
    nubes = pieza("fondo-nubes.webp")
    if nubes:
        n = ancho_a(nubes, 760)
        for x in (-40, 520):
            im.paste(n, (x, 30), n)

    # La costa de playa abajo, como linea de horizonte.
    playa = pieza("fondo-lejania-playa.webp")
    if playa:
        pl = ancho_a(playa, ANCHO)
        im.paste(pl, (0, ALTO - pl.height), pl)

    # El repartidor festejando, a la derecha y apoyado contra el borde.
    festejo = pieza("pn-festejo.webp")
    if festejo:
        pn = alto_a(recortar_alpha(festejo), 470)
        im.paste(pn, (ANCHO - pn.width - 90, ALTO - pn.height - 30), pn)

    # Una palmera al borde izquierdo, para que la franja de abajo no quede
    # vacia debajo del texto.
    palmera = pieza("pick-palmera.webp")
    if palmera:
        pa = alto_a(recortar_alpha(palmera), 210)
        im.paste(pa, (-20, ALTO - pa.height - 10), pa)

    bold = SRC / "Gotham Rounded" / "GothamRnd-Bold.otf"
    book = SRC / "Gotham Rounded" / "GothamRnd-Book.otf"
    try:
        f_titulo = ImageFont.truetype(str(bold), 86)
        f_grande = ImageFont.truetype(str(bold), 38)
        f_chica = ImageFont.truetype(str(book), 27)
    except OSError:
        f_titulo = f_grande = f_chica = ImageFont.load_default()
        print("  (sin Gotham: uso la tipografia por defecto)")

    d = ImageDraw.Draw(im)
    # El titulo con contorno azul, igual que en el menu: sobre celeste
    # claro el blanco solo se pierde.
    d.text((70, 96), "Verano Grido", font=f_titulo, fill=BLANCO,
           stroke_width=7, stroke_fill=AZUL)
    d.text((74, 210), "Abastec\u00e9 las helader\u00edas Grido", font=f_grande, fill=BLANCO,
           stroke_width=4, stroke_fill=AZUL)
    d.text((74, 258), "en los 19 departamentos", font=f_grande, fill=BLANCO,
           stroke_width=4, stroke_fill=AZUL)
    d.text((74, 322), "Antes de que se derrita todo. \u00bfMe gan\u00e1s?", font=f_chica,
           fill=BLANCO, stroke_width=3, stroke_fill=AZUL)

    logo = pieza("logo-grido.png")
    if logo:
        lg = logo.resize((92, 92), Image.LANCZOS)
        im.paste(lg, (74, 386), lg)

    OUT.mkdir(parents=True, exist_ok=True)
    destino = OUT / "og.jpg"
    im.save(destino, "JPEG", quality=86, optimize=True, progressive=True)
    print(f"  {'og.jpg':28} {ANCHO}x{ALTO}  {destino.stat().st_size / 1024:6.1f} KB")


def fuentes() -> None:
    """Subsetea Gotham Rounded a WOFF2 con solo lo que usamos.

    Gotham Rounded es una tipografia comercial: esto asume que Grido tiene
    la licencia web (webfont) correspondiente. Los .otf crudos nunca se
    publican; solo salen los WOFF2 subseteados de Bold y Book.
    """
    print("\nTipografia")
    try:
        from fontTools.subset import main as subset_main
    except ImportError:
        print('  fonttools no instalado — salteo. (pip install "fonttools[woff]")')
        return

    destino = ROOT / "public" / "fonts"
    destino.mkdir(parents=True, exist_ok=True)

    for peso, archivo in (("bold", "GothamRnd-Bold.otf"), ("book", "GothamRnd-Book.otf")):
        origen = SRC / "Gotham Rounded" / archivo
        if not origen.exists():
            print(f"  (falta {archivo}, lo salteo)")
            continue
        salida = destino / f"gotham-rounded-{peso}.woff2"
        subset_main([
            str(origen),
            f"--text={CARACTERES}",
            "--flavor=woff2",
            "--layout-features=kern,liga",
            "--desubroutinize",
            f"--output-file={salida}",
        ])
        print(f"  {salida.name:28} {salida.stat().st_size / 1024:6.1f} KB")



# --------------------------------------------------------------------------
# 3. Elementos de verano (entrega del disenador, diciembre 2026)
# --------------------------------------------------------------------------

VERANO = SRC / "verano"

# Cada fila es: archivo de origen, nombre del WebP, caja en px y modo.
#
# La caja es el tamano exacto de la textura que el juego espera. No es
# arbitrario: es el mismo tamano con el que Boot dibuja esa pieza por
# codigo, asi que al reemplazarla nada cambia de lugar ni de escala.
# Donde el dibujo entregado tiene otra proporcion que el dibujo viejo
# (la patineta, el cohete, el personaje volando, la antena) la caja se
# movio a la proporcion del dibujo nuevo y el tamano en pantalla se
# ajusto en config: estirar el dibujo para que entrara en la caja vieja
# habria sido peor que mover dos numeros.
#
# Modos:
#   contener  escala el dibujo hasta que entra en la caja sin deformarlo
#             y lo centra. Es lo que queremos para todo lo que es un
#             objeto suelto: nunca deforma.
#   estirar   lleva el dibujo al tamano exacto de la caja. Solo para los
#             fondos, que se repiten en horizontal con tileSprite y por
#             eso necesitan un ancho exacto.
#   tira      como estirar, pero ademas corre el dibujo para que la
#             costura caiga donde no hay nada y le deja aire arriba y
#             abajo. Es lo que necesita algo que se repite de verdad.
#             Ver `tira()` para el porque de cada paso.
#
# El juego carga 1x y no 2x a proposito: el canvas se renderiza a 720 de
# ancho (Phaser.Scale.FIT) y despues lo estira el navegador, asi que una
# textura de 2x no se ve mejor y pesa cuatro veces mas.
PIEZAS = [
    # --- personaje -------------------------------------------------------
    ("Personaje/De costado.png", "pn-vuelo.webp", 258, 274, "contener"),
    ("Personaje/Repartidor Grido en pleno choque.png", "pn-choque.webp", 320, 170, "contener"),
    ("Personaje/\u00a1Salto triunfal del repartidor Grido!.png", "pn-festejo.webp", 256, 400, "contener"),
    ("Personaje/Repartidor Grido agotado y acalorado.png", "pn-hot.webp", 256, 400, "contener"),

    # --- la heladeria ----------------------------------------------------
    ("Local/Kiosco de helados Grido colorido.png", "sucursal.webp", 380, 465, "contener"),

    # --- las ocho transformaciones ---------------------------------------
    ("Transformacion/Cami\u00f3n Grido.png", "veh-camion.webp", 300, 180, "contener"),
    ("Transformacion/Surf.png", "veh-tabla.webp", 300, 199, "contener"),
    ("Transformacion/Patineta.png", "veh-patineta.webp", 300, 200, "contener"),
    ("Transformacion/Carrito de helados Grido colorido.png", "veh-carrito.webp", 168, 220, "contener"),
    ("Transformacion/Ni\u00f1o sobre pelota de playa gigante.png", "veh-pelota.webp", 210, 210, "contener"),
    ("Transformacion/Ni\u00f1o feliz viajando en cohete con helados.png", "veh-cohete.webp", 228, 300, "contener"),
    ("Transformacion/Ilustraci\u00f3n del ni\u00f1o Grido y bolsa de helado.png", "veh-bolsa.webp", 270, 326, "contener"),
    ("Transformacion/Ni\u00f1o sonriente sobre cubo de hielo derriti\u00e9ndose (1).png", "veh-hielo.webp", 112, 110, "contener"),

    # --- obstaculos ------------------------------------------------------

    # --- coleccionables --------------------------------------------------
    ("Coleccionables/Helado Dorado.png", "pick-conito.webp", 51, 66, "contener"),
    ("Coleccionables/Caja de conos de helado.png", "pick-caja.webp", 84, 73, "contener"),
    ("Coleccionables/Nevera dorada.png", "pick-nevera.webp", 120, 111, "contener"),
    ("Coleccionables/Palito de helado.png", "pick-palito.webp", 94, 130, "contener"),
    ("Coleccionables/Helado 1.png", "pick-helado-0.webp", 90, 90, "contener"),
    ("Coleccionables/Helado 2.png", "pick-helado-1.webp", 90, 90, "contener"),
    ("Coleccionables/Helado 3.png", "pick-helado-2.webp", 90, 90, "contener"),
    ("Coleccionables/Helado 4.png", "pick-helado-3.webp", 90, 90, "contener"),
    ("Coleccionables/Estrella dorada.png", "pick-estrella.webp", 90, 88, "contener"),
    ("Coleccionables/Palmera.png", "pick-palmera.webp", 171, 260, "contener"),

    # --- fondos ----------------------------------------------------------
    # Faltan las tres costas y los tres suelos: hasta que lleguen, esas
    # tres capas las sigue dibujando Boot y conviven sin problema con
    # estas, porque cada capa es una textura aparte.
    ("Fondos/Nubes.png", "fondo-nubes.webp", 720, 200, "tira"),
    ("Fondos/lejania-ciudad-repetible.png", "fondo-lejania-ciudad.webp", 720, 280, "estirar"),
    ("Fondos/lejania-campo-repetible.png", "fondo-lejania-campo.webp", 720, 280, "estirar"),
    ("Fondos/Playa.png", "fondo-lejania-playa.webp", 720, 280, "estirar"),
]

# Queda sin usar "Caja de conos de helado con estrella.png": es la misma
# caja con un cucurucho dorado asomando. El juego no distingue una caja
# llena de una vacia, asi que no hay donde ponerla. Si alguna vez se
# quiere marcar la caja que trae un dorado, el archivo ya existe.


def contener(im: Image.Image, ancho: int, alto: int) -> Image.Image:
    """Mete el dibujo en una caja exacta sin deformarlo."""
    copia = im.copy()
    copia.thumbnail((ancho, alto), Image.LANCZOS)
    caja = Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))
    caja.alpha_composite(copia, ((ancho - copia.width) // 2,
                                 (alto - copia.height) // 2))
    return caja


def verano() -> None:
    """Las 32 piezas que dibujo el disenador para la version de verano.

    Los originales son PNG de ~1250 px con mucho aire alrededor y pesan
    29 MB entre todos. Lo que sale de aca son WebP al tamano exacto del
    juego: unos 400 KB en total, que es lo que permite que el juego
    entero siga entrando en el presupuesto de 3 MB.
    """
    print("\nVerano")
    if not VERANO.exists():
        print(f"  (no encuentro {VERANO}, salteo)")
        return

    total = 0
    for relativo, salida, ancho, alto, modo in PIEZAS:
        origen = VERANO / relativo
        if not origen.exists():
            print(f"  (falta {relativo}, lo salteo)")
            continue
        im = abrir(origen)
        if modo == "tira":
            # La tira no se recorta: el aire de los bordes es parte del
            # dibujo, no basura que sobra.
            im = tira(im, ancho, alto)
        elif modo == "contener":
            im = contener(recortar_alpha(im), ancho, alto)
        else:
            im = recortar_alpha(im).resize((ancho, alto), Image.LANCZOS)
        guardar(im, salida, calidad=90)
        total += (OUT / salida).stat().st_size
    print(f"  ---> {len(PIEZAS)} piezas, {total / 1024:.0f} KB")

# --------------------------------------------------------------------------

def main() -> int:
    if not SRC.exists():
        print(f"No encuentro la carpeta de materiales en {SRC}", file=sys.stderr)
        return 1

    OUT.mkdir(parents=True, exist_ok=True)

    # El personaje, los vehiculos, los obstaculos, los coleccionables, la
    # heladeria y tres de los fondos son dibujos del disenador y salen de
    # materiales/verano/. Van primero porque pisan nombres que antes
    # generabamos nosotros (pn-vuelo, pn-choque, pn-festejo, pn-hot y
    # sucursal), y lo que tiene que quedar es el dibujo nuevo.
    verano()

    # Lo que sigue lo seguimos generando nosotros porque no vino dibujado:
    # la conservadora que se tira a las sucursales, las cinco mochilas de
    # las skins, los packshots de producto y el logo.
    #
    # `personaje()` y `decorados()` ya no se llaman: el primero recortaba
    # los renders de Papa Noel, y el segundo el arbolito, la guirnalda y
    # el titulo de las fiestas. Las funciones quedan en el archivo porque
    # son la unica receta de como se armaron esos WebP, por si hiciera
    # falta volver atras.
    conservadora()
    productos()
    mochilas()
    og()
    fuentes()

    total = sum(p.stat().st_size for p in OUT.rglob("*") if p.is_file())
    fuentes_kb = sum(
        p.stat().st_size for p in (ROOT / "public" / "fonts").glob("*")
    ) if (ROOT / "public" / "fonts").exists() else 0
    print(f"\nTotal assets: {total / 1024:.0f} KB  +  fuentes: {fuentes_kb / 1024:.0f} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
