"""Build js/geo.js and js/zones-ll.js from the OCHA COD-AB boundaries.

    python3 tools/build_zones.py <uga_admin2.geojson> [tolerance_m]

Get the source from HDX, dataset `cod-ab-uga`, resource
uga_admin_boundaries.geojson.zip, and unzip uga_admin2.geojson out of it.
It is ~14 MB and is NOT committed: this script is the record of where the
geometry came from, and the two js files are its output.

WHY THIS EXISTS
---------------
Both files said "One source, two forms: never edit this by hand", and
neither said which program made them. There was no program. Measured on
14 December 2026 against the current COD-AB, our rings carried 40 to 101
points each where the source has 1,115 to 6,123, about 1.5 percent of the
detail, and the error that caused was not evenly spread:

    median 5 m, p90 283 m, worst 1,990 m

So most of the outline sat exactly on the real boundary and a tail of it
cut corners by up to two kilometres, worst along the Kenya border through
Kaabong, Moroto and Amudat. That is what Gordon Mwesigwa saw and reported
as "the Karamoja boundary doesn't overlay well on the UG boundary": not a
shift, which would have moved the whole shape, but a shape that is right
nearly everywhere and badly wrong at the bends.

TOPOLOGY IS PRESERVED, AND THAT IS THE WHOLE TRICK
--------------------------------------------------
board.js draws the Karamoja outline by DISSOLVING the nine rings: an edge
that appears in two districts is internal and is dropped, an edge that
appears once is on the outside and is kept. That only works while
neighbours share their border vertices EXACTLY.

Simplifying each district on its own would break it. Two neighbours would
each keep a different subset of the shared border, no edge would appear
twice, nothing would dissolve, and the outline would come apart into
slivers.

So the shared borders are simplified ONCE. The rings are cut into arcs at
every point where the set of districts along the border changes, each
distinct arc is simplified a single time, and both neighbours are rebuilt
from that same arc. The source supports this: measured, the nine rings
share 8,680 vertices exactly, at full precision, with no snapping needed.

The build asserts the dissolve still closes before it writes anything.
"""

import io, json, math, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDS = ['abim', 'amudat', 'kaabong', 'karenga', 'kotido', 'moroto',
       'nabilatuk', 'nakapiripirit', 'napak']
MLAT = 110574.0
MIDLAT = 2.8
MLON = 111320.0 * math.cos(math.radians(MIDLAT))


def load(path):
    rings = {}
    names = {}
    for f in json.load(io.open(path, encoding='utf-8'))['features']:
        n = (f['properties'].get('adm2_name') or '').lower()
        if n not in IDS:
            continue
        g = f['geometry']
        polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        outer = max((p[0] for p in polys), key=len)
        pts = [(round(c[1], 9), round(c[0], 9)) for c in outer]   # (lat, lon)
        if pts[0] == pts[-1]:
            pts = pts[:-1]
        rings[n] = pts
        names[n] = f['properties'].get('adm2_name')
    missing = [i for i in IDS if i not in rings]
    if missing:
        sys.exit('not in the source: ' + ', '.join(missing))
    return rings, names


def dp(pts, tol):
    """Douglas-Peucker in metres. Endpoints are always kept."""
    if len(pts) < 3:
        return pts[:]
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        if j <= i + 1:
            continue
        ax, ay = pts[i][1] * MLON, pts[i][0] * MLAT
        bx, by = pts[j][1] * MLON, pts[j][0] * MLAT
        dx, dy = bx - ax, by - ay
        L = dx * dx + dy * dy
        worst, wi = -1.0, -1
        for k in range(i + 1, j):
            px, py = pts[k][1] * MLON, pts[k][0] * MLAT
            if L == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L))
                d = math.hypot(px - ax - dx * t, py - ay - dy * t)
            if d > worst:
                worst, wi = d, k
        if worst > tol:
            keep[wi] = True
            stack.append((i, wi))
            stack.append((wi, j))
    return [p for p, k in zip(pts, keep) if k]


def arcs_of(rings):
    """Cut every ring at the points where border membership changes."""
    edge = {}
    for zid, pts in rings.items():
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            edge.setdefault((a, b) if a <= b else (b, a), set()).add(zid)

    out = {}
    for zid, pts in rings.items():
        n = len(pts)
        memb = [frozenset(edge[(pts[i], pts[(i + 1) % n])
                               if pts[i] <= pts[(i + 1) % n]
                               else (pts[(i + 1) % n], pts[i])]) for i in range(n)]
        cuts = [i for i in range(n) if memb[i - 1] != memb[i]]
        if not cuts:
            out[zid] = [pts + [pts[0]]]          # one closed arc
            continue
        seq = []
        for c in range(len(cuts)):
            i, j = cuts[c], cuts[(c + 1) % len(cuts)]
            arc, k = [pts[i]], i
            while k != j:
                k = (k + 1) % n
                arc.append(pts[k])
            seq.append(arc)
        out[zid] = seq
    return out


def canon(arc):
    r = list(reversed(arc))
    return tuple(arc) if tuple(arc) <= tuple(r) else tuple(r)


