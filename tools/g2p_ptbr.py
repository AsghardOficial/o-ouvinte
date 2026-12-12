#!/usr/bin/env python3
"""Conversor grafema -> fonema (IPA) do portugues do Brasil, na convencao do espeak-ng `pt-br`
(a mesma com que o modelo de voz Kokoro foi treinado).

Portado para Python das regras do vozz (github.com/Pedro21062014/vozz, Apache-2.0): silabificacao,
acento tonico, nasalizacao, palatalizacao de t/d, vocalizacao do l, r forte, reducao das atonas finais.
Acrescentei um lexico com as palavras da historia do jogo (nomes, acentos abertos/fechados).

Uso:  from g2p_ptbr import fonemizar;  fonemizar('Uma noite, alguma coisa respondeu.')
"""
import re
import unicodedata

FORTES = 'aeoáéóâêôãõà'
FRACAS = 'iu'
FRACAS_ACENT = 'íúï'
VOGAIS = FORTES + FRACAS + FRACAS_ACENT + 'ü'
ACENTO_GRAFICO = 'áéíóúâêô'
TIL = 'ãõ'
DIGRAFOS = ('ch', 'lh', 'nh', 'rr', 'ss')
OBSTRUINTES = 'pbtdkgfvc'
PALATALIZAVEIS = 'cgdt'
RADICAIS_KS = ('taxi', 'fix', 'sex', 'toxic', 'reflex', 'complex', 'anex', 'flux', 'nex', 'paradox', 'ortodox', 'prolix',
               'axiom', 'axil', 'asfixi', 'crucifix', 'toxin', 'elix', 'climax', 'hidrox', 'oxid', 'oxig', 'hexa', 'flex')
EXCECOES_KS = ('sext', 'anexim')
# qu/gu com u pronunciado diante de e/i (palavras que tinham trema)
U_SOA = ('cinquent', 'tranquil', 'consequen', 'frequen', 'aguent', 'linguic', 'pinguim', 'equino', 'eloquen', 'delinquen', 'arguir', 'sequestr')


def e_vogal(c):
    return bool(c) and c in VOGAIS


def e_forte(c):
    return bool(c) and (c in FORTES or c in FRACAS_ACENT)


def e_fraca(c):
    return bool(c) and c in FRACAS


def sem_acento(p):
    return ''.join(ch for ch in unicodedata.normalize('NFD', p) if not unicodedata.combining(ch))


def tem_radical_ks(p):
    plano = sem_acento(p)
    if any(e in plano for e in EXCECOES_KS):
        return False
    return any(r in plano for r in RADICAIS_KS)


def u_pronunciado(p):
    plano = sem_acento(p)
    return any(r in plano for r in U_SOA)


# ---------------------------------------------------------------- 1. segmentacao
def segmentar(p):
    un = []
    u_pron = u_pronunciado(p)
    i = 0
    while i < len(p):
        c = p[i]
        if e_vogal(c):
            un.append(('V', c))
            i += 1
            continue
        if c in 'qg' and i + 1 < len(p) and p[i + 1] == 'u':
            depois = p[i + 2] if i + 2 < len(p) else ''
            if depois and depois in 'ao':
                un.append(('C', 'kw' if c == 'q' else 'gw'))
                i += 2
                continue
            if depois and depois in 'eiéêí':
                un.append(('C', ('kw' if c == 'q' else 'gw') if u_pron else ('qu' if c == 'q' else 'gu')))
                i += 2
                continue
        par = p[i:i + 2]
        if par in DIGRAFOS:
            un.append(('C', par))
            i += 2
            continue
        un.append(('C', c))
        i += 1
    return un


