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
SKINS = {
    "clasica": (AZUL, ROJO_SONRISA),
    "roja": (ROJO, BLANCO),
    "verano": ((0, 150, 190), BLANCO),
    "dorada": ((226, 164, 18), (120, 60, 0)),
    "celeste": ((90, 160, 220), BLANCO),
}


def mochilas() -> None:
    """Las mochilas-freezer, una por skin desbloqueable."""
    print("\nGenerados")
    for nombre, (cuerpo, franja) in SKINS.items():
        mochila_freezer(nombre, cuerpo, franja)


def mochila_freezer(nombre: str, cuerpo, franja) -> None:
    """La mochila-freezer con la que vuela Papa Noel.

    No esta en los materiales de marca: es una pieza nueva de este juego.
    Esta dibujada por codigo a proposito, para que se pueda reemplazar por
    el render definitivo del disenador sin tocar nada del juego: alcanza
    con dejar un PNG/WebP con este mismo nombre y proporcion.
    """
    W, H = 200, 300
    im = Image.new("RGBA", (W * 4, H * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    s = 4  # supersampling, despues bajamos a 1x

    def rr(caja, radio, relleno, borde=None, grosor=0):
        d.rounded_rectangle([c * s for c in caja], radius=radio * s,
                            fill=relleno, outline=borde, width=grosor * s)

    # cuerpo
    rr((24, 36, 176, 238), 24, tuple(cuerpo) + (255,))
    # tapa
    rr((14, 14, 186, 66), 16, BLANCO + (255,))
    # ventanita escarchada
    rr((48, 84, 152, 132), 14, (210, 235, 255, 255))
    # franja de la sonrisa Grido
    rr((40, 156, 160, 180), 12, tuple(franja) + (255,))
    # toberas por donde sale el aire frio
    for cx in (62, 138):
        d.ellipse([(cx - 26) * s, 222 * s, (cx + 26) * s, 274 * s],
                  fill=(190, 205, 225, 255))
        d.ellipse([(cx - 17) * s, 231 * s, (cx + 17) * s, 265 * s],
                  fill=CELESTE + (255,))

    im = im.resize((W, H), Image.LANCZOS)
    guardar(im, f"mochila-{nombre}.webp", calidad=95)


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
