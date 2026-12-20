"""Empaqueta los datos del mapa real (OpenStreetMap vía OpenFreeMap).

Uso:
    python3 map-src/build_map_data.py [carpeta-cache]

Genera en data/map/:
    china.txt      vista general de China (teselas z0-z4), autopistas y ciudades
                   simplificadas de z5, y tipografía
    <zona>.txt     calles y edificios de cada zona de fábricas (z9-z14)

Cada paquete contiene 4 bytes (uint32 little-endian) con la longitud del
índice JSON, el índice {"clave": [desplazamiento, longitud]} y los datos
seguidos. Se comprime con gzip y se guarda en texto base64 (.txt), porque
así lo sirve cualquier alojamiento, también el de las vistas previas de Claude.
La web los lee con js/realmap.js. Las zonas deben coincidir con HUBS de ese archivo.

Datos © colaboradores de OpenStreetMap, esquema OpenMapTiles, servidos por OpenFreeMap.
"""
import base64
import concurrent.futures as cf
import gzip
import json
import math
import os
import struct
import subprocess
import sys
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mvtfilter import filter_tile  # noqa: E402
from overview_lines import build as build_overview_lines  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'map')
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'map-src', '.cache')
TILEJSON = 'https://tiles.openfreemap.org/planet'
FONTS = 'https://tiles.openfreemap.org/fonts/{font}/{range}.pbf'
FONT = 'Noto Sans Regular'
RANGES = ['0-255', '256-511']

# id: (lon, lat). Mismos puntos que HUBS en js/realmap.js.
SPOTS = {
    'shenzhen':   (114.0855, 22.5455),  # Huaqiangbei
    'yiwu':       (120.1035, 29.3330),  # Mercado internacional (Futian)
    'guangzhou':  (113.2580, 23.1480),  # Mercados de ropa junto a la estación
    'lecong':     (113.0880, 22.9520),  # Lecong, Shunde (Foshan)
    'chenghai':   (116.7530, 23.4690),  # Chenghai (Shantou)
    'chendai':    (118.5920, 24.8220),  # Chendai (Jinjiang)
    'guzhen':     (113.1900, 22.6100),  # Guzhen (Zhongshan)
    'yongkang':   (120.0450, 28.8920),  # Yongkang
    'cixi':       (121.2650, 30.1720),  # Cixi (Ningbo)
    'jingdezhen': (117.2080, 29.2900),  # Jingdezhen
}
# Teselas por lado en cada nivel de zoom alrededor de cada zona.
SPOT_GRID = {9: 1, 10: 2, 11: 2, 12: 3, 13: 3, 14: 4}
# Vista general: toda la caja de China y alrededores.
OVERVIEW_BOX = (68, 12, 142, 56)
OVERVIEW_ZOOMS = range(0, 5)


def frac_tile(lon, lat, z):
    n = 2 ** z
    x = (lon + 180) / 360 * n
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return x, y


def curl(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for _ in range(4):
        r = subprocess.run(['curl', '-s', '-f', '--compressed', '-o', path, url])
        if r.returncode == 0:
            return True
    if os.path.exists(path):
        os.remove(path)
    return False


def fetch_all(jobs):
    """jobs: lista de (url, ruta). Descarga lo que no esté en caché."""
    todo = [(u, p) for u, p in jobs if not (os.path.exists(p) and os.path.getsize(p) > 0)]
    with cf.ThreadPoolExecutor(12) as ex:
        for ok, (u, _) in zip(ex.map(lambda j: curl(*j), todo), todo):
            if not ok:
                print('  no se pudo descargar', u)


def tiles_url():
    tj = os.path.join(CACHE, 'tilejson.json')
    if not os.path.exists(tj):
        curl(TILEJSON, tj)
    return json.load(open(tj))['tiles'][0]


def tile_jobs(url, keys):
    return [(url.format(z=z, x=x, y=y), os.path.join(CACHE, 't', str(z), str(x), f'{y}.pbf'))
            for z, x, y in keys]


def write_bundle(name, entries):
    """entries: dict clave -> bytes."""
    index, blobs, off = {}, [], 0
    for k, b in entries.items():
        index[k] = [off, len(b)]
        blobs.append(b)
        off += len(b)
    head = json.dumps(index, separators=(',', ':')).encode()
    raw = struct.pack('<I', len(head)) + head + b''.join(blobs)
    data = base64.b64encode(gzip.compress(raw, 9, mtime=0))
    with open(os.path.join(OUT, name + '.txt'), 'wb') as f:
        f.write(data)
    print(f'  {name}.txt  {len(entries)} piezas  {len(data) // 1024} KB')


def tiles_entries(keys):
    out = {}
    for z, x, y in keys:
        p = os.path.join(CACHE, 't', str(z), str(x), f'{y}.pbf')
        if not os.path.exists(p):
            continue
        b = filter_tile(open(p, 'rb').read(), z)
        if b:
            out[f'{z}/{x}/{y}'] = b
    return out


def overview_keys(zooms=OVERVIEW_ZOOMS):
    lo0, la0, lo1, la1 = OVERVIEW_BOX
    keys = []
    for z in zooms:
        x0, y0 = frac_tile(lo0, la1, z)
        x1, y1 = frac_tile(lo1, la0, z)
        keys += [(z, x, y) for x in range(int(x0), int(x1) + 1) for y in range(int(y0), int(y1) + 1)]
    return keys


def spot_keys(lon, lat):
    keys = []
    for z, n in SPOT_GRID.items():
        fx, fy = frac_tile(lon, lat, z)
        if n % 2 == 0:
            x0, y0 = round(fx - n / 2), round(fy - n / 2)
        else:
            x0, y0 = int(fx) - (n - 1) // 2, int(fy) - (n - 1) // 2
        keys += [(z, x, y) for x in range(x0, x0 + n) for y in range(y0, y0 + n)]
    return keys


def main():
    os.makedirs(OUT, exist_ok=True)
    url = tiles_url()
    plan = {'china': overview_keys(), 'lines': overview_keys([5])}
    for sid, (lon, lat) in SPOTS.items():
        plan[sid] = spot_keys(lon, lat)
    print('Descargando teselas…')
    fetch_all([j for keys in plan.values() for j in tile_jobs(url, keys)])
    font_jobs = [(FONTS.format(font=urllib.parse.quote(FONT), range=r),
                  os.path.join(CACHE, 'fonts', FONT, r + '.pbf')) for r in RANGES]
    fetch_all(font_jobs)

    print('Empaquetando…')
    china = tiles_entries(plan['china'])
    for r in RANGES:
        china[f'font/{FONT}/{r}'] = open(os.path.join(CACHE, 'fonts', FONT, r + '.pbf'), 'rb').read()
    lines = build_overview_lines([
        (x, y, open(os.path.join(CACHE, 't', str(z), str(x), f'{y}.pbf'), 'rb').read())
        for z, x, y in plan['lines'] if os.path.exists(os.path.join(CACHE, 't', str(z), str(x), f'{y}.pbf'))])
    china['geo/overview'] = json.dumps(lines, separators=(',', ':')).encode()
    write_bundle('china', china)
    for sid in SPOTS:
        write_bundle(sid, tiles_entries(plan[sid]))


if __name__ == '__main__':
    main()
