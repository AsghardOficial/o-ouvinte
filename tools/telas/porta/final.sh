#!/bin/sh
# uso: sh final.sh <pasta de trabalho>   (desenha as tres imagens da tela de carregar)
D=$(cd "$(dirname "$0")" && pwd); cd "$1"; export PORTA="$PWD/"; rm -f _final.log
B="blender -b -t ${N:-4} -P $D/cena.py -- nuc=${N:-4} larg=1920 lim=.012"
$B am=170 ele=b borda=.50,.84,0,.94 saida=f_b 2>&1 | grep "rror\|PRONTO" >> _final.log
$B am=170 ele=a borda=.50,.84,0,.94 saida=f_a 2>&1 | grep "rror\|PRONTO" >> _final.log
$B am=170 ele=0 saida=f_base 2>&1 | grep "rror\|PRONTO" >> _final.log
echo FIM >> _final.log