# ---------------------------------------------------------------- 2. silabas
def silabificar(palavra):
    p = palavra.lower()
    un = segmentar(p)
    if not un:
        return []
    nucleos, cons_antes, buf = [], [], []
    acento_palavra = any(c in ACENTO_GRAFICO for c in p)
    i = 0
    while i < len(un):
        tipo, txt = un[i]
        if tipo == 'C':
            buf.append(txt)
            i += 1
            continue
        vogais = [txt]
        cons_antes_v = buf[-1] if buf else ''
        prox = un[i + 1] if i + 1 < len(un) else None
        if prox and prox[0] == 'V':
            pt = prox[1]
            depois = un[i + 2] if i + 2 < len(un) else None
            ditongo_nasal = txt in TIL
            fraca_prox = e_fraca(pt)
            ambas_fracas = e_fraca(txt) and fraca_prox
            prox_prox_vogal = bool(depois) and depois[0] == 'V'
            decrescente = fraca_prox and not (ambas_fracas and prox_prox_vogal)
            prox_forte = (not fraca_prox) and pt not in FRACAS_ACENT
            crescente = (txt == 'i' and prox_forte and acento_palavra and cons_antes_v != ''
                         and cons_antes_v not in PALATALIZAVEIS and pt not in ACENTO_GRAFICO)
            if ditongo_nasal or decrescente or crescente:
                vogais.append(pt)
                i += 1
        nucleos.append(vogais)
        cons_antes.append(buf)
        buf = []
        i += 1
    cons_finais = buf
    if not nucleos:
        return [{'onset': [], 'nucleo': [], 'coda': cons_finais, 'tonica': True}]
    sil = [{'onset': [], 'nucleo': v, 'coda': []} for v in nucleos]
    sil[0]['onset'] = cons_antes[0]
    for s in range(1, len(nucleos)):
        g = cons_antes[s]
        if not g:
            continue
        if len(g) == 1:
            sil[s]['onset'] = [g[0]]
            continue
        ult, penult = g[-1], g[-2]
        if ult in ('l', 'r') and len(penult) == 1 and penult in OBSTRUINTES:
            sil[s - 1]['coda'] = g[:-2]
            sil[s]['onset'] = [penult, ult]
        else:
            sil[s - 1]['coda'] = g[:-1]
            sil[s]['onset'] = [ult]
    sil[-1]['coda'] = cons_finais
    return sil


# ---------------------------------------------------------------- 3. tonica
def acentuar(sil):
    if not sil:
        return -1
    for i, s in enumerate(sil):
        if any(v in ACENTO_GRAFICO for v in s['nucleo']):
            s['tonica'] = True
            return i
    if len(sil) == 1:
        sil[0]['tonica'] = True
        return 0
    ult = sil[-1]
    if any(v in TIL for v in ult['nucleo']):
        ult['tonica'] = True
        return len(sil) - 1
    nuc = ''.join(ult['nucleo'])
    coda = ''.join(ult['coda'])
    term = nuc + coda
    oxitona = (re.fullmatch(r'[rlzxn]', coda) is not None
               or (coda == 's' and len(ult['nucleo']) == 2)
               or (coda == '' and len(ult['nucleo']) == 2 and e_fraca(ult['nucleo'][-1]))
               or (coda == 's' and re.fullmatch(r'is|us', term) is not None)
               or re.fullmatch(r'(om|um)s?', term) is not None
               or (re.fullmatch(r'(i|u)(m|ns)?', term) is not None and re.search(r'm|ns', coda) is not None)
               or (coda == '' and re.search(r'[iu]$', nuc) is not None and len(nuc) == 1))
    forcada = re.fullmatch(r'(em|ens|am|ams)', term) is not None
    if oxitona and not forcada:
        ult['tonica'] = True
        return len(sil) - 1
    sil[-2]['tonica'] = True
    return len(sil) - 2


def acento_secundario(sil, i_ton, palavra):
    if len(sil) < 3 or i_ton <= 0:
        return
    if len(sil) >= 4 and palavra.startswith('sobre'):
        for pos in range(2, i_ton - 1, 2):
            sil[pos]['secundaria'] = True
        return
    sil[0]['secundaria'] = True
    for pos in range(2, i_ton - 1, 2):
        sil[pos]['secundaria'] = True


# ---------------------------------------------------------------- 4. IPA
def nucleo_nasal(v, por_coda):
    if v in 'aáàâã':
        return 'ɐ̃'
    if v in 'eéê':
        return 'eɪ' if por_coda else 'e'
    if v in 'ií':
        return 'i'
    if v in 'oóô':
        return 'o'
    if v == 'õ':
        return 'õ'
    if v in 'uú':
        return 'ũ'
    return v


