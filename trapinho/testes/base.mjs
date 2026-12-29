// carrega os modulos do jogo no Node (sem navegador) para testar a fisica
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url)), F = path.join(aqui, '..', 'fontes');
export function carrega(lista, extra = '', exporta = '') {
  const cod = lista.map(n => fs.readFileSync(path.join(F, n), 'utf8').replace(/^'use strict';/, '')).join('\n');
  return new Function('"use strict"; const _desc=new Set(); const _sons=[];\n' + extra + '\n' + cod + `\nreturn { _desc,_sons,avanca, ${exporta} };`)();
}
let ok = 0, ruim = 0;
export function confere(nome, passou, info = '') { if (passou) { ok++; console.log('  ok   ' + nome + (info !== '' ? '  [' + info + ']' : '')); } else { ruim++; console.log('  RUIM ' + nome + '  [' + info + ']'); } }
export function fim() { console.log(`\n${ok} certos, ${ruim} errados`); process.exit(ruim ? 1 : 0); }
