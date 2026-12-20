"""Autopistas y ciudades de la vista general, simplificadas (datos de OpenStreetMap).

Lo usa build_map_data.py para que el mapa de toda China tenga su red de
autopistas iluminada sin descargar teselas de más detalle.
"""
import math
from collections import defaultdict

from mvtfilter import read_layer


def _ll(z, x, y, u, v):
    n = 2 ** z
    X, Y = (x + u) / n, (y + v) / n
    return X * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * Y))))


def _dp(pts, eps):
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy) or 1e-12
        md, mi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / L
            if d > md:
                md, mi = d, i
        if md > eps:
            keep[mi] = True
            stack += [(a, mi), (mi, b)]
    return [p for p, k in zip(pts, keep) if k]


def _merge(lines, q=0.02):
    """Une tramos que comparten extremo para tener líneas largas."""
    key = lambda p: (round(p[0] / q), round(p[1] / q))
    ends = defaultdict(list)
    for i, l in enumerate(lines):
        ends[key(l[0])].append(i)
        ends[key(l[-1])].append(i)
    used = [False] * len(lines)
    out = []
    for i in range(len(lines)):
        if used[i]:
            continue
        used[i] = True
        line = list(lines[i])
        for forward in (True, False):
            while True:
                end = line[-1] if forward else line[0]
                nxt = next((j for j in ends[key(end)] if not used[j]), None)
                if nxt is None:
                    break
                used[nxt] = True
                seg = lines[nxt]
                if key(seg[0]) != key(end):
                    seg = seg[::-1]
                line = line + seg[1:] if forward else seg[::-1][:-1] + line
        out.append(line)
    return out


def build(tiles, z=5, eps=0.05, min_len=0.25, cell=0.08):
    """tiles: [(x, y, bytes)] de nivel z. Devuelve dict con roads y cities."""
    raw, cities = [], []
    for x, y, b in tiles:
        for props, _, parts in read_layer(b, 'transportation'):
            if props.get('class') != 'motorway':
                continue
            for part in parts:
                pts = [_ll(z, x, y, u, v) for u, v in part if -0.01 <= u <= 1.01 and -0.01 <= v <= 1.01]
                if len(pts) >= 2:
                    raw.append(pts)
        for props, _, parts in read_layer(b, 'place'):
            if props.get('class') == 'city' and parts and 0 <= parts[0][0][0] <= 1 and 0 <= parts[0][0][1] <= 1:
                lon, lat = _ll(z, x, y, *parts[0][0])
                cities.append([round(lon, 2), round(lat, 2), props.get('rank', 10)])
    lines = []
    for line in _merge(raw):
        line = _dp(line, eps)
        length = sum(math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]) for i in range(len(line) - 1))
        if length >= min_len:
            lines.append((length, line))
    # Las autovías tienen dos calzadas casi superpuestas: quita la que ya está cubierta.
    lines.sort(key=lambda t: -t[0])
    covered, roads = set(), []
    for _, line in lines:
        cells = set()
        for (ax, ay), (bx, by) in zip(line, line[1:]):
            steps = max(1, int(math.hypot(bx - ax, by - ay) / (cell / 2)))
            for k in range(steps + 1):
                t = k / steps
                cells.add((round((ax + (bx - ax) * t) / cell), round((ay + (by - ay) * t) / cell)))
        if len(cells - covered) < 0.4 * len(cells):
            continue
        covered |= cells
        roads.append([round(c, 2) for p in line for c in p])
    return {'roads': roads, 'cities': cities}
