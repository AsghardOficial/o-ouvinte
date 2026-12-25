// fotos dos cabelos para a loja: __ids (lista), salva em fotos_loja/ver
const G = await ev(() => globalThis.__ids || []); const R = [];
if (!await ev(() => !!window.CB)) { const c = fsx.readFileSync('tools/loja/cabine.js', 'utf8'); await (new Function('ev', 'return (async () => {' + c + '})()'))(ev); }
const cab = { cab0: [28, 6], cab1: [38, 8], cab2: [28, 4], cab3: [30, 5], cab4: [42, 4], cab5: [30, 6], cab6: [24, 5], cab7: [36, 5], cab8: [48, 4], cab9: [128, 6], cab10: [30, 6], cab11: [48, 8], cab12: [30, 4], cab13: [34, 6], cab14: [28, 6], cab15: [48, 8], cab16: [28, 5], cab17: [46, 16], cab18: [54, 8], cab19: [66, 5], cab20: [30, 4], cab21: [36, 5], cab22: [26, 5], cab23: [30, 4], cab24: [28, 5], cab25: [24, 4], cab26: [40, 6], cab27: [132, 8], cab28: [28, 5], cab29: [36, 5], cab30: [30, 6] };
const rec = { cab4: 0.70, cab8: 0.68, cab10: 0.52, cab20: 0.72, cab25: 0.55, cab27: 0.70, cab29: 0.72, cab23: 0.92 };
for (const id of G) {
  const u = await ev(async ([id, g, a, r]) => { CB.limpa(); const it = J.peca('cabelo', id); if (it.id !== id) throw new Error('sem ' + id); const m = it.para === 'm';
    await CB.boneco(Object.assign({ cabelo: id, roupa: 'roupa8', corCabelo: 0x54381f }, m ? { forma: { xm: 100 } } : {}), { manequim: true, busto: true });
    const de = q => q.material.map && q.material.map.userData && q.material.map.userData.nome === 'fios' && !q.isSkinnedMesh;
    return CB.foto({ alvo: [0, 1.60, -0.01], raio: 0.24, giro: g, alt: a, foco: de, pontos: [[0, 1.488, 0.09]], margem: [0.06, 0.06, 0.16, 0.06], minimo: 0.155, ...(r ? { recorte: r, margem: [0.07, 0, 0, 0] } : {}) }); }, [id, cab[id][0], cab[id][1], rec[id] || 0]);
  fsx.writeFileSync('./fotos_loja/ver/' + id + '.png', Buffer.from(u.split(',')[1], 'base64')); R.push(id);
}
return R.join(' ');
