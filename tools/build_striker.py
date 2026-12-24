#!/usr/bin/env python3
"""Build dist/assets/striker.glb, a dressed and rigged batter.

Usage: python3 tools/build_striker.py "/path/to/Superhero_Male_FullBody.gltf"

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

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist', 'assets', 'striker.glb')
BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head'] + [
    b + s for s in ('_l', '_r') for b in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball')]
BLUE, TRIM, NAVY, SKIN, WHITE, STRAP, METAL, HAIR = (
    0x0862DD, 0x46DAFA, 0x102348, 0xB56843, 0xFFFAF0, 0xD9E5F5, 0x8598AE, 0x291F24)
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


def main(path):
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
    p, t, w = reduce(p, t, w, 3000, detail)
    m = p[t].mean(1); hw = (w[:, col['Head']] + w[:, col['neck_01']])[t].mean(1)
    colour = np.where(hw > .5, SKIN, np.where(np.abs(m[:, 0]) > sleeve, SKIN, BLUE))
    colour = np.where((hw > .5) & (m[:, 1] > 1.7) & (m[:, 2] > .02), HAIR, colour)

    def big(q):  # Enlarge the head about its joint.
        q = np.array(q, float); return rest['Head'] + (q - rest['Head']) * HEAD_SCALE
    up = np.clip((p[:, 1] - 1.56) / .06, 0, 1).reshape(-1, 1) * (w[:, [col['Head']]] + w[:, [col['neck_01']]])
    p = p + (big(p) - p) * up
    b.add(p, t, w, colour)

    H = lambda s: (big(s[0]), s[1])
    # Eyes and brows
    for a in (-1, 1):
        b.rigid(H(ellipsoid((a * .033, 1.697, -.083), (.018, .012, .008), 8, 5)), WHITE, 'Head')
        b.rigid(H(ellipsoid((a * .032, 1.697, -.0905), (.0075, .0095, .004), 7, 5)), HAIR, 'Head')
        b.rigid(H(tube((a * .015, 1.717, -.097), (a * .055, 1.720, -.083), .0045, n=5)), HAIR, 'Head')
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

    # Bands follow the body where two colours meet.
    def band(ring_a, ring_b, colour, mix):
        q, f = loft([ring_a, ring_b], caps=False); q, f = centred(q, f, q.mean(0)); k = np.zeros((len(q), len(BONES)))
        for bone, v in mix.items(): k[:, col[bone]] = v
        b.add(q, f, k, colour)
    ring = lambda c, rx, rz, n=14: [(c[0] + rx * np.cos(k), c[1], c[2] + rz * np.sin(k)) for k in np.arange(n) * 2 * np.pi / n]
    band(ring((0, 1.488, .036), .098, .086), ring((0, 1.525, .034), .074, .070), TRIM, {'spine_03': .6, 'neck_01': .4})
    waist = p[(np.abs(p[:, 1] - .95) < .04) & (np.abs(p[:, 0]) < .3)]; lo, hi = waist.min(0), waist.max(0); mid = (lo + hi) / 2
    size = (hi - lo) / 2 + .006
    band(ring((0, .930, mid[2]), size[0], size[2], 18), ring((0, .970, mid[2]), size[0], size[2], 18), NAVY, {'pelvis': 1})
    for side, name in ((-1, '_l'), (1, '_r')):
        at = lambda px, r: [(side * px, 1.452 + r * np.cos(k), .066 + r * np.sin(k)) for k in np.arange(12) * 2 * np.pi / 12]
        band(at(sleeve - .016, .073), at(sleeve + .014, .071), TRIM, {'upperarm' + name: 1})

        # Batting pad: a curved shell strapped to the shin, with a knee roll.
        leg, cx = 'calf' + name, side * .114
        def shell(y0, y1, r0, r1, thick, span=1.15, n=9):
            rows = []
            for h, r in ((y0, r0), (y1, r1)):
                a = np.linspace(-span, span, n)
                rows.append([(cx + (r + thick) * np.sin(k), h, .04 - (r + thick) * np.cos(k)) for k in a] +
                            [(cx + r * np.sin(k), h, .04 - r * np.cos(k)) for k in a[::-1]])
            q, f = loft(rows); return centred(q, f, q.mean(0))
        b.rigid(shell(.085, .455, .088, .100, .030), WHITE, leg)
        b.rigid(shell(.590, .690, .108, .096, .024, .95), WHITE, leg)
        for h in (.478, .522, .566): b.rigid(ellipsoid((cx, h, -.076), (.100, .026, .040), 9, 5), WHITE, leg)
        for k in (-.62, -.2, .2, .62):
            b.rigid(tube((cx + .119 * np.sin(k), .10, .04 - .119 * np.cos(k)), (cx + .131 * np.sin(k), .448, .04 - .131 * np.cos(k)), .0085, n=5), STRAP, leg)
        b.rigid(shell(.625, .650, .1245, .1225, .004, .5, 5), NAVY, leg)
        for h in (.17, .40): b.rigid(tube((cx, h - .016, .045), (cx, h + .016, .045), .094, n=10), STRAP, leg)

        # Shoe: upper, toe cap and sole
        b.rigid(ellipsoid((cx, .062, .035), (.058, .068, .078), 9, 6), WHITE, 'foot' + name)
        b.rigid(ellipsoid((cx, .034, -.055), (.056, .046, .125), 9, 6), WHITE, 'foot' + name)
        b.rigid(ellipsoid((cx, .050, -.075), (.040, .040, .050), 7, 5), TRIM, 'foot' + name)
        sole = [[(cx + s * wd, h, z) for s, z, wd in ((-1, .115, .036), (-1, -.03, .058), (-1, -.14, .046), (0, -.185, 0), (1, -.14, .046), (1, -.03, .058), (1, .115, .036))] for h in (-.012, .016)]
        b.rigid(centred(*loft(sole), (cx, 0, -.02)), NAVY, 'foot' + name)

        # Glove closed on a handle. The handle runs along Z, .075 past the wrist and .034 below it.
        hand, wx, wy, wz = 'hand' + name, side * .706, 1.456, .065
        X = lambda dx, dy, dz: (wx + side * dx, wy + dy, wz + dz)
        b.rigid(tube(X(-.075, 0, 0), X(.012, .002, 0), .050, .043, 9), WHITE, hand)
        b.rigid(tube(X(-.048, 0, 0), X(-.030, 0, 0), .0515, n=9), TRIM, hand)
        b.rigid(ellipsoid(X(.045, .010, 0), (.050, .024, .050), 9, 6), WHITE, hand)
        for i in range(4):
            z = -.036 + i * .024
            b.rigid(tube(X(.076, .012, z), X(.116, -.014, z), .0135, n=6), STRAP, hand)
            b.rigid(tube(X(.116, -.014, z), X(.104, -.060, z), .0130, n=6), WHITE, hand)
            b.rigid(tube(X(.104, -.060, z), X(.066, -.068, z), .0120, n=6), WHITE, hand)
        b.rigid(tube(X(.030, -.004, -.040), X(.052, -.050, -.050), .0150, n=6), WHITE, hand)
        b.rigid(tube(X(.052, -.050, -.050), X(.088, -.066, -.046), .0135, n=6), WHITE, hand)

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
    for a, kind, shape, _ in parts:
        body += b'\0' * (-len(body) % 4); raw = a.tobytes()
        views.append({'buffer': 0, 'byteOffset': len(body), 'byteLength': len(raw)}); body += raw
        acc.append({'bufferView': len(acc), 'componentType': kind, 'type': shape, 'count': len(a)})
    acc[0].update(min=P.min(0).tolist(), max=P.max(0).tolist()); body += b'\0' * (-len(body) % 4)
    k = len(BONES)
    doc = {'asset': {'version': '2.0', 'generator': 'super-over tools/build_striker.py'}, 'scene': 0, 'scenes': [{'nodes': [k, k + 1]}],
           'nodes': [{'name': n, 'translation': rest[n].tolist()} for n in BONES] + [{'name': 'rig', 'children': list(range(k))}, {'name': 'striker', 'mesh': 0, 'skin': 0}],
           'skins': [{'joints': list(range(k)), 'inverseBindMatrices': 5, 'skeleton': k}],
           'materials': [{'name': 'kit', 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .82}}],
           'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'COLOR_0': 1, 'JOINTS_0': 2, 'WEIGHTS_0': 3}, 'indices': 4, 'material': 0}]}],
           'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(body)}]}
    text = json.dumps(doc, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
    with open(OUT, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(body)) + struct.pack('<II', len(text), 0x4E4F534A) + text)
        f.write(struct.pack('<II', len(body), 0x004E4942) + body)
    print(f'striker.glb: {len(index) // 3} triangles, {len(P)} vertices, {os.path.getsize(OUT) / 1024:.0f} kB')


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
