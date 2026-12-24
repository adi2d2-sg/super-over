#!/bin/sh
# Rebuilds dist/three-addons.js: the glTF loader and SkeletonUtils from Three.js,
# bundled to run against the global THREE that dist/three.min.js provides.
#
# Usage: tools/build-three-addons.sh /path/to/three.js-checkout
# The checkout must be the same release as dist/three.min.js (currently r160).
# Requires esbuild on PATH. The output is committed, so players and tests never run this.
set -eu
THREE_SRC=${1:?path to a three.js checkout at the matching release}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
printf 'module.exports=globalThis.THREE\n' > "$WORK/three-global.cjs"
cat > "$WORK/entry.js" <<JS
import {GLTFLoader} from '$THREE_SRC/examples/jsm/loaders/GLTFLoader.js'
import * as SkeletonUtils from '$THREE_SRC/examples/jsm/utils/SkeletonUtils.js'
THREE.GLTFLoader=GLTFLoader
THREE.SkeletonUtils=SkeletonUtils
JS
esbuild "$WORK/entry.js" --bundle --format=iife --minify --alias:three="$WORK/three-global.cjs" \
 --banner:js='/* Three.js r160 add-ons: GLTFLoader, SkeletonUtils. Copyright 2010-2023 Three.js Authors. SPDX-License-Identifier: MIT. Built by tools/build-three-addons.sh */' \
 --outfile="$ROOT/dist/three-addons.js"
