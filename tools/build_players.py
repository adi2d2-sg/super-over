#!/usr/bin/env python3
"""Build the dressed, rigged players in dist/assets: striker, fielder, keeper and umpire.

Usage: python3 tools/build_players.py "/path/to/Superhero_Male_FullBody.gltf"

Source: the CC0 "Universal Base Characters" (Standard) by Quaternius. Needs numpy and scipy.
The output is committed, so playing and testing never run this.

The source is an undressed, muscular body. This script smooths it into loose cloth, reduces the
triangle count, colours it with the game's flat palette and adds cricket kit made here. Every bone
is written without a rest rotation and faces -Z, like the code-built players, so game.js can pose
it directly.
"""
import heapq, json, os, struct, sys
import numpy as np
from scipy.spatial.transform import Rotation

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist', 'assets')
BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head'] + [
    b + s for s in ('_l', '_r') for b in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball')]
BLUE, TRIM, NAVY, SKIN, WHITE, STRAP, METAL, HAIR = (
    0x0862DD, 0x46DAFA, 0x102348, 0xB56843, 0xFFFAF0, 0xD9E5F5, 0x8598AE, 0x291F24)
YELLOW, GREEN, RED, DARK = 0xFFB410, 0x115444, 0xE53244, 0x10182A
# Shirt, trousers, trim, belt, and the triangles kept from the source body. The batters also run
# between the wickets with the striker model. Fielders share the screen, so they are much lighter.
KINDS = {'striker': (BLUE, BLUE, TRIM, NAVY, 2700), 'fielder': (YELLOW, YELLOW, GREEN, NAVY, 1500),
         'keeper': (YELLOW, YELLOW, GREEN, NAVY, 1500), 'umpire': (RED, DARK, NAVY, NAVY, 1500)}
WRIST = (.062, .080, .016)  # Glove wrist from the middle of the fist; GRIP_WRIST in game.js matches.
HEAD_SCALE = 1.24  # Larger than life, so the face reads next to the code-built players.


def linear(c):
    v = np.array([c >> 16 & 255, c >> 8 & 255, c & 255]) / 255
    return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)


# ---------- source ----------
def load(path):
    doc = json.load(open(path))
    data = open(os.path.join(os.path.dirname(path), doc['buffers'][0]['uri']), 'rb').read()

    def read(i):
        a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]
        t = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        return np.frombuffer(data, t, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    nodes, parent = doc['nodes'], {}
    for i, n in enumerate(nodes):
        for c in n.get('children', []): parent[c] = i

    def world(i):
        n = nodes[i]; m = np.eye(4)
        m[:3, :3] = Rotation.from_quat(n.get('rotation', [0, 0, 0, 1])).as_matrix() * np.array(n.get('scale', [1, 1, 1]))
        m[:3, 3] = n.get('translation', [0, 0, 0])
        return world(parent[i]) @ m if i in parent else m
    joints = doc['skins'][0]['joints']
    rest = {nodes[i]['name']: world(i)[:3, 3] for i in joints}
    slot = []
    for i in joints:  # Fold fingers, toes and root into the nearest kept bone.
        while nodes[i]['name'] not in BONES and i in parent: i = parent[i]
        slot.append(BONES.index(nodes[i]['name']) if nodes[i]['name'] in BONES else 0)
    prim = max((m['primitives'][0] for m in doc['meshes']), key=lambda p: doc['accessors'][p['indices']]['count'])
    at = prim['attributes']
    pos, jo, we = read(at['POSITION']).astype(float), read(at['JOINTS_0']), read(at['WEIGHTS_0']).astype(float)
    tri = read(prim['indices']).reshape(-1, 3).astype(int)
    _, first, same = np.unique(np.round(pos, 5), axis=0, return_index=True, return_inverse=True)
    skin = np.zeros((len(first), len(BONES)))
    for k in range(4):
        np.add.at(skin, (np.arange(len(first)), np.array(slot)[jo[first, k]]), we[first, k])
    tri = same.reshape(-1)[tri]
    tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
    turn = np.array([-1, 1, -1])  # Face -Z.
    return pos[first] * turn, tri, skin / skin.sum(1, keepdims=True), {b: rest[b] * turn for b in BONES}


# ---------- mesh operations ----------
def normals(p, t):
    n = np.zeros_like(p); f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def smooth(p, t, amount, rounds):
    e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]])
    count = np.bincount(e[:, 0], minlength=len(p)).reshape(-1, 1)
    for _ in range(rounds):
        s = np.zeros_like(p); np.add.at(s, e[:, 0], p[e[:, 1]])
        p = p + (s / np.maximum(count, 1) - p) * amount.reshape(-1, 1)
    return p


