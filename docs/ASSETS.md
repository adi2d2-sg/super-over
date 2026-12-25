# 3D models

Super Over builds every player, prop and stand in code. Models are optional replacements for
those code-built pieces. The code-built piece stays in the scene as the animated stand-in, so
poses, replays, scoring and tests behave the same with or without a model.

## Adding a model

1. Export the model as binary glTF (`.glb`) with textures embedded and place it in `dist/assets/`.
2. Add an entry to `dist/assets/manifest.json`.
3. Add a line to `dist/assets/credits.txt`.
4. Serve `dist/` locally and check the prop in both camera views and for a left-handed batter.

```json
{
  "bat":   {"file": "cricket.glb", "node": "Bat"},
  "stump": {"file": "cricket.glb", "node": "Stump"},
  "ball":  {"file": "ball.glb", "rotation": [0, 1.57, 0], "scale": 1.05, "position": [0, 0, 0]}
}
```

| Field | Meaning |
|---|---|
| `file` | File name inside `dist/assets/`. Several entries can share one file. It downloads once. |
| `node` | Optional. Name of one object inside the file. Omit to use the whole scene. |
| `rotation` | Optional. Radians around x, y, z, applied before fitting. Use it to stand the model the same way up as the stand-in. |
| `fit` | Optional. `"box"` fills the stand-in's height, width and depth exactly. Omit to match the longest side and keep the model's proportions. |
| `scale` | Optional. Multiplier on the automatic fit. |
| `position` | Optional. Offset in game units after centring. |

The model is scaled so its longest side equals the longest side of the stand-in, then centred on
it. One game unit is about one metre, but props are drawn larger and chunkier than life so they
read at phone size, so the stand-in decides the size. Real-scale stumps and bats look thin from
the bowler's end. `"fit": "box"` gives a model the stand-in's exact silhouette.

Slots available now: `bat`, `stump`, `bail`, `ball`. All four use the CC0 Low Poly Cricket Model
Pack, prepared by `tools/prepare_cricket_pack.py`. The pack's pitch is not used: it is a real-scale
25 m strip with its own crease markings, and the game's creases sit about 21 units apart. A slot is created in `dist/game.js` with
`dress(standIn, 'name')`.

An empty manifest costs one small request. `three-addons.js` (the glTF loader, about 15 kB
compressed) is downloaded only when the manifest lists something. A missing or broken file
leaves the code-built piece on screen.

## Skinned players

`striker` in the manifest is a rigged body rather than a prop. `poseBody` in `dist/game.js` reads
the code-built striker's joints every frame, plants the feet, closes both hands on the bat and adds
hip and spine movement. The code-built striker still runs underneath, so timing, replays and scoring
are unchanged. Remove the manifest line to return to it.

The runners reuse `striker`. `fielder` dresses the bowler and nine fielders, and `keeper` and `umpire`
have their own files. `poseFigure` drives all of them from their code-built joints. Skin tones are
set per player when the model loads.

`tools/build_players.py` makes all four files from the CC0 Quaternius body. Their bones have no rest rotation
and face -Z.

### Shots

The full swipe map is in [SHOTS.md](SHOTS.md). `pickShot` in `dist/game.js` chooses the shot from the swipe direction, height, length and footwork.
`shotPoses` holds its contact, mid-swing and finish, written for a right-hander and mirrored for a
left-hander. `SWING` and `DWELL` set how long the camera stays on the batter before it follows the
ball. Shots are presentation only: the score is settled before the swing is drawn.

## Budget

Baseline device: Nothing Phone (3a) Lite, Dimensity 7300 Pro with a Mali-G615 MC2 GPU and a
1080 x 2392 display. The renderer already caps pixel ratio at 1.6.

Release 42 measured in a portrait viewport draws about 140 calls and 272,000 triangles per
frame. Roughly 250,000 of those are the instanced crowd, which is a single call. A code-built
striker is about 4,400 triangles across ten meshes. The limits below keep models close to that
baseline. Confirm them on the phone, in portrait, under floodlights with a full field.

| Item | Limit |
|---|---|
| Triangles added by all models in view | 60,000 |
| Draw calls per frame | 150, no higher than today |
| Striker, bowler | 8,000 triangles, two draw calls each |
| Fielders, keeper, officials | 3,500 triangles, one draw call each |
| Prop (bat, ball, stump) | 1,500 triangles each |
| Texture | 1024 x 1024, one per model, embedded |
| All models together | 4 MB download |

Fifteen characters share the field: striker, two runners, eleven fielders and an umpire.

## Look

The game is flat-shaded with solid vertex colours. Prefer low-poly models with flat or palette
colouring. Avoid photographic textures, and keep faces generic.

## Rebuilding the loader

`dist/three-addons.js` is built from the Three.js release that matches `dist/three.min.js`
(r160) by `tools/build-three-addons.sh`. It is committed, so playing and testing need no build
step. r160 is the last Three.js release with a non-module build. Moving past it means loading
Three.js as an ES module.
