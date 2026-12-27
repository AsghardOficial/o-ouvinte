// Lista de cenarios e atos do filme, na ordem.
import { Lago } from './cenarios/lago.js';
import { Bambu } from './cenarios/bambu.js';
import { Papel } from './cenarios/papel.js';
import { Torre } from './cenarios/torre.js';
import { Tempestade } from './cenarios/tempestade.js';
import { Eclipse } from './cenarios/eclipse.js';
import { teste } from './atos/teste.js';
import { prologo } from './atos/prologo.js';
import { primeiroToque } from './atos/lago.js';
import { bambuzal } from './atos/bambuzal.js';
import { paginaEmBranco } from './atos/papel.js';
import { torre } from './atos/torre.js';
import { tempestade } from './atos/tempestade.js';
import { mare } from './atos/eclipse.js';
import { pontoFinal, epilogo } from './atos/final.js';
import { capa } from './atos/capa.js';
export const CENARIOS = { lago: Lago, bambu: Bambu, papel: Papel, torre: Torre, tempestade: Tempestade, eclipse: Eclipse };
export const MAPA = { prologo, primeiro: primeiroToque, bambuzal, papel: paginaEmBranco, torre, tempestade, mare, final: pontoFinal, epilogo: () => epilogo(56), capa, teste, tbambu: () => teste('bambu'), tpapel: () => teste('papel'), tlago: () => teste('lago'), ttorre: () => teste('torre'), ttempestade: () => teste('tempestade'), teclipse: () => teste('eclipse') };
epilogo.resta = true;       // o epilogo completa exatamente 10 minutos
export const ATOS = [prologo, primeiroToque, bambuzal, paginaEmBranco, torre, tempestade, mare, pontoFinal, epilogo];
export const CAPA = capa;    // cena da tela inicial: fora da conta dos 10 minutos
