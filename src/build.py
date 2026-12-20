#!/usr/bin/env python3
"""Genera el blog y los textos legales de Sourcing Mario.

Cada artículo es un archivo en src/posts/*.html que empieza con un comentario
con sus datos en JSON (slug, title, excerpt, date, cat, icon) y sigue con el texto en HTML.
Los textos legales están en src/legal/*.html; los datos del titular, en LEGAL (abajo).

Uso:  python3 src/build.py
Crea  blog/<slug>.html, blog/index.html, legal/aviso-legal.html, legal/privacidad.html
y la sección «Blog» de index.html (entre <!-- BLOG:START --> y <!-- BLOG:END -->).
Para añadir un artículo: copia uno de posts/, cambia los datos y el texto, y vuelve a ejecutar.
"""
import html, json, pathlib, re, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
POSTS = ROOT / "src" / "posts"
LEGAL_SRC = ROOT / "src" / "legal"
OUT = ROOT / "blog"
WA = "https://wa.me/34611464499"
# Datos del titular para el aviso legal y la política de privacidad.
# Un dato vacío ("") no se muestra. La LSSI pide NIF y domicilio a quien ofrece
# servicios por internet: añádelos cuando los tengas y vuelve a ejecutar el script.
LEGAL = {
    "holder": "Mario Medel",  # nombre y apellidos
    "nif": "",
    "address": "",            # domicilio o dirección profesional
    "email": "mariomedel.sourcing@gmail.com",
    "updated": "20 de diciembre de 2026",
}
MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
          "septiembre", "octubre", "noviembre", "diciembre"]

ICONS = {
    "factory": '<path d="M6 54V30l14 8v-8l14 8v-8l14 8V14h8v40z"/><path d="M14 46h6M26 46h6M38 46h6"/>',
    "receipt": '<path d="M14 6h36v52l-6-4-6 4-6-4-6 4-6-4-6 4z"/><path d="M22 18h20M22 28h20M22 38h12M38 38h4"/>',
    "ship": '<path d="M4 40h56l-8 14H12z"/><path d="M14 40V26h12v14M28 40V22h12v18M42 40V30h8v10"/><path d="M4 60c6 0 6-3 12-3s6 3 12 3 6-3 12-3 6 3 12 3"/>',
}

BRAND = ('<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14"/>'
         '<path d="M9 22V10l7 7 7-7v12"/></svg><span>Sourcing Mario</span>')
WA_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8 0-1.4.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c0 .2.1.4 0 .5l-.3.5-.4.5c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.2Z"/></svg>')


def load_posts():
    posts = []
    for f in sorted(POSTS.glob("*.html")):
        text = f.read_text(encoding="utf-8")
        m = re.match(r"\s*<!--\s*(\{.*?\})\s*-->\s*(.*)", text, re.S)
        if not m:
            raise SystemExit(f"{f.name}: falta el comentario con los datos del artículo")
        meta = json.loads(m.group(1))
        meta["body"] = m.group(2).strip()
        words = len(re.sub(r"<[^>]+>", " ", meta["body"]).split())
        meta["read"] = max(1, round(words / 200))
        y, mo, d = (int(x) for x in meta["date"].split("-"))
        meta["date_txt"] = f"{d} de {MONTHS[mo - 1]} de {y}"
        posts.append(meta)
    posts.sort(key=lambda p: p["date"], reverse=True)
    return posts


def e(s):
    return html.escape(s, quote=True)


def icon(name):
    return f'<svg class="post-ico" viewBox="0 0 64 64" aria-hidden="true">{ICONS.get(name, ICONS["factory"])}</svg>'


def card(p, href):
    return (f'<a class="post-card" href="{href}">{icon(p["icon"])}'
            f'<span class="post-meta">{e(p["cat"])} · {p["read"]} min</span>'
            f'<h3>{e(p["title"])}</h3><p>{e(p["excerpt"])}</p>'
            f'<span class="link">Leer artículo <span aria-hidden="true">→</span></span></a>')


def page(title, desc, search, main, home, blog_href="index.html", robots=""):
    return f'''<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="claude:search" content="{e(search)}">
<meta name="description" content="{e(desc)}">{robots}
<meta name="theme-color" content="#0d0b0a">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='14' fill='%23e3311d'/%3E%3Cpath d='M9 22V10l7 7 7-7v12' fill='none' stroke='%23f3ede3' stroke-width='3' stroke-linejoin='round'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,300..900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../css/site.css">
</head>
<body class="blog-page">
<header class="nav solid" id="top">
  <a class="brand" href="{home}index.html" aria-label="Sourcing Mario, inicio">{BRAND}</a>
  <nav aria-label="Principal">
    <a class="x" href="{home}index.html#servicios">Servicios</a>
    <a class="x" href="{home}index.html#proceso">Proceso</a>
    <a class="x" href="{blog_href}">Blog</a>
    <a class="btn sm" href="{home}index.html#contacto">Hablemos</a>
  </nav>
</header>
<main>
{main}
</main>
<footer class="foot">
  <div class="wrap">
    <div class="foot-top">
      <a class="brand" href="{home}index.html">{BRAND}</a>
      <p>Un importador que graba su proceso.</p>
      <ul>
        <li><a href="https://www.tiktok.com/@sourcingmario" target="_blank" rel="noopener">TikTok</a></li>
        <li><a href="https://www.youtube.com/@Sourcingmario" target="_blank" rel="noopener">YouTube</a></li>
        <li><a href="{WA}" target="_blank" rel="noopener">WhatsApp</a></li>
      </ul>
    </div>
    <div class="foot-bottom"><p>© 2026 Mario Medel · <a href="{home}legal/aviso-legal.html">Aviso legal</a> · <a href="{home}legal/privacidad.html">Privacidad</a></p></div>
  </div>
</footer>
</body>
</html>
'''


