#!/usr/bin/env bash
# Renderiza, mixa e monta o MP4 de uma historia.  ferramentas/montar.sh 01-gravidade /pasta/de/trabalho
set -euo pipefail
cd "$(dirname "$0")/.."; H=$1; P=$2; mkdir -p "$P/quadros"
# 1) lista dos planos com o instante de cada golpe; 2) quadros e som ao mesmo tempo; 3) MP4
node ferramentas/renderizar.mjs "$H" --saida "$P/quadros" --planos "historias/$H/planos.json"
python3 ferramentas/mixar.py "$H" --saida "$P/audio.wav" & SOM=$!
node ferramentas/renderizar.mjs "$H" --saida "$P/quadros" --continua
wait $SOM
ffmpeg -v error -y -framerate 30 -i "$P/quadros/q_%05d.jpg" -i "$P/audio.wav" -vf "hqdn3d=1:1:2:2,scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset faster -crf "${CRF:-24}" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -aac_coder fast -b:a 256k -shortest -movflags +faststart "$P/$H.mp4"
echo "pronto: $P/$H.mp4"