def vogal_oral(v, tonica, final, pretonica_nasal=False):
    if v == 'a':
        return 'æ' if (final and not tonica) or pretonica_nasal else 'a'
    return {'á': 'a', 'à': 'a', 'â': 'ɐ', 'ã': 'ɐ̃', 'é': 'ɛ', 'ê': 'e', 'i': 'i', 'í': 'i', 'ó': 'ɔ', 'ô': 'o',
            'õ': 'õ', 'u': 'u', 'ú': 'u', 'ü': 'u'}.get(v, {'e': 'y' if final and not tonica else 'e',
                                                            'o': 'ʊ' if final and not tonica else 'o'}.get(v, v))


def offglide(v, nasal, principal=''):
    if v in 'ií':
        return 'ɪ̃' if nasal else 'ɪ'
    if v in 'uú':
        if nasal:
            return 'ʊ̃'
        return 'ʊ' if principal and principal in 'aáàâeéê' else 'w'
    if v == 'o':
        return 'ʊ̃' if nasal else 'w'
    if v == 'e':
        return 'ɪ̃' if nasal else 'ɪ'
    return v


def mapear_nucleo(s, final, por_coda, intervoc=False, pretonica_nasal=False):
    ton = s.get('tonica', False)
    vs = s['nucleo']
    if not vs:
        return ''
    tem_til = any(v in TIL for v in vs)
    nasal = por_coda or intervoc or tem_til
    if len(vs) == 2 and tem_til:
        a, b = vs
        base = nucleo_nasal(a, por_coda)
        if b in 'ou':
            return base + 'ʊ̃'
        if b == 'e':
            return base + ('y' if a == 'ã' else 'j')
        if b == 'i':
            return base + 'ɪ'
        return base + offglide(b, True, a)
    if len(vs) == 1:
        v = vs[0]
        if nasal:
            return nucleo_nasal(v, por_coda)
        return vogal_oral(v, ton, final, pretonica_nasal)
    a, b = vs
    if e_fraca(a) and not e_fraca(b):
        if ton or b in ACENTO_GRAFICO:
            return vogal_oral(a, True, False) + vogal_oral(b, False, final, pretonica_nasal)
        return 'j' + vogal_oral(b, ton, final, pretonica_nasal)
    if a == 'â':
        base = 'æ'
    elif nasal:
        base = nucleo_nasal(a, por_coda)
    else:
        base = vogal_oral(a, ton, False, pretonica_nasal)
    return base + offglide(b, nasal and a != 'â', a)


def nasal_coda(prox):
    c = prox[:1]
    return 'm' if c and c in 'pbm' else 'ŋ'


def mapear_onset(cons, nucleo_ipa, inicio, coda_ant, intervoc, ks):
    out = ''
    v = nucleo_ipa[:1]
    for i, c in enumerate(cons):
        prox_c = cons[i + 1] if i + 1 < len(cons) else None
        prim = i == 0
        brando = bool(v) and v in 'iɪeɛy' and not prox_c
        pal = bool(v) and v in 'iɪy'
        if c == 'ch':
            out += 'ʃ'
        elif c == 'lh':
            out += 'lj'
        elif c == 'nh':
            out += 'ɲ'
        elif c == 'rr':
            out += 'x'
        elif c == 'ss':
            out += 's'
        elif c == 'qu':
            out += 'k'
        elif c == 'gu':
            out += 'ɡ'
        elif c == 'kw':
            out += 'kw'
        elif c == 'gw':
            out += 'ɡw'
        elif c == 'c':
            out += 's' if brando else 'k'
        elif c == 'ç':
            out += 's'
        elif c == 'd':
            out += ('d' if prox_c else 'dʒ') if pal else 'd'
        elif c == 'g':
            out += 'ʒ' if brando else 'ɡ'
        elif c == 'h':
            pass
        elif c == 'j':
            out += 'ʒ'
        elif c == 'q':
            out += 'k'
        elif c == 'r':
            if prim and (inicio or re.search(r'[nlsɾ]$', coda_ant)):
                out += 'x'
            elif prim and coda_ant == '':
                out += 'ɾ'
            else:
                out += 'r'
        elif c == 's':
            out += 'z' if intervoc and prim else 's'
        elif c == 't':
            out += ('t' if prox_c else 'tʃ') if pal else 't'
        elif c == 'x':
            out += 'ks' if ks else 'ʃ'
        elif c == 'y':
            out += 'j'
        else:
            out += c
    return out


