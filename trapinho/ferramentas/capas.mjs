// Fotografa cada mapa em acao para as miniaturas do menu "Mapas".
// Uso: python3 montar.py && node ferramentas/capas.mjs && python3 montar.py
// Precisa do Playwright (navegador sem janela) e do Python com Pillow.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/')('playwright'), AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.join(AQUI, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'capas-'));
// o que acontece em cada mapa antes da foto: [codigo, quadros, codigo, quadros...]
const CENA = {
  oficina: ['bonecos[0].gesto="acena";bonecos[0].tGesto=200;poeItem("ursinho",300,150)', 50],
  lavanderia: ['mudaDeLugar(bonecos[0].corpo(),247,100,0,0)', 470],
  cozinha: ['tocaMaquina(226,157,true);tocaMaquina(286,157,true)', 330],
  banheiro: ['tocaMaquina(146,72,true);mudaDeLugar(bonecos[0].corpo(),410,100,0,0)', 60],
  aquario: ['', 150],
  fabrica: ['tocaMaquina(442,112,true)', 110],
  vulcao: ['bonecos[0].susto=200;tocaMaquina(240,47,true)', 62],
  tempestade: ['', 24, 'caiRaio(112)', 5],
  geladeira: ['', 60],
  parquinho: ['', 90],
  lua: ['tocaMaquina(424,152,true)', 34],
  pinball: ['', 32],
  folha: ['bonecos[0].gesto="viva";bonecos[0].tGesto=200', 40],
};
let h = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'); const k = h.lastIndexOf('})();'); h = h.slice(0, k) + ';window.__e=s=>eval(s);\n' + h.slice(k); fs.writeFileSync(path.join(TMP, 'jogo.html'), h);
const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await (await nav.newContext({ viewport: { width: 1000, height: 520 }, deviceScaleFactor: 1 })).newPage(), e = s => pg.evaluate(s => window.__e(s), s);
await pg.goto('file://' + path.join(TMP, 'jogo.html')); await pg.waitForTimeout(700); await pg.evaluate(() => document.getElementById('jogar').click()); await pg.waitForTimeout(500);
await e("cfg.viu=true;ui.raiz.style.display='none';tMapa=-99;0"); const ids = (await e('MAPAS.filter(m=>!m.mini).map(m=>m.id).join()')).split(',');
for (const id of ids) {
  await e(`semear(7);abreMapa('${id}',{});tMapa=-99;0`); const c = CENA[id] || ['', 60];
  for (let i = 0; i < c.length; i += 2) await e(`${c[i] || '0'};for(let i=0;i<${c[i + 1]};i++){umQuadro();if(i%3===0)desenhaQuadro()};0`);
  const r = await e('cam.baixo=cam.cima=cam.esq=cam.dir=0;cam.tz=cam.z=2;cam.tx=cam.x=W/2;cam.ty=cam.y=H/2;desenhaQuadro();[...paraTela(0,0),...paraTela(W,H)]');
  await pg.waitForTimeout(40); await pg.screenshot({ path: path.join(TMP, id + '.png'), clip: { x: r[0], y: r[1], width: r[2] - r[0], height: r[3] - r[1] } });
}
await nav.close();
execFileSync('python3', ['-c', `
import sys, io, base64
from PIL import Image
tmp, sai, ids = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
L = []
for i in ids:
    im = Image.open(f'{tmp}/{i}.png').convert('RGB'); w, h = im.size; alvo = 240 / 104
    if w / h < alvo: c = int(w / alvo); im = im.crop((0, h - c, w, h))
    im = im.resize((240, 104), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=72, method=6); L.append(f"  {i}: 'data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}',")
open(sai, 'w').write('/* 15z_capas: miniaturas dos mapas (arquivo gerado por ferramentas/capas.mjs; nao edite aqui) */\\nconst CAPAS = {\\n' + '\\n'.join(L) + '\\n};\\n')
`, TMP, path.join(RAIZ, 'fontes', '15z_capas.js'), ids.join()], { stdio: 'inherit' });
if (process.env.GUARDA) fs.cpSync(TMP, process.env.GUARDA, { recursive: true }); fs.rmSync(TMP, { recursive: true }); console.log('miniaturas prontas:', ids.length);
