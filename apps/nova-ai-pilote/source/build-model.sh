#!/usr/bin/env bash
set -euo pipefail
repo="${1:?Indiquer la copie de travail NovaStudio}"
ref=614faebcdafefe676c527db6db502fc3659b0171
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git -C "$repo" archive "$ref" src | tar -xf - -C "$tmp"
cat > "$tmp/entry.ts" <<'EOT'
export {newProject,validateProject,projectJsonParts} from './src/storage';
export {checkProject} from './src/projectCheck';
EOT
"$repo/node_modules/.bin/esbuild" "$tmp/entry.ts" --bundle --platform=browser --format=esm --minify --outfile="$root/public/studio-model.mjs"