def mapear_coda(cons, prox_onset, final, sonorizar, principal, ks):
    out = ''
    for i, c in enumerate(cons):
        ult = i == len(cons) - 1
        seg = cons[i + 1] if i + 1 < len(cons) else (prox_onset[:1] if ult else '')
        if c in ('m', 'n'):
            out += nasal_coda(seg)
        elif c == 'r':
            out += 'r' if final and ult else 'ɾə'
        elif c == 'l':
            if final and ult:
                out += 'l' if principal in 'oóô' else ('w' if principal in 'uú' else 'ʊ')
            else:
                out += 'ʊ' if principal and principal in 'aáàâeéê' else 'w'
        elif c in ('s', 'ss'):
            if final and ult:
                out += 'z' if sonorizar else 's'
            else:
                out += 'z' if seg and seg in 'bdgjlmnrvzç' else 's'
        elif c == 'z':
            out += ('z' if sonorizar else 's') if final and ult else 'z'
        elif c == 'x':
            out += 'ks' if (final and ult) or ks else 's'
        elif c == 'c':
            out += 'k'
        elif c == 'ç':
            out += 's'
        elif c == 'd':
            out += 'dʒ'
        elif c == 't':
            out += 'tʃ'
        elif c == 'ch':
            out += 'ʃ'
        elif c == 'g':
            out += 'ɡ'
        else:
            out += c
    return out


def palavra_ipa(palavra, prox_inicial=''):
    p = palavra.lower().replace('ü', 'u')
    if not p:
        return ''
    sil = silabificar(p)
    if not sil:
        return ''
    i_ton = acentuar(sil)
    acento_secundario(sil, i_ton, p)
    sonorizar = bool(prox_inicial) and (e_vogal(prox_inicial) or prox_inicial in 'bdgjlmnrvz')
    prefixo_ex = len(p) > 2 and p[0] == 'e' and p[1] == 'x' and e_vogal(p[2])
    ks = tem_radical_ks(p)
    out = ''
    coda_ant = ''
    for s, cur in enumerate(sil):
        prox = sil[s + 1] if s + 1 < len(sil) else None
        final = s == len(sil) - 1
        am_final = final and len(cur['nucleo']) == 1 and cur['nucleo'][0] in 'aáàã' and cur['coda'] == ['m']
        por_coda = bool(cur['coda']) and cur['coda'][0] in ('m', 'n')
        prox_nh = bool(prox) and prox['onset'] == ['nh']
        v_at = cur['nucleo'][0] if cur['nucleo'] else ''
        contato = (not por_coda and not cur['coda'] and bool(prox) and len(prox['onset']) == 1
                   and prox['onset'][0] in ('m', 'n', 'nh') and len(cur['nucleo']) == 1)
        a_acent = bool(v_at) and v_at in 'aáàâã'
        e_u = bool(v_at) and v_at in 'uú'
        intervoc = contato and ((a_acent or e_u) if prox_nh else (cur.get('tonica', False) and a_acent))
        pret_nasal = contato and a_acent and not cur.get('tonica', False) and not prox_nh
        coda_so_s = len(cur['coda']) == 1 and cur['coda'][0] in ('s', 'ss')
        nuc = 'ɐ̃ʊ̃' if am_final else mapear_nucleo(cur, final and (not cur['coda'] or coda_so_s), por_coda, intervoc, pret_nasal)
        intervocalico = s > 0 and not sil[s - 1]['coda']
        principal = cur['nucleo'][-1] if cur['nucleo'] else ''
        onset = ['z'] + cur['onset'][1:] if (prefixo_ex and s == 1 and cur['onset'][:1] == ['x']) else cur['onset']
        on = mapear_onset(onset, nuc, s == 0, coda_ant, intervocalico, ks)
        cd = '' if am_final else mapear_coda(cur['coda'], ''.join(prox['onset']) if prox else '', final, sonorizar, principal, ks)
        coda_ant = cd
        marca = 'ˈ' if cur.get('tonica') else ('ˌ' if cur.get('secundaria') else '')
        out += on + marca + nuc + cd
    return limpar(out)


