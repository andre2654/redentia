/**
 * A /busca redesenhada (02/11/2026): só busca, com o chat no painel. Cada
 * caso trava uma regra: a ordem dos resultados (quem vale mais vem antes na
 * mesma faixa), o teclado dando a volta na lista, as recentes sem repetir e
 * sem link para fora, e o ?chat=1 abrindo o painel (anônimo vai pro login com
 * a pergunta guardada).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compararCasados, faixaDoCasamento, normBusca, rotuloDoTipo, umaLinhaPorEmpresa } from '../app/utils/buscaRanking.ts'
import type { Casado } from '../app/utils/buscaRanking.ts'
import { acaoDoLinkDeChat, proximoIndice } from '../app/utils/buscaTeclado.ts'
import { adicionarRecente, lerRecentes } from '../app/utils/buscaRecentes.ts'
import type { BuscaRecente } from '../app/utils/buscaRecentes.ts'
import {
  assuntosDaPergunta, classeDoTicker, diaRelativo, forcaDoCasamento, indiceDePaginas, linhaDosPrecosDaBusca,
  paginasQueCasam, pareceUmaPergunta, prefixosParecidos,
} from '../app/utils/buscaPaginas.ts'
import { montarPrevia, paginasDoAtivo } from '../app/utils/buscaPrevia.ts'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('faixa do casamento: ticker exato, prefixo do ticker, nome, e nada', () => {
  assert.equal(faixaDoCasamento('petr4', 'PETR4', 'Petrobras'), 0)
  assert.equal(faixaDoCasamento('petr', 'PETR4', 'Petrobras'), 1)
  assert.equal(faixaDoCasamento('petro', 'PRIO3', 'Petrorio'), 2)
  assert.equal(faixaDoCasamento('34', 'AAPL34', 'Apple'), 3)
  assert.equal(faixaDoCasamento('petro', 'OXY', 'Occidental Petroleum'), 4)
  assert.equal(faixaDoCasamento('petro', 'E1CO34', 'Ecopetrol'), 5)
  assert.equal(faixaDoCasamento('itau', 'ITUB4', 'Itaú Unibanco'), 2) // sem acento casa com acento
  assert.equal(faixaDoCasamento('xkzqw', 'PETR4', 'Petrobras'), -1)
  assert.equal(faixaDoCasamento('', 'PETR4', 'Petrobras'), -1)
  assert.equal(normBusca('Ação Ônibus'), 'acao onibus')
})

test('mesma faixa: quem vale mais na bolsa primeiro; sem valor, alfabético', () => {
  const c = (ticker: string, faixa: number, cap: number | null): Casado<string> => ({ item: ticker, ticker, faixa, cap })
  const lista = [c('E1CO34', 5, 10), c('PRIO3', 2, 60), c('PETR3', 1, 700), c('PETR4', 1, 726), c('RECV3', 2, 5), c('ZZZZ3', 2, null), c('AAAA3', 2, null)]
  assert.deepEqual(lista.sort(compararCasados).map((x) => x.item), ['PETR4', 'PETR3', 'PRIO3', 'RECV3', 'AAAA3', 'ZZZZ3', 'E1CO34'])
})

test('rótulo do tipo e uma linha por empresa nas maiores', () => {
  assert.equal(rotuloDoTipo('STOCK'), 'Ação')
  assert.equal(rotuloDoTipo('REIT'), 'FII')
  assert.equal(rotuloDoTipo('US_ETF'), 'ETF EUA')
  assert.equal(rotuloDoTipo('???'), '')
  const maiores = umaLinhaPorEmpresa([{ ticker: 'PETR4' }, { ticker: 'PETR3' }, { ticker: 'ITUB4' }, { ticker: 'VALE3' }], 2)
  assert.deepEqual(maiores.map((a) => a.ticker), ['PETR4', 'ITUB4'])
})

test('setas: começam do topo ou do fim e dão a volta', () => {
  assert.equal(proximoIndice(-1, 5, 1), 0)
  assert.equal(proximoIndice(-1, 5, -1), 4)
  assert.equal(proximoIndice(2, 5, 1), 3)
  assert.equal(proximoIndice(4, 5, 1), 0)
  assert.equal(proximoIndice(0, 5, -1), 4)
  assert.equal(proximoIndice(9, 5, 1), 0) // lista encolheu enquanto digitava
  assert.equal(proximoIndice(0, 0, 1), -1)
})

test('?chat=1: anônimo vai pro login com a pergunta; logado abre o painel e limpa a URL', () => {
  assert.deepEqual(acaoDoLinkDeChat({ q: 'petr' }, '/busca?q=petr', false), { tipo: 'nenhuma' })
  assert.deepEqual(
    acaoDoLinkDeChat({ chat: '1', q: 'Novo aporte' }, '/busca?chat=1&q=Novo%20aporte', false),
    { tipo: 'login', para: '/login?redirect=%2Fbusca%3Fchat%3D1%26q%3DNovo%2520aporte' },
  )
  assert.deepEqual(
    acaoDoLinkDeChat({ chat: '1', q: '  Rebalancear carteira ', tipo: 'acoes' }, '/busca?chat=1&q=x', true),
    { tipo: 'abrir', pergunta: 'Rebalancear carteira', query: { tipo: 'acoes' } },
  )
  assert.deepEqual(acaoDoLinkDeChat({ chat: '1' }, '/busca?chat=1', true), { tipo: 'abrir', pergunta: '', query: {} })
})

test('recentes: a última na frente, sem repetir, no máximo seis', () => {
  const r = (id: string): BuscaRecente => ({ id, tipo: 'ativo', titulo: id, sub: '', href: `/asset/${id}` })
  let lista: BuscaRecente[] = []
  for (const id of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) lista = adicionarRecente(lista, r(id))
  assert.deepEqual(lista.map((x) => x.id), ['G', 'F', 'E', 'D', 'C', 'B'])
  lista = adicionarRecente(lista, r('D'))
  assert.deepEqual(lista.map((x) => x.id), ['D', 'G', 'F', 'E', 'C', 'B'])
})

test('recentes guardadas: formato errado some e link para fora não entra', () => {
  assert.deepEqual(lerRecentes(null), [])
  assert.deepEqual(lerRecentes('{quebrado'), [])
  assert.deepEqual(lerRecentes('{"a":1}'), [])
  const guardado = JSON.stringify([
    { id: 'ativo:PETR4', tipo: 'ativo', titulo: 'PETR4', sub: 'Petrobras', href: '/asset/PETR4', ticker: 'PETR4' },
    { id: 'x', tipo: 'ativo', titulo: 'x', sub: '', href: 'https://golpe.example' },
    { id: 'y', tipo: 'ativo', titulo: 'y', sub: '', href: '//golpe.example' },
    { id: 'z', tipo: 'outro', titulo: 'z', sub: '', href: '/z' },
    { id: 'ativo:PETR4', tipo: 'ativo', titulo: 'PETR4', sub: '', href: '/asset/PETR4' },
    { id: 'tese:a', tipo: 'tese', titulo: 'A tese', href: '/tese/a' },
  ])
  assert.deepEqual(lerRecentes(guardado), [
    { id: 'ativo:PETR4', tipo: 'ativo', titulo: 'PETR4', sub: 'Petrobras', href: '/asset/PETR4', ticker: 'PETR4' },
    { id: 'tese:a', tipo: 'tese', titulo: 'A tese', sub: '', href: '/tese/a' },
  ])
})

test('a página da busca não monta mais o chat e segue noindex', () => {
  const pagina = ler('app/pages/busca.vue')
  assert.ok(!/<BuscaChatView|<BuscaHistoryDrawer/.test(pagina), 'o chat saiu da página: vive no painel')
  assert.match(pagina, /useChatPainel\(\)/)
  assert.match(pagina, /robots:\s*'noindex, follow'/)
  // CVM: a copy da busca não manda comprar nem vender (o aviso do pé diz que não recomenda)
  const arquivos = ['BuscaCampo', 'BuscaLista', 'BuscaLinha', 'BuscaVazio', 'BuscaPrevia', 'BuscaSemResultado', 'BuscaPerguntaCartao']
  const copy = [pagina, ...arquivos.map((a) => ler(`app/components/busca/${a}.vue`))].join('\n')
  const limpa = copy.replace(/<!--[\s\S]*?-->|\/\/.*$/gm, '').replace(/não recomenda compra ou venda/g, '')
  assert.ok(!/\b(compre|venda|comprar|vender)\b/i.test(limpa))
  // sem travessão em texto de interface
  assert.ok(!/—/.test(copy.replace(/<!--[\s\S]*?-->|\/\/.*$|\/\*[\s\S]*?\*\//gm, '')))
})

test('Y1Busca: a pergunta passa pelos portões do painel e não é respondida na busca', () => {
  const pagina = ler('app/pages/busca.vue')
  assert.match(pagina, /painel\.perguntar\(p\)/)
  assert.ok(!/\$fetch\(['"`]\/api\/chat/.test(pagina), 'a busca não chama o chat por conta própria')
  assert.match(pagina, /definePageMeta\(\{ azul: true, conversaPropria: true \}\)/)
  // o portão da carteira: a pergunta da carteira só para quem assina
  assert.match(pagina, /perfil\.value === 'assinante'/)
})

test('índice de páginas: cada palavra começa uma palavra do título ou das chaves', () => {
  const indice = indiceDePaginas()
  const hrefs = indice.map((p) => p.href)
  assert.equal(new Set(hrefs).size, hrefs.length, 'sem página repetida')
  for (const h of ['/calculadora/preco-teto', '/calculadora/juros-compostos', '/ranking/mais-baratas-bazin', '/rankings', '/guias', '/dividendos/agenda']) {
    assert.ok(hrefs.includes(h), h)
  }
  assert.ok(indice.every((p) => p.href.startsWith('/') && !p.href.startsWith('//')))
  // 'petr' não acha página nenhuma pelo meio de uma palavra nem pelo apoio
  assert.deepEqual(paginasQueCasam('petr', indice), [])
  assert.equal(paginasQueCasam('preco teto', indice)[0]!.href, '/calculadora/preco-teto')
  assert.equal(paginasQueCasam('juros', indice)[0]!.href, '/calculadora/juros-compostos')
  assert.ok(paginasQueCasam('bazin', indice).some((p) => p.href === '/ranking/mais-baratas-bazin'))
  // a simulação pede conta
  assert.ok(!paginasQueCasam('simulacao', indice, false).some((p) => p.href === '/simulacao'))
  assert.equal(forcaDoCasamento('juros', { titulo: 'Juros compostos' }), 0)
  assert.equal(forcaDoCasamento('dividendos', { titulo: 'Agenda', kw: 'proventos dividendos' }), 1)
  assert.equal(forcaDoCasamento('di', { titulo: 'Agenda', kw: 'dividendos' }), -1) // chave só com 3 letras ou mais
})

test('pergunta ou busca: o que vira pergunta à Aportou', () => {
  for (const t of ['quando a petrobras paga dividendos', 'Quanto rende 1000 reais?', 'por que a bolsa caiu', 'vale a pena PETR4', 'o que é JCP']) {
    assert.ok(pareceUmaPergunta(t), t)
  }
  for (const t of ['petr', 'PETR4', 'preço teto', 'juros compostos', 'banco do brasil', '']) {
    assert.ok(!pareceUmaPergunta(t), t)
  }
  assert.deepEqual(assuntosDaPergunta('Quando a Petrobras paga dividendos?'), ['petrobras', 'dividendos'])
})

test('parecidos: o prefixo encurta e larga os dígitos do fim', () => {
  assert.deepEqual(prefixosParecidos('xpto11'), ['xpto', 'xpt', 'xp'])
  assert.deepEqual(prefixosParecidos('ab'), [])
  assert.deepEqual(prefixosParecidos('VALE'), ['val', 'va'])
})

test('classe pelo ticker, dia relativo e a linha dos preços', () => {
  assert.equal(classeDoTicker('PETR3', 'STOCK'), 'Ação ordinária, com voto')
  assert.equal(classeDoTicker('PETR4', 'STOCK'), 'Ação preferencial')
  assert.equal(classeDoTicker('TAEE11', 'STOCK'), 'Unit')
  assert.equal(classeDoTicker('HGLG11', 'REIT'), 'Fundo imobiliário')
  const agora = Date.parse('2026-12-04T15:00:00-03:00') // sexta
  assert.equal(diaRelativo(agora - 3600e3, agora), 'hoje')
  assert.equal(diaRelativo(Date.parse('2026-12-03T10:00:00-03:00'), agora), 'ontem')
  assert.equal(diaRelativo(Date.parse('2026-12-01T10:00:00-03:00'), agora), 'na terça')
  assert.equal(diaRelativo(Date.parse('2026-11-29T10:00:00-03:00'), agora), 'no domingo')
  assert.equal(diaRelativo(Date.parse('2026-11-21T10:00:00-03:00'), agora), 'em 21/11')
  assert.equal(diaRelativo(undefined, agora), null)
  assert.equal(linhaDosPrecosDaBusca('2026-12-04'), 'Preços do pregão de sexta, 04/12/2026.')
  assert.equal(linhaDosPrecosDaBusca('lixo'), null)
})

test('recentes guardam página e pergunta, com a hora', () => {
  const guardado = JSON.stringify([
    { id: 'pagina:/calculadora/preco-teto', tipo: 'pagina', titulo: 'Preço teto', sub: 'x', href: '/calculadora/preco-teto', icone: 'calc', em: 1 },
    { id: 'pergunta:oi', tipo: 'pergunta', titulo: 'oi?', sub: '', href: '/busca', icone: 'nao<valido>', em: 'ontem' },
  ])
  assert.deepEqual(lerRecentes(guardado), [
    { id: 'pagina:/calculadora/preco-teto', tipo: 'pagina', titulo: 'Preço teto', sub: 'x', href: '/calculadora/preco-teto', icone: 'calc', em: 1 },
    { id: 'pergunta:oi', tipo: 'pergunta', titulo: 'oi?', sub: '', href: '/busca' },
  ])
})

test('prévia: Bazin, renda de 12 meses e próximo provento pela conta das páginas', () => {
  const hoje = '2026-12-04'
  const precos = Array.from({ length: 30 }, (_, i) => ({ market_price: 30 + i, price_at: `2026-${String(1 + Math.floor(i / 3)).padStart(2, '0')}-${String(1 + (i % 3) * 9).padStart(2, '0')}` }))
  const proventos = [
    { ex_date: '2026-03-02', payment_date: '2026-03-20', rate: '1.20', label: 'Dividendo' },
    { ex_date: '2026-08-02', payment_date: '2026-08-20', rate: '1.80', label: 'JCP' },
    { ex_date: '2026-11-25', payment_date: '2026-12-21', rate: '0.6741', label: 'Dividendo' },
  ]
  const p = montarPrevia({
    perfil: { ticker: 'PETR4', name: 'PETROBRAS   PN      N2', type: 'STOCK', currency: 'BRL', market_price: 41.78, change_percent: 0.94, price_date: hoje } as never,
    precos,
    overview: null,
    proventos,
    hoje,
  })
  assert.equal(p.nome, 'Petrobras')
  assert.equal(p.precoFmt, 'R$ 41,78')
  assert.equal(p.quando, 'hoje')
  assert.equal(p.renda12, 'R$ 3,67')
  assert.deepEqual(p.proximo, { valor: 'R$ 0,6741', dia: '21/12' })
  // Bazin: 3,6741 ÷ 6% = 61,24; a cotação 31,8% abaixo
  assert.deepEqual(p.teto, { valor: 'R$ 61,24', distancia: '31,8% abaixo', abaixo: true })
  assert.ok(p.linha && p.linha.d.startsWith('M0.0,') && p.linha.area.endsWith('Z'))
  const paginas = paginasDoAtivo('PETR4', 'STOCK', p)
  assert.deepEqual(paginas.map((x) => x.href), ['/calculadora/preco-teto?ticker=PETR4', '/quanto-rende/PETR4', '/dividendos/PETR4'])
  assert.equal(paginas[0]!.sub, 'R$ 61,24 pelo método de Bazin')
  // sem a prévia, só o preço teto (quanto rende e proventos podem ser 404)
  assert.deepEqual(paginasDoAtivo('PETR4', 'STOCK', null).map((x) => x.href), ['/calculadora/preco-teto?ticker=PETR4'])
  assert.deepEqual(paginasDoAtivo('BTC', 'CRYPTO', p), [])
})
