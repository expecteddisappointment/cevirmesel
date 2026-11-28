#!/usr/bin/env bash
# prototip/index.html dosyasından GitHub Pages sayfasını (docs/index.html) üretir.
# prototip/index.html <html>/<head>/<body> içermez (Claude Artifact formatı);
# bu betik onu tam bir HTML belgesine sarar.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p docs
{
cat <<'EOF'
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
EOF
cat prototip/index.html
printf '\n</html>\n'
} > docs/index.html
touch docs/.nojekyll
echo "docs/index.html güncellendi."