def limpar(ipa):
    ipa = unicodedata.normalize('NFD', ipa)
    ipa = ipa.replace('g', 'ɡ')
    ipa = re.sub('ˈ{2,}', 'ˈ', ipa)
    ipa = re.sub('̃{2,}', '̃', ipa)
    ipa = ipa.replace('ss', 's').replace('zs', 's')
    ipa = re.sub(r'ˈol$', 'ˈɔl', ipa)
    return ipa.strip()


# ---------------------------------------------------------------- lexico
CLITICOS = {
    'a': 'a', 'as': 'as', 'o': 'ʊ', 'os': 'ʊs', 'um': 'ũŋ', 'uns': 'ũŋs', 'uma': 'umæ', 'umas': 'umæs',
    'de': 'dʒy', 'do': 'dʊ', 'da': 'da', 'dos': 'dʊs', 'das': 'das', 'em': 'eɪŋ', 'no': 'nʊ', 'na': 'na',
    'nos': 'nʊs', 'nas': 'nas', 'num': 'nũŋ', 'numa': 'numæ', 'por': 'por', 'pelo': 'pelʊ', 'pela': 'pelæ',
    'pelos': 'pelʊs', 'pelas': 'pelæs', 'ao': 'aʊ', 'aos': 'aʊs', 'à': 'a', 'às': 'as', 'e': 'i', 'ou': 'oʊ',
    'que': 'ky', 'se': 'sy', 'me': 'my', 'te': 'tʃy', 'lhe': 'ʎy', 'vos': 'vus', 'com': 'koŋ', 'sem': 'seɪŋ',
    'para': 'paɾæ', 'pra': 'pra', 'é': 'ɛ',
}
LEXICO = {
    'não': 'nˈɐ̃ʊ̃', 'sim': 'sˈiŋ', 'também': 'tɐ̃mbˈeɪŋ', 'então': 'eɪŋtˈɐ̃ʊ̃', 'muito': 'mwˈiŋtʊ',
    'muita': 'mwˈiŋtæ', 'bem': 'bˈeɪŋ', 'tem': 'tˈeɪŋ', 'vem': 'vˈeɪŋ', 'são': 'sˈɐ̃ʊ̃', 'estão': 'estˈɐ̃ʊ̃',
    'está': 'estˈa', 'estou': 'estˈow', 'ser': 'sˈer', 'ter': 'tˈer', 'ver': 'vˈer', 'hoje': 'ˈoʒy',
    'ontem': 'ˈoŋteɪŋ', 'agora': 'ˌaɡˈɔɾæ', 'depois': 'depˈoɪs', 'antes': 'ˈɐ̃ŋtʃys', 'sempre': 'sˈeɪmpry',
    'nunca': 'nˈũŋkæ', 'ainda': 'ˌaˈiŋdæ', 'aqui': 'akˈi', 'ali': 'alˈi', 'lá': 'lˈa', 'já': 'ʒˈa',
    'só': 'sˈɔ', 'até': 'atˈɛ', 'mais': 'mˈaɪs', 'mas': 'mˈas', 'onde': 'ˈoŋdʒy', 'quando': 'kwˈɐ̃ŋdʊ',
    'como': 'kˈomʊ', 'porque': 'pˈoɾəky', 'quem': 'kˈeɪŋ', 'todo': 'tˈodʊ', 'toda': 'tˈodæ',
    'todos': 'tˈodʊs', 'outro': 'ˈowtrʊ', 'outra': 'ˈowtræ', 'mesmo': 'mˈezmʊ', 'cada': 'kˈadæ',
    'algum': 'aʊɡˈũŋ', 'alguma': 'ˌaʊɡˈumæ', 'nada': 'nˈadæ', 'tudo': 'tˈudʊ', 'ele': 'ˈely', 'ela': 'ˈɛlæ',
    'eles': 'ˈelys', 'eu': 'ˈeʊ', 'nós': 'nˈɔs', 'você': 'vosˈe', 'vocês': 'vosˈes', 'isso': 'ˈisʊ',
    'isto': 'ˈistʊ', 'esse': 'ˈesy', 'essa': 'ˈɛsæ', 'este': 'ˈestʃy', 'esta': 'ˈɛstæ', 'meu': 'mˈeʊ',
    'minha': 'mˈiɲæ', 'seu': 'sˈeʊ', 'sua': 'sˈuæ', 'nosso': 'nˈɔsʊ', 'nossa': 'nˈɔsæ', 'bom': 'bˈoŋ',
    'boa': 'bˈoæ', 'dia': 'dʒˈiæ', 'noite': 'nˈoɪtʃy', 'noites': 'nˈoɪtʃys', 'tarde': 'tˈaɾədʒy', 'ano': 'ˈɐ̃nʊ',
    'anos': 'ˈɐ̃nʊs', 'vez': 'vˈes', 'coisa': 'kˈoɪzæ', 'coisas': 'kˈoɪzæs', 'história': 'ˌistˈɔɾjæ',
    'novo': 'nˈovʊ', 'nova': 'nˈɔvæ', 'corpo': 'kˈoɾəpʊ', 'morte': 'mˈɔɾətʃy', 'melhor': 'meljˈɔr',
    'mãe': 'mˈɐ̃y', 'irmão': 'iɾəmˈɐ̃ʊ̃', 'coração': 'kˌoɾasˈɐ̃ʊ̃', 'água': 'ˈaɡwæ', 'velho': 'vˈɛljʊ',
    'olho': 'ˈoljʊ', 'olhos': 'ˈɔljʊs', 'porta': 'pˈɔɾətæ', 'portas': 'pˈɔɾətæs', 'pé': 'pˈɛ',
    # palavras da historia
    'moura': 'mˈoʊɾæ', 'helena': 'elˈenæ', 'clara': 'klˈaɾæ', 'artur': 'aɾətˈur', 'davi': 'davˈi',
    'acácias': 'akˈasjæs', 'janelas': 'ʒænˈɛlæs', 'acesas': 'asˈezæs', 'acesa': 'asˈezæ', 'aceso': 'asˈezʊ',
    'casa': 'kˈazæ', 'rua': 'xˈuæ', 'família': 'famˈiljæ', 'grande': 'ɡrˈɐ̃ŋdʒy', 'vivia': 'vivˈiæ',
    'pequena': 'pekˈenæ', 'porão': 'poɾˈɐ̃ʊ̃', 'chiado': 'ʃiˈadʊ', 'vozes': 'vˈɔzys', 'voz': 'vˈɔs',
    'respondeu': 'xespoŋdˈeʊ', 'ouvia': 'oʊvˈiæ', 'regras': 'xˈɛɡræs', 'escurecer': 'eskuɾesˈer',
    'ninguém': 'niŋɡˈeɪŋ', 'encontrado': 'eɪŋkoŋtrˈadʊ', 'aposta': 'apˈɔstæ', 'voltou': 'voʊtˈow',
    'poste': 'pˈɔstʃy', 'clarear': 'klaɾeˈar', 'palavra': 'palˈavræ', 'polícia': 'polˈisjæ',
    'acharam': 'aʃˈaɾɐ̃ʊ̃', 'parede': 'paɾˈedʒy', 'quebrada': 'kebɾˈadæ', 'bilhetes': 'biljˈetʃys',
    'semana': 'semˈɐ̃næ', 'rádio': 'xˈadʒjʊ', 'ligou': 'liɡˈow', 'sozinho': 'sozˈiɲʊ', 'melodia': 'melodʒˈiæ',
    'música': 'mˈuzikæ', 'caixinha': 'kaɪʃˈiɲæ', 'continua': 'koŋtʃinˈuæ', 'silêncio': 'silˈeɪŋsjʊ',
    'escutando': 'eskutˈɐ̃ŋdʊ', 'escuta': 'eskˈutæ', 'escutar': 'eskutˈar', 'radioamador': 'xˌadʒjoamadˈor',
    'passava': 'pasˈavæ', 'procurando': 'pɾokuɾˈɐ̃ŋdʊ', 'meio': 'mˈeɪʊ', 'aprendia': 'apɾeɪŋdʒˈiæ',
    'imitava': 'imitˈavæ', 'criou': 'kɾiˈow', 'fala': 'fˈalæ', 'mora': 'mˈɔɾæ', 'dentro': 'dˈeɪŋtrʊ',
    'abandonada': 'abɐ̃ŋdonˈadæ', 'sumiu': 'sumˈiʊ', 'chia': 'ʃˈiæ', 'mão': 'mˈɐ̃ʊ̃', 'odeia': 'odˈeɪæ',
    'pilhas': 'pˈiljæs', 'entender': 'eɪŋteɪŋdˈer', 'tijolos': 'tʃiʒˈɔlʊs', 'barulho': 'baɾˈuljʊ',
    'esconda': 'eskˈoŋdæ', 'diga': 'dʒˈiɡæ', 'chuva': 'ʃˈuvæ', 'portão': 'poɾətˈɐ̃ʊ̃',
    'acorrentado': 'akoxeɪŋtˈadʊ', 'galpão': 'ɡaʊpˈɐ̃ʊ̃', 'fundos': 'fˈũŋdʊs', 'ferramenta': 'fexæmˈeɪŋtæ',
    'ouvinte': 'oʊvˈiŋtʃy', 'saiu': 'saˈiʊ', 'funciona': 'fũŋsjˈonæ', 'vivo': 'vˈivʊ', 'caldeira': 'kaʊdˈeɪɾæ',
    'choro': 'ʃˈoɾʊ', 'abafado': 'abafˈadʊ', 'lado': 'lˈadʊ', 'saíram': 'saˈiɾɐ̃ʊ̃', 'fica': 'fˈikæ',
    'atravessaram': 'atɾavesˈaɾɐ̃ʊ̃', 'aperta': 'apˈɛɾətæ', 'volta': 'vˈɔʊtæ', 'perto': 'pˈɛɾətʊ',
    'fora': 'fˈɔɾæ', 'bateu': 'batˈeʊ', 'frente': 'fɾˈeɪŋtʃy', 'atrás': 'atɾˈas', 'quebrar': 'kebɾˈar',
    'vier': 'viˈer', 'precisa': 'pɾesˈizæ', 'vezes': 'vˈezys', 'dele': 'dˈely', 'dela': 'dˈɛlæ',
    'desde': 'dˈezdʒy', 'dizem': 'dʒˈizeɪŋ', 'entrou': 'eɪŋtɾˈow', 'nem': 'nˈeɪŋ', 'manhã': 'mɐ̃ɲˈɐ̃',
    'entrou': 'eɪŋtɾˈow', 'polícia': 'polˈisjæ', 'quietinho': 'kjetʃˈiɲʊ', 'estátua': 'estˈatwæ',
    'escrevia': 'eskɾevˈiæ', 'falar': 'falˈar', 'moço': 'mˈosʊ', 'armário': 'aɾəmˈaɾjʊ', 'ouvir': 'oʊvˈir',
    'estalos': 'estˈalʊs', 'enxerga': 'eɪŋʃˈɛɾəɡæ', 'grite': 'ɡɾˈitʃy', 'nesta': 'nˈɛstæ', 'mano': 'mˈɐ̃nʊ',
    'achar': 'aʃˈar', 'tô': 'tˈo', 'passou': 'pasˈow', 'três': 'trˈes', 'achou': 'aʃˈow', 'corram': 'kˈoxɐ̃ʊ̃',
    'corte': 'kˈɔɾətʃy', 'corrente': 'koxˈeɪŋtʃy', 'rápido': 'xˈapidʊ', 'corra': 'kˈoxæ', 'sair': 'saˈir',
    'janela': 'ʒænˈɛlæ', 'lanterna': 'lɐ̃ŋtˈɛɾənæ', 'bicicleta': 'bisiklˈɛtæ', 'descoberto': 'deskobˈɛɾətʊ',
    'suporta': 'supˈɔɾətæ', 'esquece': 'eskˈɛsy', 'resto': 'xˈɛstʊ', 'qualquer': 'kwaʊkˈɛr', 'emparedou': 'eɪŋpaɾedˈow',
    'tijolo': 'tʃiʒˈolʊ', 'caída': 'kaˈidæ', 'cortada': 'koɾətˈadæ', 'amigos': 'amˈiɡʊs',
    'emparedei': 'eɪŋpaɾedˈeɪ', 'passagem': 'pasˈaʒeɪŋ', 'alguém': 'aʊɡˈeɪŋ', 'ler': 'lˈer',
    'aprende': 'apɾˈeɪŋdʒy', 'alto': 'ˈaʊtʊ', 'rápido': 'xˈapidʊ', 'chega': 'ʃˈeɡæ', 'deixa': 'dˈeɪʃæ',
    'confuso': 'koŋfˈuzʊ', 'parado': 'paɾˈadʊ', 'quisesse': 'kizˈesy', 'veio': 'vˈeɪʊ', 'diário': 'dʒiˈaɾjʊ',
    'maio': 'mˈaɪʊ', 'mil': 'mˈiʊ', 'novecentos': 'nˌɔvesˈeɪŋtʊs', 'oitenta': 'oɪtˈeɪŋtæ', 'sete': 'sˈɛtʃy',
    'escutei': 'eskutˈeɪ', 'repetida': 'xepetʃˈidæ', 'segundo': 'seɡˈũŋdʊ', 'atrasada': 'atɾazˈadæ',
    'responde': 'xespˈoŋdʒy', 'diz': 'dʒˈis', 'chiou': 'ʃiˈow', 'desenho': 'dezˈeɲʊ', 'comprida': 'koŋpɾˈidæ',
    'orelhas': 'oɾˈeljæs', 'enormes': 'enˈɔɾəmys', 'embaixo': 'eɪŋbˈaɪʃʊ', 'escrito': 'eskɾˈitʊ',
    'torto': 'tˈoɾətʊ', 'dorme': 'dˈɔɾəmy', 'cera': 'sˈeɾæ', 'giz': 'ʒˈis', 'figura': 'fiɡˈuɾæ',
    'geladeira': 'ʒeladˈeɪɾæ', 'escreva': 'eskɾˈevæ', 'fique': 'fˈiky', 'caderno': 'kadˈɛɾənʊ',
    'carta': 'kˈaɾətæ', 'rasgada': 'xazɡˈadæ', 'recado': 'xekˈadʊ', 'pregado': 'pɾeɡˈadʊ',
    'casinha': 'kazˈiɲæ', 'cachorro': 'kaʃˈoxʊ', 'lugar': 'luɡˈar', 'apertou': 'apeɾətˈow',
}


