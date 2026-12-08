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

    Sale en JPG: los recortadores de las redes reconvierten igual, y un
    PNG de 1200x630 con degrade pesa cuatro veces mas sin verse mejor.
    """
    print("\nOpen Graph")

    ANCHO, ALTO = 1200, 630
    im = Image.new("RGB", (ANCHO, ALTO), (6, 2, 42))

    # Degrade vertical, de noche profunda a azul de marca.
    arriba = (6, 2, 42)
    abajo = AZUL
    d = ImageDraw.Draw(im)
    for y in range(ALTO):
        t = y / (ALTO - 1)
        d.line(
            [(0, y), (ANCHO, y)],
            fill=tuple(round(arriba[i] + (abajo[i] - arriba[i]) * t) for i in range(3)),
        )

    # Guirnalda cruzando arriba, dos veces para cubrir el ancho.
    guirnalda = recortar_alpha(abrir(SRC / "Guirnalda de luces navideñas coloridas.png"))
    g = ancho_a(guirnalda, 700)
    im.paste(g, (-60, -20), g)
    im.paste(g, (560, -20), g)

    # Papa Noel a la derecha, apoyado contra el borde inferior.
    pn = alto_a(recortar_alpha(abrir(DRIVE / "PN - CELEBRANDO.png")), 500)
    im.paste(pn, (ANCHO - pn.width - 70, ALTO - pn.height - 10), pn)

    # Titulo de campana a la izquierda.
    titulo = ancho_a(recortar_alpha(abrir(SRC / "Estas Fiestas Brillantes.png")), 520)
    im.paste(titulo, (70, 130), titulo)

    bajada = SRC / "Gotham Rounded" / "GothamRnd-Bold.otf"
    libro = SRC / "Gotham Rounded" / "GothamRnd-Book.otf"
    try:
        f_grande = ImageFont.truetype(str(bajada), 40)
        f_chica = ImageFont.truetype(str(libro), 28)
    except OSError:
        f_grande = f_chica = ImageFont.load_default()
        print("  (sin Gotham: uso la tipografia por defecto)")

    d = ImageDraw.Draw(im)
    d.text((70, 330), "Repartí conitos Grido", font=f_grande, fill=BLANCO)
    d.text((70, 382), "en los 19 departamentos", font=f_grande, fill=BLANCO)
    d.text((70, 448), "Antes de que se derrita todo. ¿Me ganás?", font=f_chica, fill=(210, 205, 255))

    # Logo abajo a la izquierda.
    logo = abrir(SRC / "Logo_200x200.png").resize((96, 96), Image.LANCZOS)
    im.paste(logo, (70, 500), logo)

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

def main() -> int:
    if not SRC.exists():
        print(f"No encuentro la carpeta de materiales en {SRC}", file=sys.stderr)
        return 1

    OUT.mkdir(parents=True, exist_ok=True)
    personaje()
    conservadora()
    decorados()
    productos()
    mochilas()
    sucursal()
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