def build():
    posts = load_posts()
    OUT.mkdir(exist_ok=True)

    for i, p in enumerate(posts):
        others = [q for q in posts if q is not p][:2]
        ask = f"Hola Mario, he leído tu artículo «{p['title']}» y quiero importar "
        main = f'''<article class="post">
  <header class="post-hero band">
    <div class="wrap post-hero-in">
      <div>
        <p class="post-meta"><a href="index.html">Blog</a> · {e(p["cat"])}</p>
        <h1>{e(p["title"])}</h1>
        <p class="post-by">Mario Medel · {p["date_txt"]} · {p["read"]} min de lectura</p>
      </div>
      {icon(p["icon"])}
    </div>
  </header>
  <div class="band post-body"><div class="prose">
{p["body"]}
  </div></div>
  <aside class="band post-cta"><div class="wrap cta-box">
    <div><h2>¿Quieres que lo mire por ti?</h2><p>Cuéntame qué quieres importar y te digo por dónde empezar.</p></div>
    <a class="btn wa" href="{WA}?text={urllib.parse.quote(ask)}" target="_blank" rel="noopener">{WA_ICON}Escríbeme por WhatsApp</a>
  </div></aside>
</article>
<section class="band more" aria-labelledby="more-title"><div class="wrap">
  <h2 id="more-title">Sigue leyendo</h2>
  <div class="post-grid">{"".join(card(q, q["slug"] + ".html") for q in others)}</div>
</div></section>'''
        search = (f"Artículo del blog de un agente de importación desde China: {p['title']}. "
                  f"{p['excerpt']} Página oscura con texto largo, titulares en rojo y un botón de WhatsApp al final.")
        (OUT / f"{p['slug']}.html").write_text(page(f"{p['title']} · Sourcing Mario", p["excerpt"], search[:590], main, "../"), encoding="utf-8")

    main = f'''<section class="band blog-head"><div class="wrap">
  <h1>Blog: guías para importar de China</h1>
  <p class="sub">Lo que hay que saber antes de pedir nada: proveedores, costes, impuestos y transporte, contado claro.</p>
</div></section>
<section class="band blog-list"><div class="wrap">
  <div class="post-grid">{"".join(card(p, p["slug"] + ".html") for p in posts)}</div>
</div></section>'''
    (OUT / "index.html").write_text(page(
        "Blog · Sourcing Mario",
        "Guías para importar de China a España: proveedores, costes, impuestos y transporte.",
        "Listado de artículos del blog de un agente de importación desde China a España, con guías sobre proveedores, costes e impuestos y transporte. Tarjetas oscuras con icono rojo, título y resumen de cada artículo.",
        main, "../"), encoding="utf-8")

    build_legal()

    home = ROOT / "index.html"
    s = home.read_text(encoding="utf-8")
    section = f'''<!-- BLOG:START -->
<section class="band blog-home" id="blog" aria-labelledby="blog-title">
  <div class="wrap">
    <div class="blog-home-head">
      <h2 id="blog-title" class="reveal">Guías para importar sin sorpresas</h2>
      <a class="link" href="blog/index.html">Ver todos los artículos <span aria-hidden="true">→</span></a>
    </div>
    <div class="post-grid">{"".join(card(p, "blog/" + p["slug"] + ".html") for p in posts[:3])}</div>
  </div>
</section>
<!-- BLOG:END -->'''
    if "<!-- BLOG:START -->" in s:
        s = re.sub(r"<!-- BLOG:START -->.*?<!-- BLOG:END -->", lambda m: section, s, flags=re.S)
    else:
        s = s.replace("<!-- FAQ -->", section + "\n\n<!-- FAQ -->", 1)
    home.write_text(s, encoding="utf-8")
    print(f"{len(posts)} artículos generados en blog/, textos legales en legal/ y sección del blog actualizada en index.html")


def legal_value(key):
    v = LEGAL[key]
    if key == "email":
        return f'<a href="mailto:{e(v)}">{e(v)}</a>'
    return e(v)


def build_legal():
    out = ROOT / "legal"
    out.mkdir(exist_ok=True)
    fields = {k: legal_value(k) for k in ("holder", "nif", "address", "email")}
    for f in sorted(LEGAL_SRC.glob("*.html")):
        m = re.match(r"\s*<!--\s*(\{.*?\})\s*-->\s*(.*)", f.read_text(encoding="utf-8"), re.S)
        meta, body = json.loads(m.group(1)), m.group(2).strip()
        for k, v in fields.items():
            if not LEGAL[k]:  # dato vacío: se quita su línea
                body = re.sub(r"\s*<li>[^\n]*\{" + k + r"\}[^\n]*</li>", "", body)
            body = body.replace("{" + k + "}", v)
        main = f'''<article class="post">
  <header class="post-hero band">
    <div class="wrap post-hero-in">
      <div>
        <h1>{e(meta["title"])}</h1>
        <p class="post-by">Última actualización: {e(LEGAL["updated"])}</p>
      </div>
    </div>
  </header>
  <div class="band post-body"><div class="prose">
{body}
  </div></div>
</article>'''
        search = f"{meta['title']} de la web de un agente de importación desde China: {meta['desc']} Página oscura de texto."
        (out / f"{meta['slug']}.html").write_text(page(
            f"{meta['title']} · Sourcing Mario", meta["desc"], search, main, "../",
            blog_href="../blog/index.html", robots='\n<meta name="robots" content="noindex">'), encoding="utf-8")
    pending = [k for k in ("holder", "nif", "address", "email") if not LEGAL[k]]
    if pending:
        print("Aviso: sin rellenar en LEGAL (no se muestran):", ", ".join(pending))


if __name__ == "__main__":
    build()
