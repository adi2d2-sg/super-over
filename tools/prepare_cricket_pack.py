#!/usr/bin/env python3
"""Prepare the CC0 "Low Poly Cricket Model Pack" (NRG Studios) for Super Over.

Usage: python3 tools/prepare_cricket_pack.py /path/to/Cricket

Writes bat.glb, stump.glb, bails.glb and ball.glb into dist/assets/. Requires Pillow.
The output is committed, so playing and testing never run this.

Changes made to the pack files:
- Textures are scaled down. The props are small on screen and the originals are 1024 px.
- The bat uses the pack's pale bat_7 texture and the stumps use the cream stump_2 texture,
  which stand out against the pitch better than the textures embedded in the pack's glTF files.
- The ball ships as one half. A mirrored copy is added to complete the sphere.
- The game draws one bar across the stumps, so two bails are placed end to end to fill it.
"""
import io, json, os, struct, sys
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist', 'assets')


def read(path):
    data = open(path, 'rb').read()
    size = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20 + size])
    start = 20 + size + 8
    return doc, data[start:start + struct.unpack_from('<I', data, 20 + size)[0]]


def write(name, doc, chunks):
    """chunks holds the bytes of each bufferView, in order."""
    body = b''
    for view, chunk in zip(doc['bufferViews'], chunks):
        body += b'\0' * (-len(body) % 4)
        view['byteOffset'], view['byteLength'] = len(body), len(chunk)
        body += chunk
    body += b'\0' * (-len(body) % 4)
    doc['buffers'] = [{'byteLength': len(body)}]
    text = json.dumps(doc, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    path = os.path.join(OUT, name)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(body)))
        f.write(struct.pack('<II', len(text), 0x4E4F534A) + text)
        f.write(struct.pack('<II', len(body), 0x004E4942) + body)
    print(f'{name}: {os.path.getsize(path) / 1024:.0f} kB')


def load(path, texture_size, texture=None):
    doc, body = read(path)
    chunks = [body[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in doc['bufferViews']]
    for image in doc.get('images', []):
        picture = Image.open(texture or io.BytesIO(chunks[image['bufferView']]))
        picture = picture.convert('RGBA' if 'A' in picture.mode or 'transparency' in picture.info else 'RGB')
        picture.thumbnail((texture_size, texture_size), Image.LANCZOS)
        packed = io.BytesIO()
        picture.save(packed, 'PNG', optimize=True)
        chunks[image['bufferView']] = packed.getvalue()
        image['mimeType'] = 'image/png'
    for node in doc['nodes']:
        node.pop('translation', None)
    return doc, chunks


def main(pack):
    source, textures = os.path.join(pack, 'models', 'cricket_glTF'), os.path.join(pack, 'textures')
    os.makedirs(OUT, exist_ok=True)
    write('bat.glb', *load(os.path.join(source, 'cricket_bat.glb'), 512, os.path.join(textures, 'bat_7.png')))
    write('stump.glb', *load(os.path.join(source, 'cricket_stump.glb'), 256, os.path.join(textures, 'stump_2.png')))

    doc, chunks = load(os.path.join(source, 'cricket_bail.glb'), 256)
    mesh = doc['nodes'][0]['mesh']
    accessor = doc['accessors'][doc['meshes'][mesh]['primitives'][0]['attributes']['POSITION']]
    half = (accessor['max'][0] - accessor['min'][0]) / 2
    doc['nodes'] = [{'name': 'bails', 'children': [1, 2]},
                    {'name': 'bail-off', 'mesh': mesh, 'translation': [-half, 0, 0]},
                    {'name': 'bail-leg', 'mesh': mesh, 'translation': [half, 0, 0]}]
    doc['scenes'][0]['nodes'] = [0]
    write('bails.glb', doc, chunks)

    doc, chunks = load(os.path.join(source, 'cricket_ball_red.glb'), 256)
    mesh = doc['nodes'][0]['mesh']
    doc['nodes'] = [{'name': 'ball', 'children': [1, 2]},
                    {'name': 'ball-half', 'mesh': mesh},
                    {'name': 'ball-mirror', 'mesh': mesh, 'scale': [-1, 1, 1]}]
    doc['scenes'][0]['nodes'] = [0]
    write('ball.glb', doc, chunks)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