def reduce(p, t, w, target, weight):
    """Quadric edge collapse. weight raises the cost of removing detail."""
    p = p.copy(); w = w.copy(); t = [list(f) for f in t]; alive = [True] * len(t)
    faces = [set() for _ in p]; Q = np.zeros((len(p), 4, 4)); edges = {}
    for i, f in enumerate(t):
        n = np.cross(p[f[1]] - p[f[0]], p[f[2]] - p[f[0]]); a = np.linalg.norm(n)
        if a > 0:
            n = n / a; plane = np.append(n, -n @ p[f[0]]); q = np.outer(plane, plane) * a
            for v in f: Q[v] += q * weight[v]
        for k in range(3):
            faces[f[k]].add(i); e = tuple(sorted((f[k], f[(k + 1) % 3]))); edges[e] = edges.get(e, 0) + 1
    border = {v for e, c in edges.items() if c == 1 for v in e}
    version = [0] * len(p); heap = []

    def push(a, b):
        if a in border or b in border: return
        q = Q[a] + Q[b]; options = [p[a], p[b], (p[a] + p[b]) / 2]
        costs = [np.append(o, 1) @ q @ np.append(o, 1) for o in options]; k = int(np.argmin(costs))
        heapq.heappush(heap, (costs[k] + 1e-7 * np.sum((p[a] - p[b]) ** 2) * weight[a], a, b, version[a], version[b], tuple(options[k])))
    for a, b in edges: push(a, b)
    left = len(t)
    while left > target and heap:
        _, a, b, va, vb, new = heapq.heappop(heap)
        if version[a] != va or version[b] != vb: continue
        new = np.array(new); near = lambda v: {x for i in faces[v] for x in t[i]} - {v}
        if len(near(a) & near(b)) != 2: continue
        flips = False
        for v, o in ((a, b), (b, a)):
            for i in faces[v]:
                if o in t[i]: continue
                old = [p[x] for x in t[i]]; now = [new if x == v else p[x] for x in t[i]]
                n0 = np.cross(old[1] - old[0], old[2] - old[0]); n1 = np.cross(now[1] - now[0], now[2] - now[0])
                if n0 @ n1 < .25 * np.linalg.norm(n0) * np.linalg.norm(n1): flips = True; break
            if flips: break
        if flips: continue
        p[a] = new; w[a] = (w[a] + w[b]) / 2; Q[a] += Q[b]
        for i in list(faces[b]):
            if a in t[i]:
                alive[i] = False; left -= 1
                for x in t[i]: faces[x].discard(i)
            else:
                t[i][t[i].index(b)] = a; faces[a].add(i)
        faces[b] = set(); version[a] += 1; version[b] = -1
        for x in near(a): push(a, x)
    return p, np.array([f for f, ok in zip(t, alive) if ok]), w


# ---------- output ----------
class Build:
    def __init__(self): self.p, self.c, self.w = [], [], []

    def add(self, p, t, w, colour):
        for i, f in enumerate(t):
            c = linear(colour[i] if hasattr(colour, '__len__') else colour)
            for v in f: self.p.append(p[v]); self.w.append(w[v]); self.c.append(c)

    def rigid(self, shape, colour, bone):
        p, t = shape; w = np.zeros((len(p), len(BONES))); w[:, BONES.index(bone)] = 1; self.add(p, t, w, colour)


def loft(rings, closed=True, caps=True):
    """Join equal-length rings of points into a surface."""
    n = len(rings[0]); p = np.array([v for r in rings for v in r], float); t = []
    for i in range(len(rings) - 1):
        for j in range(n if closed else n - 1):
            a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n
            t += [[a, c, b], [b, c, d]]
    if caps:
        for i, back in ((0, False), (len(rings) - 1, True)):
            f = [i * n + j for j in range(n)]
            t += [[f[0], f[j + 1], f[j]] if back else [f[0], f[j], f[j + 1]] for j in range(1, n - 1)]
    t = np.array(t); v = p[t]  # Make every closed shape face outwards.
    if np.einsum('ij,ij->i', v[:, 0], np.cross(v[:, 1], v[:, 2])).sum() < 0: t = t[:, ::-1]
    return p, t


