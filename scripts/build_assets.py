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


def cono() -> None:
    """Recorta el cono que el personaje tiene en la mano en 'PN - SALTANDO'.

    Es el mismo helado que reparte en el juego, asi que usarlo mantiene
    coherencia total con el personaje en vez de dibujar uno aparte.
    """
    print("\nCono")
    fuente = abrir(DRIVE / "PN - SALTANDO.png")  # 3040 x 5376
    # Caja generosa alrededor del helado, cortando antes de la mano.
    caja = (2230, 560, 2960, 1380)
    helado = recortar_alpha(fuente.crop(caja))
    guardar(alto_a(helado, 128), "cono.webp", calidad=92)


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
SKINS = {
    "clasica": {"trim": (32, 82, 160), "panel": ((201, 232, 246), (143, 207, 232)), "correa": (36, 50, 94)},
    "roja":    {"trim": (206, 0, 55),  "panel": ((255, 228, 228), (247, 184, 184)), "correa": (92, 14, 24)},
    "verano":  {"trim": (0, 160, 190), "panel": ((214, 248, 245), (140, 222, 220)), "correa": (10, 70, 84)},
    "dorada":  {"trim": (200, 146, 16), "panel": ((255, 242, 206), (247, 213, 130)), "correa": (92, 62, 8)},
    "celeste": {"trim": (90, 180, 240), "panel": ((226, 244, 255), (176, 220, 248)), "correa": (28, 74, 118)},
}

BLANCO_CARCASA = (254, 254, 253)
GRIS_CARCASA = (205, 217, 222)


def mochilas() -> None:
    """Las mochilas-freezer, una por skin desbloqueable."""
    print("\nMochilas")
    for nombre, cfg in SKINS.items():
        mochila_freezer(nombre, cfg)


def _mascara_rr(tam, caja, radio):
    """Mascara en L de un rectangulo redondeado."""
    m = Image.new("L", tam, 0)
    ImageDraw.Draw(m).rounded_rectangle(caja, radius=radio, fill=255)
    return m


def _degrade_vertical(tam, arriba, abajo):
    """Imagen RGB con un degrade vertical de `arriba` a `abajo`."""
    g = Image.new("RGB", (1, tam[1]))
    pix = g.load()
    for y in range(tam[1]):
        t = y / max(1, tam[1] - 1)
        pix[0, y] = tuple(round(arriba[i] + (abajo[i] - arriba[i]) * t) for i in range(3))
    return g.resize(tam, Image.BILINEAR)