def dissolves(rings):
    """The check board.js depends on: one ring out, not seventeen."""
    seen = {}
    for pts in rings.values():
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]
            k = (a, b) if a <= b else (b, a)
            seen[k] = seen.get(k, 0) + 1
    return sum(1 for v in seen.values() if v == 1), \
           sum(1 for v in seen.values() if v > 2)


def area_centroid(pts):
    A = cx = cy = 0.0
    for i in range(len(pts) - 1):
        y1, x1 = pts[i]
        y2, x2 = pts[i + 1]
        f = x1 * y2 - x2 * y1
        A += f
        cx += (x1 + x2) * f
        cy += (y1 + y2) * f
    A *= 0.5
    return (cy / (6 * A), cx / (6 * A))


def inside(pt, pts):
    y, x = pt
    c = False
    for i in range(len(pts) - 1):
        y1, x1 = pts[i]
        y2, x2 = pts[i + 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    tol = float(sys.argv[2]) if len(sys.argv) > 2 else 50.0

    rings, names = load(src)
    print('source: %s' % src)
    print('full resolution: %d vertices' % sum(len(r) for r in rings.values()))

    parts = arcs_of(rings)
    simp = {}
    for zid, seq in parts.items():
        for arc in seq:
            k = canon(arc)
            if k not in simp:
                simp[k] = dp(list(k), tol)
    print('arcs: %d distinct, simplified once each at %.0f m' % (len(simp), tol))

    built = {}
    for zid, seq in parts.items():
        ring = []
        for arc in seq:
            s = simp[canon(arc)]
            if tuple(s) != tuple(arc[:len(s)]) and s[0] != arc[0]:
                s = list(reversed(s))
            ring += s[:-1] if ring and ring[-1] == s[0] else s
        if ring[0] != ring[-1]:
            ring.append(ring[0])
        built[zid] = [(round(a, 6), round(b, 6)) for a, b in ring]

    outer, bad = dissolves(built)
    print('dissolve check: %d outer edges, %d edges in more than two districts' % (outer, bad))
    assert bad == 0, 'topology broke: an edge is shared by more than two districts'

    lats = [p[0] for r in built.values() for p in r]
    lons = [p[1] for r in built.values() for p in r]
    bbox = [min(lons), min(lats), max(lons), max(lats)]
    W = 1000.0
    H = round(W * (bbox[3] - bbox[1]) / ((bbox[2] - bbox[0]) * math.cos(math.radians((bbox[1] + bbox[3]) / 2))), 1)

    def px(p):
        return ((p[1] - bbox[0]) / (bbox[2] - bbox[0]) * W,
                (bbox[3] - p[0]) / (bbox[3] - bbox[1]) * H)

    cents, labels = {}, {}
    for zid, r in built.items():
        c = area_centroid(r)
        if not inside(c, r):
            print('  note: %s centroid falls outside its own ring' % zid)
        cents[zid] = [round(c[0], 6), round(c[1], 6)]
        x, y = px(c)
        labels[zid] = [round(x, 1), round(y, 1)]

    geo = {'w': W, 'h': H, 'bbox': [round(v, 4) for v in bbox], 'zones': {}, 'labels': labels}
    for zid in IDS:
        d = ''.join(('M' if i == 0 else 'L') + '%.1f,%.1f' % px(p)
                    for i, p in enumerate(built[zid][:-1])) + 'Z'
        geo['zones'][zid] = {'name': names[zid], 'd': d}

    head = ('/* Karamoja sub-region, Uganda. Nine districts.\n'
            '   Geometry from the OCHA COD-AB admin-2 boundaries for Uganda (HDX\n'
            '   dataset cod-ab-uga). Equirectangular, cos(lat) corrected.\n'
            '   Simplified to %.0f m, shared borders simplified ONCE so neighbours\n'
            '   keep identical vertices and board.js can still dissolve the nine\n'
            '   rings into one outline.\n'
            '   GENERATED by tools/build_zones.py. Never edit by hand. */\n' % tol)

    io.open(os.path.join(ROOT, 'js', 'geo.js'), 'w', encoding='utf-8').write(
        head + 'window.GEO = ' + json.dumps(geo, separators=(',', ':')) + ';\n')

    zll = {'zones': [{'id': z, 'name': names[z],
                      'ring': [[a, b] for a, b in built[z]]} for z in IDS],
           'centroids': cents}
    io.open(os.path.join(ROOT, 'js', 'zones-ll.js'), 'w', encoding='utf-8').write(
        head.replace('Equirectangular, cos(lat) corrected.\n   ', '')
            .replace('   Simplified', '   The same rings in real coordinates. Simplified')
        + 'window.ZONES_LL = ' + json.dumps(zll, separators=(',', ':')) + ';\n')

    print('\nvertices after simplification:')
    for z in IDS:
        print('  %-14s %5d  (source %6d)' % (z, len(built[z]) - 1, len(rings[z])))
    print('  %-14s %5d' % ('TOTAL', sum(len(r) - 1 for r in built.values())))
    for f in ('geo.js', 'zones-ll.js'):
        print('  js/%-12s %7.1f KB' % (f, os.path.getsize(os.path.join(ROOT, 'js', f)) / 1024.0))
    return 0


sys.exit(main())
