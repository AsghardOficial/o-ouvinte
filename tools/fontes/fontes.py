#!/usr/bin/env python3
"""Fontes das telas: corta cada uma so com as letras do portugues e embute no index.html (bloco <style id="fontes5">).
uso: python3 tools/fontes/fontes.py <pasta com os pacotes @fontsource>   (todas sao de licenca livre, OFL)"""
import base64, glob, io, sys, re
from fontTools import subset
from fontTools.ttLib import TTFont
BASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,;:!?\'"()[]/+-=*&%#@<>_|°ºª“”‘’…–—•·×÷←→↑↓✓ÀÁÂÃÄÇÈÉÊËÌÍÎÏÒÓÔÕÖÙÚÛÜÑàáâãäçèéêëìíîïòóôõöùúûüñ'
LISTA = [  # familia no jogo, pacote, peso, estilo, letras
    ('Cormorant SC', 'cormorant-sc', '700', 'normal', BASE),
    ('Cormorant Garamond', 'cormorant-garamond', '600', 'italic', BASE),
]
def alinhados(f): # os numeros antigos (que descem da linha) viram os alinhados, que se leem melhor: 'GL6Y4'
    if 'GSUB' not in f: return
    g = f['GSUB'].table; troca = {}
    for r in g.FeatureList.FeatureRecord:
        if r.FeatureTag == 'lnum':
            for i in r.Feature.LookupListIndex:
                for st in g.LookupList.Lookup[i].SubTable: troca.update(getattr(st, 'mapping', None) or getattr(getattr(st, 'ExtSubTable', None), 'mapping', {}))
    for t in f['cmap'].tables:
        for c, n in list(t.cmap.items()):
            if 48 <= c <= 57 and n in troca: t.cmap[c] = troca[n]
def corta(pac, peso, estilo, letras, pasta):
    a = [x for x in glob.glob('%s/%s/files/*-latin-%s-%s.woff2' % (pasta, pac, peso, estilo)) if '-ext-' not in x][0]
    op = subset.Options(); op.flavor = 'woff2'; op.layout_features = ['kern', 'liga', 'lnum', 'pnum', 'mark', 'mkmk', 'ccmp', 'locl']; op.hinting = False; op.desubroutinize = True; op.notdef_outline = True; op.name_IDs = [1, 2]; op.drop_tables += ['DSIG']
    f = subset.load_font(a, op); s = subset.Subsetter(op); s.populate(text=letras); s.subset(f); alinhados(f); b = io.BytesIO(); f.flavor = 'woff2'; f.save(b); return b.getvalue()
def bloco(pasta, lista=LISTA):
    css = ''; tot = 0
    for fam, pac, peso, est, letras in lista:
        b = corta(pac, peso, est, letras, pasta); tot += len(b); print('%-22s %s %-7s %6.1f KB' % (fam, peso, est, len(b) / 1024))
        css += "@font-face{font-family:'%s';font-style:%s;font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}\n" % (fam, est, peso, base64.b64encode(b).decode())
    print('total %.1f KB' % (tot / 1024)); return css
if __name__ == '__main__':
    css = '<style id="fontes5">\n' + bloco(sys.argv[1]) + '</style>\n'; A = 'index.html'; s = open(A, encoding='utf-8').read()
    if '<style id="fontes5">' in s: s = re.sub(r'<style id="fontes5">.*?</style>\n', lambda m: css, s, count=1, flags=re.S)
    else: i = s.index('<style>'); s = s[:i] + css + s[i:]
    open(A, 'w', encoding='utf-8').write(s)