def mochila_freezer(nombre: str, cfg) -> None:
    """La mochila-freezer con la que vuela Papa Noel.

    No esta en los materiales de marca: es la unica pieza creada para este
    juego. Pero no es inventada: reproduce el freezer Grido que aparece en
    "PN - SALIENDO FREEZER.png" —carcasa blanca, marco azul, panel de hielo
    hundido con molduras concentricas y manija— para que se lea como un
    freezer de la marca y no como una caja generica.

    Se dibuja por codigo a proposito: si manana llega el render definitivo
    del disenador, alcanza con dejar un WebP con este mismo nombre y esta
    misma proporcion y el juego no se entera.
    """
    W, H = 200, 300
    s = 4  # supersampling
    im = Image.new("RGBA", (W * s, H * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    trim = tuple(cfg["trim"])
    panel_a, panel_b = cfg["panel"]
    correa = tuple(cfg["correa"])

    def rr(caja, radio, relleno=None, borde=None, grosor=0):
        d.rounded_rectangle([c * s for c in caja], radius=radio * s,
                            fill=relleno, outline=borde, width=grosor * s)

    # --- correas, detras de todo: asoman por arriba de la carcasa ---
    # Van en diagonal hacia afuera, como una mochila puesta de verdad; dos
    # rectangulos verticales se leian como antenas.
    claro = tuple(min(255, c + 38) for c in correa)
    for espejo in (False, True):
        pts = [(26, 0), (62, 0), (80, 96), (56, 96)]
        if espejo:
            pts = [(W - x, y) for x, y in pts]
        d.polygon([(x * s, y * s) for x, y in pts], fill=correa + (255,))
        # hebilla
        hx = 52 if not espejo else W - 70
        rr((hx, 52, hx + 18, 70), 4, claro + (255,))

    # --- toberas, antes de la carcasa: asi solo asoma la boca y no se leen
    # como ruedas, que era el problema de dibujarlas enteras por delante ---
    for cx in (58, 142):
        # Trapecio que se abre hacia abajo. Redondas se leian como ruedas,
        # y entonces la mochila parecia un carrito.
        d.polygon([((cx - 22) * s, 244 * s), ((cx + 22) * s, 244 * s),
                   ((cx + 30) * s, 290 * s), ((cx - 30) * s, 290 * s)],
                  fill=(142, 156, 178, 255))
        d.polygon([((cx - 26) * s, 276 * s), ((cx + 26) * s, 276 * s),
                   ((cx + 30) * s, 291 * s), ((cx - 30) * s, 291 * s)],
                  fill=(96, 110, 134, 255))
        d.ellipse([(cx - 27) * s, 283 * s, (cx + 27) * s, 299 * s], fill=trim + (255,))
        d.ellipse([(cx - 17) * s, 286 * s, (cx + 17) * s, 296 * s], fill=(214, 240, 255, 235))

    # --- carcasa blanca con degrade ---
    caja_shell = (12, 22, 188, 268)
    shell = Image.new("RGBA", im.size, (0, 0, 0, 0))
    grad = _degrade_vertical(im.size, BLANCO_CARCASA, GRIS_CARCASA).convert("RGBA")
    shell.paste(grad, (0, 0), _mascara_rr(im.size, [c * s for c in caja_shell], 30 * s))
    im.alpha_composite(shell)
    rr(caja_shell, 30, borde=trim + (255,), grosor=7)

    # --- tapa: el freezer real tiene la tapa separada por una moldura ---
    rr((12, 22, 188, 76), 30, borde=trim + (255,), grosor=6)

    # --- marco interior ---
    rr((32, 94, 168, 216), 22, borde=trim + (255,), grosor=6)

    # --- panel de hielo hundido ---
    caja_panel = (40, 102, 160, 208)
    hielo = Image.new("RGBA", im.size, (0, 0, 0, 0))
    grad = _degrade_vertical(im.size, panel_a, panel_b).convert("RGBA")
    hielo.paste(grad, (0, 0), _mascara_rr(im.size, [c * s for c in caja_panel], 16 * s))
    im.alpha_composite(hielo)

    # molduras concentricas, como las del freezer de verdad
    for inset, alpha in ((9, 150), (18, 90)):
        rr((caja_panel[0] + inset, caja_panel[1] + inset,
            caja_panel[2] - inset, caja_panel[3] - inset),
           max(4, 16 - inset), borde=(255, 255, 255, alpha), grosor=2)

    # --- la sonrisa Grido sobre el panel ---
    d.arc([64 * s, 140 * s, 136 * s, 192 * s], start=12, end=168,
          fill=trim + (255,), width=7 * s)

    # --- manija ---
    rr((74, 232, 126, 254), 11, relleno=BLANCO_CARCASA + (255,), borde=trim + (255,), grosor=4)

    # --- brillo diagonal sobre la carcasa ---
    brillo = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(brillo).polygon(
        [(30 * s, 268 * s), (96 * s, 22 * s), (130 * s, 22 * s), (64 * s, 268 * s)],
        fill=(255, 255, 255, 46),
    )
    brillo.putalpha(Image.composite(
        brillo.getchannel("A"),
        Image.new("L", im.size, 0),
        _mascara_rr(im.size, [c * s for c in caja_shell], 30 * s),
    ))
    im.alpha_composite(brillo)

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


def copo() -> None:
    """Particula de aire frio que sale de la mochila."""
    W = 64
    im = Image.new("RGBA", (W * 4, W * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = W * 2
    for r, color in ((30, (255, 255, 255, 60)), (20, (190, 230, 255, 140)),
                     (11, (255, 255, 255, 235))):
        d.ellipse([c - r * 4, c - r * 4, c + r * 4, c + r * 4], fill=color)
    guardar(im.resize((W, W), Image.LANCZOS), "copo.webp", calidad=92)


# --------------------------------------------------------------------------
# 3. Tipografia
# --------------------------------------------------------------------------

CARACTERES = (
    "abcdefghijklmnopqrstuvwxyz"
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    "0123456789"
    "áéíóúüñÁÉÍÓÚÜÑ"
    " .,:;!¡?¿'\"()[]{}-–—_/\\|@#%&*+=<>°ªº$"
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
    cono()
    decorados()
    productos()
    mochilas()
    sucursal()
    copo()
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
