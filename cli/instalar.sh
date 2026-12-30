#!/bin/sh
# Instala el comando "icegloo" (Termux o Linux). Vuelve a ejecutarlo para actualizar.
set -e
command -v node >/dev/null || { echo "Falta Node.js. En Termux: pkg install nodejs-lts"; exit 1; }
BIN="${PREFIX:-$HOME/.local}/bin"
mkdir -p "$BIN"
curl -fsSL https://raw.githubusercontent.com/luisjadiel446-pk/icegGoo/main/cli/icegloo.mjs -o "$BIN/icegloo.tmp"
mv "$BIN/icegloo.tmp" "$BIN/icegloo"
chmod +x "$BIN/icegloo"
command -v termux-fix-shebang >/dev/null && termux-fix-shebang "$BIN/icegloo" || true
echo "Listo. Escribe: icegloo"
