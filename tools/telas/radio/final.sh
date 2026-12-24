D=$(cd "$(dirname "$0")" && pwd); cd "$1"; export RADIO="$PWD/"; rm -f _final.log
B="blender -b -t 3 -P $D/cena.py -- nuc=3 lim=.008"
$B larg=1920 am=120 ele=b borda=.640,.985,0,1 saida=f_b 2>&1 | grep "rror\|PRONTO" >> _final.log
$B larg=1920 am=120 ele=a borda=.640,.985,0,1 saida=f_a 2>&1 | grep "rror\|PRONTO" >> _final.log
$B larg=3840 am=90 ele=0 borda=.150,.550,.372,.552 saida=f_dial 2>&1 | grep "rror\|PRONTO" >> _final.log
$B larg=1920 am=200 ele=0 saida=f_base 2>&1 | grep "rror\|PRONTO" >> _final.log
echo FIM >> _final.log
