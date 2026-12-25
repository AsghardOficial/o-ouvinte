#!/bin/bash
# gira.sh <cena.py> chave=valor... : roda uma cena no Blender (o desenhista as vezes cai ao comecar: tenta de novo)
# precisa de MH_DADOS (pasta data do MakeHuman) e SAIDA (pasta das imagens)
A="$(cd "$(dirname "$0")" && pwd)"; C=$1; shift
for i in 1 2 3 4; do O=$(timeout ${T:-560} blender -b -P "$A/$C" -- "$@" 2>&1 | grep -v "^Fra\|^Blender\|^$\|Saved\|Read" | tail -12); echo "$O" | grep -q "crash.txt" || break; echo "caiu, de novo"; done; echo "$O"
