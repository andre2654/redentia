import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parse, stringify } from 'devalue'
import type { TesePayload, TeseStudyVM } from '../app/types/tese.ts'
import type { EventoAgenda, PaginaMes } from '../app/utils/agendaDividendos.ts'
import { compactarAgenda, compactarTese, expandirAgenda, expandirTese } from '../app/utils/estadoTeseAgenda.ts'

test('agenda preserva avisos, links, valores, datas a confirmar e ordem após a hidratação', () => {
  const eventos = Array.from({ length: 50 }, (_, i): EventoAgenda => ({
    ticker: 'ABCD3', nome: 'Empresa', classe: 'acao', tipo: 'JCP',
    valor: 'R$ 0,0123', rate: 0.012345, pagamento: '2026-12-10', pagamentoTexto: '10 dez 2026',
    dataCom: i ? '2026-10-01' : null, dataComTexto: i ? '1 out 2026' : 'A confirmar',
    dataEx: null, dataExTexto: 'A confirmar', href: i ? '/dividendos/ABCD3' : null,
  }))
  const pagina: PaginaMes = {
    slug: 'dezembro-2026', path: '/dividendos/agenda/dezembro-2026', titulo: 'Pagamentos', description: 'Avisos',
    nome: 'dezembro', nomeTitulo: 'Dezembro', ano: 2026, lead: '', hoje: '2026-12-01',
    dias: [{ data: '2026-12-10', titulo: '10 dez', eventos }], total: 50,
    contagens: { acao: 50, fii: 0, bdr: 0, outro: 0 }, nota: '', fonte: '', outros: [],
    faq: [{ q: 'Quando?', a: 'A confirmar' }], destaques: eventos.slice(0, 2), exemplo: eventos[0]!,
  }
  const estado = stringify(compactarAgenda(pagina))
  assert.ok(estado.length < stringify(pagina).length / 2)
  assert.deepEqual(expandirAgenda(parse(estado)), pagina)
})

const tese: TesePayload = {
  slug: 'bancos', title: 'Bancos',
  hero: {
    cat: '', titlePre: 'Bancos', titleHi: '', titlePost: '', subtitle: '', image: null,
    convBadge: null, sinceBadge: null, ativosBadge: '', revalBadge: null,
  },
  seo: { title: 'Bancos', description: '', image: null, datePublished: null, dateModified: null, wordCount: null },
  editorial: null, numbers: null, evalSection: null, drivers: null, report: null, diary: null, studiesCount: 0,
}

function estudo(id: number): TeseStudyVM {
  return {
    id, dateBadge: 'Hoje', isToday: id === 0, conv: null, title: 'Título', summary: 'Resumo', rowDate: '1 dez',
    decisions: [{ tag: 'Convicção', variant: 'green', txt: 'Mantida' }],
    sources: [{ title: 'Documento', url: null, meta: '' }, { title: 'Aviso', url: '/aviso', meta: 'B3' }],
    assets: Array.from({ length: 5 }, (_, i) => ({
      ticker: 'ABCD' + i, name: 'Banco', assessment: 'Acompanhar', decision: 'Mantém', variant: 'blue', why: 'Motivo',
    })),
  }
}

test('tese mantém o diário inteiro e os dados do leitor, inclusive estudos antigos', () => {
  const studies = Array.from({ length: 40 }, (_, i) => estudo(i))
  const pagina = { ...tese, studiesCount: studies.length, diary: { studies, metaLine: '', moreLabel: 'Anteriores' } }
  const estado = stringify(compactarTese(pagina))
  assert.ok(estado.length < stringify(pagina).length)
  assert.deepEqual(expandirTese(parse(estado)), pagina)
})

test('tese preserva seções ausentes e campos opcionais diferentes entre estudos', () => {
  const antigo = estudo(1)
  delete antigo.assets
  antigo.sources = []
  const diary = { studies: [{ ...estudo(0), tag: null }, antigo], metaLine: '', moreLabel: null }
  for (const pagina of [tese, { ...tese, diary }]) {
    assert.deepEqual(expandirTese(parse(stringify(compactarTese(pagina)))), pagina)
  }
})