def ellipsoid(c, r, n=10, m=7, top=np.pi, start=0.):
    rings = [[(c[0] + r[0] * max(np.sin(a), .02) * np.cos(b), c[1] + r[1] * np.cos(a), c[2] + r[2] * max(np.sin(a), .02) * np.sin(b))
              for b in np.arange(n) * 2 * np.pi / n] for a in np.linspace(start, top, m)]
    p, t = loft(rings); return centred(p, t, c)


def centred(p, t, c):
    v = p[t] - np.array(c)
    return p, t[:, ::-1] if np.einsum('ij,ij->i', v[:, 0], np.cross(v[:, 1], v[:, 2])).sum() < 0 else t


def tube(a, b, r0, r1=None, n=8, flat=1.):
    a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); r1 = r0 if r1 is None else r1
    u = np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [1., 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u)
    rings = [[o + r * (u * np.cos(k) + v * flat * np.sin(k)) for k in np.arange(n) * 2 * np.pi / n] for o, r in ((a, r0), (b, r1))]
    p, t = loft(rings); return centred(p, t, (a + b) / 2)


def main(path, kind):
    shirt, trousers, trim, belt, target = KINDS[kind]; batter = kind == 'striker'; n8 = 8 if batter else 6
    p, t, w, rest = load(path); b = Build(); col = {n: i for i, n in enumerate(BONES)}
    x, y = np.abs(p[:, 0]), p[:, 1]
    head = w[:, col['Head']] + w[:, col['neck_01']]
    arm = sum(w[:, col[n + s]] for s in ('_l', '_r') for n in ('upperarm', 'lowerarm', 'hand'))
    foot = (y < .11)
    sleeve, wrist, hem = .40, .672, .955
    cloth = (head < .5) & (x < sleeve + .03) & ~foot
    p = smooth(p, t, np.where(cloth, .6, 0), 26)
    p = smooth(p, t, np.where((head < .5) & (x >= sleeve) & (x < .75), .5, 0), 6)
    n = normals(p, t); p = p + n * np.where(cloth, .02, 0).reshape(-1, 1)
    # Loose fit: nothing inside these outlines, so waist and thighs hang straight.
    trunk = cloth & (arm < .35) & (y > hem - .06) & (y < 1.36); q = p[trunk]
    rx, rz = np.interp(q[:, 1], [.9, 1.1, 1.36], [.178, .182, .188]), np.interp(q[:, 1], [.9, 1.1, 1.36], [.122, .125, .128])
    s = np.maximum(1, 1 / np.maximum(np.hypot(q[:, 0] / rx, q[:, 2] / rz), .2)); p[trunk, 0] *= s; p[trunk, 2] *= s
    for side in (-1, 1):
        leg = cloth & (y <= .86) & (p[:, 0] * side > .004); q = p[leg]; cx, cz = side * .114, .045
        r = np.interp(q[:, 1], [.1, .5, .86], [.078, .088, .112]); d = np.hypot(q[:, 0] - cx, q[:, 2] - cz)
        s = np.maximum(1, r / np.maximum(d, .02)); p[leg, 0] = cx + (q[:, 0] - cx) * s; p[leg, 2] = cz + (q[:, 2] - cz) * s
    p = smooth(p, t, np.where(cloth & (y > .7) & (arm < .3), .5, 0), 8)  # Soften the step from shirt to trousers.
    keep = ~np.any(((x > wrist) | (y < .075))[t], axis=1); t = t[keep]  # Gloves and shoes replace hands and feet.
    detail = np.where(head > .5, 5., np.where(foot, 2., 1.))
    p, t, w = reduce(p, t, w, target, detail)
    m = p[t].mean(1); hw = (w[:, col['Head']] + w[:, col['neck_01']])[t].mean(1)
    colour = np.where((m[:, 1] > 1.53) & (np.abs(m[:, 0]) < np.interp(m[:, 1], [1.53, 1.58], [.075, .14])), SKIN, np.where(np.abs(m[:, 0]) > sleeve, SKIN, np.where(m[:, 1] > .95, shirt, trousers)))
    colour = np.where((hw > .5) & (m[:, 1] > 1.7) & (m[:, 2] > .02), HAIR, colour)

    def big(q):  # Enlarge the head about its joint.
        q = np.array(q, float); return rest['Head'] + (q - rest['Head']) * HEAD_SCALE
    up = np.clip((p[:, 1] - 1.56) / .06, 0, 1).reshape(-1, 1) * (w[:, [col['Head']]] + w[:, [col['neck_01']]])
    body = p.copy(); p = p + (big(p) - p) * up
    b.add(p, t, w, colour)

    H = lambda s: (big(s[0]), s[1])
    # Eyes and brows
    for a in (-1, 1):
        b.rigid(H(ellipsoid((a * .033, 1.697, -.083), (.018, .012, .008), n8, 5 if batter else 4)), WHITE, 'Head')
        b.rigid(H(ellipsoid((a * .032, 1.697, -.0905), (.0075, .0095, .004), n8 - 1, 5 if batter else 4)), HAIR, 'Head')
        b.rigid(H(tube((a * .015, 1.717, -.097), (a * .055, 1.720, -.083), .0045, n=5)), HAIR, 'Head')
    if batter:
        # Helmet: shell, peak, ear guards and grille
        b.rigid(H(ellipsoid((0, 1.725, -.002), (.106, .118, .130), 14, 7, top=np.pi * .56)), NAVY, 'Head')
        peak = [[(r * np.sin(a), 1.735 + lift, -.002 - r2 * np.cos(a)) for a in np.linspace(-1.05, 1.05, 9)]
                for r, r2, lift in ((.104, .126, .012), (.112, .182, -.004), (.112, .182, -.014), (.104, .126, 0))]
        b.rigid(H(centred(*loft(peak + [peak[0]], closed=False, caps=False), (0, 1.735, -.15))), NAVY, 'Head')
        b.rigid(H(ellipsoid((0, 1.782, -.118), (.018, .018, .008), 6, 5)), TRIM, 'Head')
        for a in (-1, 1): b.rigid(H(ellipsoid((a * .098, 1.675, .004), (.016, .062, .056), 8, 6)), NAVY, 'Head')
        for h, d in ((1.668, .150), (1.640, .150), (1.612, .142)):
            pts = [(.100 * np.sin(a), h, -.012 - (d - .012) * np.cos(a)) for a in np.linspace(-1.45, 1.45, 8)]
            for u, v in zip(pts, pts[1:]): b.rigid(H(tube(u, v, .0036, n=4)), METAL, 'Head')
        for a in (-.45, .45):
            b.rigid(H(tube((.1 * np.sin(a), 1.668, -.012 - .138 * np.cos(a)), (.1 * np.sin(a), 1.612, -.012 - .13 * np.cos(a)), .0036, n=4)), METAL, 'Head')
    elif kind == 'umpire':  # Wide-brimmed hat
        disc = lambda h, r: [(r * np.cos(k), h, -.004 + r * 1.08 * np.sin(k)) for k in np.arange(12) * 2 * np.pi / 12]
        b.rigid(H(centred(*loft([disc(1.742, .180), disc(1.752, .182)]), (0, 1.747, 0))), WHITE, 'Head')
        b.rigid(H(centred(*loft([disc(1.750, .112), disc(1.775, .110)]), (0, 1.762, 0))), NAVY, 'Head')
        b.rigid(H(centred(*loft([disc(1.774, .108), disc(1.835, .098), disc(1.850, .070)]), (0, 1.80, 0))), WHITE, 'Head')
    else:  # Cap
        b.rigid(H(ellipsoid((0, 1.725, .002), (.100, .108, .122), 11, 5, top=np.pi * .54)), shirt, 'Head')
        peak = [[(r * np.sin(a), 1.735 + lift, -.002 - r2 * np.cos(a)) for a in np.linspace(-.95, .95, 6)]
                for r, r2, lift in ((.098, .116, .006), (.098, .195, -.012), (.098, .195, -.020), (.098, .116, -.004))]
        b.rigid(H(centred(*loft(peak + [peak[0]], closed=False, caps=False), (0, 1.73, -.15))), shirt, 'Head')
        b.rigid(H(ellipsoid((0, 1.785, -.100), (.022, .020, .010), 6, 4)), trim, 'Head')

    # Bands follow the body where two colours meet.
    def band(ring_a, ring_b, colour, mix):
        q, f = loft([ring_a, ring_b], caps=False); q, f = centred(q, f, q.mean(0)); k = np.zeros((len(q), len(BONES)))
        for bone, v in mix.items(): k[:, col[bone]] = v
        b.add(q, f, k, colour)
    ring = lambda c, rx, rz, n=14: [(c[0] + rx * np.cos(k), c[1], c[2] + rz * np.sin(k)) for k in np.arange(n) * 2 * np.pi / n]
    def girth(sel, pad):
        q = body[sel]; lo, hi = q.min(0), q.max(0); return (lo + hi) / 2, (hi - lo) / 2 + pad
    mid, size = girth((np.abs(body[:, 1] - 1.53) < .025) & (np.abs(body[:, 0]) < .10), .004)
    band(ring((0, 1.500, mid[2]), size[0] + .012, size[2] + .010), ring((0, 1.553, mid[2] + .004), size[0] - .004, size[2] - .002), trim, {'spine_03': .5, 'neck_01': .5})
    waist = p[(np.abs(p[:, 1] - .95) < .04) & (np.abs(p[:, 0]) < .3)]; lo, hi = waist.min(0), waist.max(0); mid = (lo + hi) / 2
    size = (hi - lo) / 2 + .006
    band(ring((0, .930, mid[2]), size[0], size[2], 18), ring((0, .970, mid[2]), size[0], size[2], 18), belt, {'pelvis': 1})
    for side, name in ((-1, '_l'), (1, '_r')):
        mid, size = girth(np.abs(body[:, 0] - side * sleeve) < .03, .006)
        at = lambda px: [(side * px, mid[1] + size[1] * np.cos(k), mid[2] + size[2] * np.sin(k)) for k in np.arange(12) * 2 * np.pi / 12]
        band(at(sleeve - .024), at(sleeve + .026), trim, {'upperarm' + name: 1})

        leg, cx = 'calf' + name, side * .114
        if batter:
            # Batting pad: a curved shell strapped to the shin, with a knee roll.
            def shell(rows, thick, n=9):  # rows: height, radius, half-angle
                out = []
                for h, r, span in rows:
                    k = np.linspace(-span, span, n)
                    out.append([(cx + (r + thick) * np.sin(i), h, .045 - (r + thick) * np.cos(i)) for i in k] +
                               [(cx + r * np.sin(i), h, .045 - r * np.cos(i)) for i in k[::-1]])
                q, f = loft(out); return centred(q, f, q.mean(0))
            b.rigid(shell([(.070, .100, 1.0), (.10, .094, 1.2), (.30, .098, 1.3), (.462, .106, 1.25)], .028), WHITE, leg)
            for h in (.482, .518, .554):  # Three knee rolls
                b.rigid(shell([(h - .017, .108, 1.2), (h - .009, .108, 1.24), (h + .009, .108, 1.24), (h + .017, .108, 1.2)], .036), WHITE, leg)
            b.rigid(shell([(.574, .110, 1.2), (.66, .110, 1.15), (.715, .108, .98), (.750, .105, .68), (.768, .102, .30)], .026), WHITE, leg)
            for k in (-.95, -.57, -.19, .19, .57, .95):  # Seams between the canes
                b.rigid(tube((cx + .1235 * np.sin(k), .095, .045 - .1235 * np.cos(k)), (cx + .1345 * np.sin(k), .458, .045 - .1345 * np.cos(k)), .0045, n=4), METAL, leg)
            b.rigid(shell([(.690, .1335, .34), (.706, .1330, .34)], .004, 5), NAVY, leg)
            for h in (.16, .36, .60): b.rigid(tube((cx, h - .015, .045), (cx, h + .015, .045), .098, n=10), STRAP, leg)
        elif kind == 'keeper':  # Shorter, plainer pads
            rows = [[(cx + q * np.sin(k), h, .045 - q * np.cos(k)) for k in np.linspace(-1.15, 1.15, 6)] +
                    [(cx + (q - .026) * np.sin(k), h, .045 - (q - .026) * np.cos(k)) for k in np.linspace(1.15, -1.15, 6)]
                    for h, q in ((.080, .122), (.46, .134), (.50, .146), (.56, .146), (.60, .132), (.665, .120))]
            q, f = loft(rows); b.rigid(centred(q, f, q.mean(0)), WHITE, leg)
            for k in (-.5, 0, .5): b.rigid(tube((cx + .126 * np.sin(k), .10, .045 - .126 * np.cos(k)), (cx + .137 * np.sin(k), .45, .045 - .137 * np.cos(k)), .007, n=4), METAL, leg)

        # Shoe: upper, toe cap and sole
        b.rigid(ellipsoid((cx, .062, .035), (.058, .068, .078), 9 if batter else 7, 6 if batter else 5), WHITE, 'foot' + name)
        b.rigid(ellipsoid((cx, .034, -.055), (.056, .046, .125), 9 if batter else 7, 6 if batter else 5), WHITE, 'foot' + name)
        b.rigid(ellipsoid((cx, .050, -.075), (.040, .040, .050), 7 if batter else 5, 5 if batter else 4), trim, 'foot' + name)
        sole = [[(cx + s * wd, h, z) for s, z, wd in ((-1, .115, .036), (-1, -.03, .058), (-1, -.14, .046), (0, -.185, 0), (1, -.14, .046), (1, -.03, .058), (1, .115, .036))] for h in (-.012, .016)]
        b.rigid(centred(*loft(sole), (cx, 0, -.02)), NAVY, 'foot' + name)

        if batter:
            # Glove, modelled around an upright bat: Y runs up the handle and -X is the bat's face.
            # The palms face each other across the handle, the fingers close on the batter's side, the
            # thumbs and the V they form line up on the outside, and the wrists come in from above.
            hand = 'hand' + name; origin = rest[hand] - np.array([side * WRIST[0], WRIST[1], WRIST[2]])
            X = lambda dx, dy, dz: origin + np.array([side * dx, dy, dz])
            around = lambda r, deg, h: X(r * np.cos(np.radians(deg)), h, r * np.sin(np.radians(deg)))
            b.rigid(ellipsoid(X(.050, .022, -.002), (.024, .056, .044), 9, 7), WHITE, hand)
            for i in range(4):
                h = .034 - i * .0225
                path = [around(.053, 25, h + .006), around(.050, 80, h), around(.047, 135, h - .003), around(.043, 190, h - .003)]
                for j, (u, v) in enumerate(zip(path, path[1:])): b.rigid(tube(u, v, .0135 - j * .0006, n=5), STRAP if j == 0 else WHITE, hand)
                b.rigid(ellipsoid(around(.064, 8, h + .006), (.012, .0095, .018), 5, 4), WHITE, hand)
            thumb = [X(.050, .040, -.034), X(.026, .012, -.050), X(-.006, -.020, -.047)]
            b.rigid(tube(thumb[0], thumb[1], .0175, n=7), WHITE, hand); b.rigid(tube(thumb[1], thumb[2], .0165, .013, n=7), WHITE, hand)
            b.rigid(ellipsoid(X(.012, -.004, -.060), (.016, .022, .009), 7, 5), STRAP, hand)
            b.rigid(ellipsoid(X(*WRIST), (.036, .036, .036), 8, 6), WHITE, hand)
            # The cuff turns with the forearm, so the wrist can bend.
            F = lambda dx: rest[hand] - np.array([side * dx, 0, 0])
            b.rigid(tube(F(.095), F(-.004), .049, .039, 9), WHITE, 'lowerarm' + name)
            b.rigid(tube(F(.072), F(.052), .0495, .048, 9), TRIM, 'lowerarm' + name)
        else:  # Relaxed hand: fingers away from the wrist, palm down, thumb to the front
            hand = 'hand' + name; gloved = kind == 'keeper'; k = 1.45 if gloved else 1.12; tone = WHITE if gloved else SKIN
            X = lambda dx, dy, dz: rest[hand] + np.array([side * dx * k, dy * k, dz * k])
            if not gloved: b.rigid(tube(rest[hand] - np.array([side * .115, 0, 0]), X(.02, 0, 0), .035, .027, 7), SKIN, 'lowerarm' + name)
            else:
                b.rigid(tube(rest[hand] - np.array([side * .10, 0, 0]), X(.01, 0, 0), .050, .042, 7), WHITE, 'lowerarm' + name)
                b.rigid(tube(rest[hand] - np.array([side * .075, 0, 0]), rest[hand] - np.array([side * .055, 0, 0]), .0515, n=7), trim, 'lowerarm' + name)
            b.rigid(ellipsoid(X(.048, -.003, .002), (.050 * k, .019 * k, .040 * k), 7, 5), tone, hand)
            for z in (-.025, -.008, .009, .026):
                b.rigid(tube(X(.080, -.004, z), X(.112, -.012, z), .0095 * k, n=5), tone, hand)
                b.rigid(tube(X(.112, -.012, z), X(.138, -.030, z), .0088 * k, n=5), tone, hand)
            b.rigid(tube(X(.024, -.006, -.030), X(.070, -.022, -.056), .0115 * k, .0095 * k, n=5), tone, hand)
            if gloved: b.rigid(ellipsoid(X(.050, -.018, .0), (.046 * k, .010 * k, .036 * k), 6, 4), trim, hand)

    # ---------- write ----------
    P, C, W = np.array(b.p, np.float32), np.array(b.c, np.float32), np.array(b.w)
    J = np.argsort(-W, axis=1)[:, :4]; V = np.take_along_axis(W, J, 1); V /= V.sum(1, keepdims=True); J[V == 0] = 0
    ibm = np.tile(np.eye(4, dtype=np.float32), (len(BONES), 1, 1))
    for i, n in enumerate(BONES): ibm[i, 3, :3] = -rest[n]
    # Share identical corners. Flat shading is computed on screen, so no normals are stored.
    key = np.hstack([np.round(P, 4), np.round(C, 4), J, np.round(V, 3)]); _, first, index = np.unique(key, axis=0, return_index=True, return_inverse=True)
    P, C, J, V, index = P[first], C[first], J[first], V[first], index.reshape(-1).astype(np.uint16)
    parts = [(P, 5126, 'VEC3', {}), (C, 5126, 'VEC3', {}), (J.astype(np.uint8), 5121, 'VEC4', {}),
             (V.astype(np.float32), 5126, 'VEC4', {}), (index, 5123, 'SCALAR', {}), (ibm, 5126, 'MAT4', {})]
    body, views, acc = b'', [], []
    for a, number, shape, _ in parts:
        body += b'\0' * (-len(body) % 4); raw = a.tobytes()
        views.append({'buffer': 0, 'byteOffset': len(body), 'byteLength': len(raw)}); body += raw
        acc.append({'bufferView': len(acc), 'componentType': number, 'type': shape, 'count': len(a)})
    acc[0].update(min=P.min(0).tolist(), max=P.max(0).tolist()); body += b'\0' * (-len(body) % 4)
    k = len(BONES)
    doc = {'asset': {'version': '2.0', 'generator': 'super-over tools/build_players.py'}, 'scene': 0, 'scenes': [{'nodes': [k, k + 1]}],
           'nodes': [{'name': n, 'translation': rest[n].tolist()} for n in BONES] + [{'name': 'rig', 'children': list(range(k))}, {'name': kind, 'mesh': 0, 'skin': 0}],
           'skins': [{'joints': list(range(k)), 'inverseBindMatrices': 5, 'skeleton': k}],
           'materials': [{'name': 'kit', 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .82}}],
           'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'COLOR_0': 1, 'JOINTS_0': 2, 'WEIGHTS_0': 3}, 'indices': 4, 'material': 0}]}],
           'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(body)}]}
    text = json.dumps(doc, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
    target = os.path.join(OUT, kind + '.glb')
    with open(target, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(body)) + struct.pack('<II', len(text), 0x4E4F534A) + text)
        f.write(struct.pack('<II', len(body), 0x004E4942) + body)
    print(f'{kind}.glb: {len(index) // 3} triangles, {len(P)} vertices, {os.path.getsize(target) / 1024:.0f} kB')


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    for kind in KINDS: main(sys.argv[1], kind)