def resolver(palavra, prox_inicial):
    if palavra in LEXICO:
        return LEXICO[palavra]
    if palavra in CLITICOS:
        return CLITICOS[palavra]
    return palavra_ipa(palavra, prox_inicial)


PONT = re.compile(r'^[;:,.!?—…"«»“”()]+$')


def normalizar(t):
    t = t.replace('...', '…').replace('–', '—').replace(' - ', ' — ')
    t = re.sub(r'\[|\]', '', t)
    t = t.replace('“', '"').replace('”', '"').replace('«', '"').replace('»', '"')
    return t.lower()


def fonemizar(texto, extra=None):
    t = normalizar(texto)
    toks = re.findall(r"[\w'-]+|[;:,.!?—…\"()]|\s+", t)
    palavras = [x for x in toks if re.search(r'[^\W\d_]', x)]
    partes, idx = [], 0
    for ti, tk in enumerate(toks):
        seguinte = next((x for x in toks[ti + 1:] if not x.isspace()), '')
        if tk.isspace():
            if partes and partes[-1] != ' ':
                partes.append(' ')
            continue
        if PONT.match(tk):
            while partes and partes[-1] == ' ':
                partes.pop()
            partes.extend([tk, ' '])
            continue
        prox = palavras[idx + 1] if idx + 1 < len(palavras) else ''
        idx += 1
        b = tk.strip("'-")
        if not b:
            continue
        if extra and b in extra:
            partes.append(extra[b])
            continue
        if '-' in b:
            partes.append(' '.join(resolver(w, '') for w in b.split('-') if w))
            continue
        partes.append(resolver(b, '' if PONT.match(seguinte or '.') else prox[:1]))
    s = ''.join(partes)
    s = re.sub(r'\s{2,}', ' ', s)
    s = re.sub(r'\s+([;:,.!?…])', r'\1', s)
    return unicodedata.normalize('NFD', s.strip())


if __name__ == '__main__':
    import sys
    for linha in sys.argv[1:]:
        print(fonemizar(linha))
