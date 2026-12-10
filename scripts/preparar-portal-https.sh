#!/usr/bin/env bash
# Genera un directorio independiente para publicar la vista HTTPS y el portal estático.
set -euo pipefail
umask 077
if [[ $# != 2 ]]; then
  echo "Uso: $0 <SHA de Git> <directorio nuevo>" >&2
  exit 2
fi
repo=$(git rev-parse --show-toplevel)
commit=$(git -C "$repo" rev-parse --verify "$1^{commit}")
mkdir -m 700 -- "$2"
dest=$(realpath -- "$2")
git -C "$repo" archive "$commit" | tar -x -C "$dest"
cd "$dest"
# El SDK descubre los exports del punto de entrada. La implementación y los lockfiles
# permanecen byte por byte como en el commit elegido.
node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const file = 'preview/functions/package.json';
const pkg = JSON.parse(readFileSync(file, 'utf8'));
assert.equal(pkg.main, 'index.mjs');
writeFileSync('preview/functions/portal.mjs', "export { vistaAcademia } from './index.mjs';\n", {flag: 'wx'});
writeFileSync(file, JSON.stringify({...pkg, main: 'portal.mjs'}, null, 2) + '\n');
JS
# Angular usa el Node 24 del proyecto. NODE22_BIN apunta al directorio bin del runtime de Functions.
: "${NODE22_BIN:?Indica el directorio bin de Node 22}"
npm ci --engine-strict --no-audit
npm run build:vista
(
  export PATH="$NODE22_BIN:$PATH"
  cd preview/functions
  npm ci --engine-strict --no-audit
  FUNCTIONS_MANIFEST_OUTPUT_PATH="$dest/manifiesto-https.json" node_modules/.bin/firebase-functions "$PWD"
)
node --input-type=module <<'JS'
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const manifest = JSON.parse(readFileSync('manifiesto-https.json', 'utf8'));
assert.deepEqual(Object.keys(manifest.endpoints), ['vistaAcademia']);
const endpoint = manifest.endpoints.vistaAcademia;
assert.equal(endpoint.entryPoint, 'vistaAcademia');
assert.equal(endpoint.platform, 'gcfv2');
assert.deepEqual(Object.keys(endpoint).filter(key => key.endsWith('Trigger')), ['httpsTrigger']);
assert.ok(!(manifest.requiredAPIs ?? []).some(({api}) => api === 'cloudscheduler.googleapis.com'));
console.log('Manifiesto verificado: vistaAcademia HTTPS, sin disparadores programados ni API de Scheduler.');
JS
echo "Paquete preparado desde $commit"
