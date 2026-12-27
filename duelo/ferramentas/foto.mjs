// node foto.mjs URL saida.png LARGURA ALTURA  -> abre a pagina, espera window.PRONTO e fotografa
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , url, saida, w = 1600, h = 900] = process.argv;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
let erros = 0;
p.on('console', m => { if ((['error', 'warning'].includes(m.type()) || m.text().startsWith('info')) && erros++ < 24) !m.text().includes('GL Driver Message') && console.log(m.type(), m.text().slice(0, 1500)); });
let falhou; const quebra = new Promise(r => { falhou = r; });
p.on('pageerror', e => { console.log('ERRO', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')); setTimeout(falhou, 800); });
await p.goto(url);
await Promise.race([quebra, p.waitForFunction('window.PRONTO', null, { timeout: +(process.env.LIMITE || 55) * 1000 - 3000 }).catch(e => console.log(e.message))]);
await p.screenshot({ path: saida });
await b.close();
