import assert from 'node:assert/strict'
import test from 'node:test'
import { criteriosRanking } from '../app/content/rankings/criterios.ts'
import { RANKINGS } from '../app/content/rankings/registry.ts'
import { conversaRanking } from '../app/utils/conversasRankings.ts'
import { posicoesRanking, rankingName, correspondeRanking, porIndexador, rankingTable, RANKING_COLUMNS, SCORE_BREAKDOWN_MAP, termoRanking } from '../app/utils/rankings.ts'

test('cada ranking tem um critério próprio e uma coluna principal legível', () => {
  assert.deepEqual(Object.keys(criteriosRanking).sort(), Object.keys(RANKINGS).sort())
  for (const meta of Object.values(RANKINGS)) {
    if (meta.endpoint !== 'tesouro') assert.ok(RANKING_COLUMNS[meta.primaryMetric].label, meta.slug)
  }
})

test('pregão sem medida é diferente de uma variação nula medida', () => {
  const coluna = RANKING_COLUMNS.change
  const ativo = { ticker: 'EXMP3', market_price: 11 }
  assert.equal(coluna.format({ ...ativo, change_percent: null }), '—')
  assert.equal(coluna.format({ ...ativo, change_percent: 0, has_change: false }), '—')
  assert.equal(coluna.format({ ...ativo, change_percent: 0, has_change: true }), '0,0%')
  assert.equal(coluna.format({ ...ativo, change_percent: -0.01 }), '0,0%')
  assert.equal(coluna.format({ ...ativo, change_percent: -1.23 }), '-1,2%')
})

test('até em listas curtas, só entram ativos com preço e indicador principal medido', () => {
  const linha = { ticker: 'EXMP3', market_price: 10, change_percent: 0 }
  const tabela = rankingTable([
    { ...linha, ticker: '' }, { ...linha, market_price: 0 },
    { ...linha, has_change: false }, { ...linha, change_percent: null }, linha,
  ], ['change', 'roe'], 'change', 1)
  assert.deepEqual(tabela, { rows: [linha], columns: ['change'] })
  assert.equal(rankingTable([linha], ['roe'], 'roe', 10).rows.length, 0)
})

test('a busca tolera acentos, caixa, espaços e termos em outra ordem', () => {
  assert.ok(correspondeRanking('ITUB4 Itaú Unibanco', termoRanking(' ITAU   itub4 ')))
  assert.ok(correspondeRanking('Tesouro IPCA+ 2040', termoRanking('2040 ipca')))
  assert.ok(!correspondeRanking('Tesouro IPCA+ 2040', termoRanking('2030 ipca')))
})

test('apenas taxas na mesma base competem no pódio do Tesouro', () => {
  const rows = ['Prefixado', 'Indexados ao IPCA', 'Indexados a SELIC', 'Prefixado'].map(indexer => ({ indexer }))
  assert.deepEqual(porIndexador(rows, 'prefixado'), [rows[0], rows[3]])
  assert.deepEqual(porIndexador(rows, 'ipca'), [rows[1]])
  assert.deepEqual(porIndexador(rows, 'selic'), [rows[2]])
})

test('as notas mantêm escalas distintas e filtros de valor de mercado não apontam para outras listas', () => {
  const row = { ticker: 'EXMP3', buy_hold_score: 8, redentia_score: 7.65 }
  assert.equal(RANKING_COLUMNS.score.format(row), '77/100')
  assert.equal(RANKING_COLUMNS.buyHoldScore.format(row), '8/10')
  for (const slug of ['revenue', 'net-income']) {
    assert.match(SCORE_BREAKDOWN_MAP[slug]!.title, /Valor de mercado/)
    assert.equal(SCORE_BREAKDOWN_MAP[slug]!.url, undefined)
  }
})

test('WhatsApp separa o horizonte do investimento do crescimento da empresa e evita referências a listas vazias', () => {
  for (const slug of ['crescimento-receita-5-anos', 'crescimento-lucro-5-anos']) {
    const com = conversaRanking(slug, ['EXMP3', 'EXMP3', 'texto livre'])
    assert.match(com.beneficio, /12 meses/)
    assert.match(com.pessoal, /12 meses/)
    assert.match(com.pessoal, /Papéis da lista: EXMP3\.$/)
    const sem = conversaRanking(slug)
    assert.doesNotMatch(sem.pergunta + sem.pessoal, /primeiros|lista|desses/)
    assert.equal(sem.canal, 'rank-setores')
  }
})

test('a conversa do Tesouro acompanha o indexador, inclusive no catálogo de renda fixa', () => {
  const prefixado = conversaRanking('tesouro-direto', [], 'prefixado')
  assert.equal(prefixado.canal, 'rank-prefixado')
  assert.equal(conversaRanking('rankings', [], 'renda-fixa').canal, prefixado.canal)
  assert.equal(conversaRanking('tesouro-direto', [], 'ipca').canal, 'rank-ipca')
  assert.equal(conversaRanking('tesouro-direto', [], 'selic').canal, 'calc-selic')
})

test('a comparação mantém a colocação do ativo e o nome que aparece no detalhe', () => {
  const itens = [
    { ticker: 'PETR4', name: 'PETROBRAS   PN      N2' }, { ticker: 'ABCD3', name: 'ABCD' },
    { ticker: 'ITUB4', name: 'ITAUUNIBANCOPN  EJ  N1' }, { ticker: 'RAIL3', name: 'RUMO S.A.   ON      NM' },
  ]
  assert.equal(rankingName(itens[0]!), 'Petrobras')
  assert.equal(rankingName(itens[2]!), 'Itaú Unibanco')
  assert.equal(posicoesRanking(itens, '  '), undefined)
  assert.deepEqual(posicoesRanking(itens, ' itau unibanco '), new Set([2]))
  assert.deepEqual(posicoesRanking(itens, ' ITUB 4 '), new Set([2]))
  assert.deepEqual(posicoesRanking(itens, 'RUMO'), new Set([3]))
  assert.deepEqual(posicoesRanking(itens, 'inexistente'), new Set())
  assert.deepEqual(posicoesRanking([{ nome: 'Fundo Alfa', ticker: 'ALFA11' }], 'alfa 11'), new Set([0]))
  assert.deepEqual(posicoesRanking([{ name: 'Tesouro IPCA+ 2035', indexer: 'IPCA' }], '2035 ipca'), new Set([0]))
})

test('o contato sem automação mantém o assunto sem levar posições nem contexto privado', () => {
  for (const slug of Object.keys(RANKINGS)) {
    const exemplo = conversaRanking(slug, ['TEST3', 'email@teste.com', 'R$ 1234'])
    assert.match(exemplo.contato, /^Oi, Aportou! Como faço para .+ pelo WhatsApp\?$/)
    assert.doesNotMatch(exemplo.contato, /TEST3|@|R\$|1234|undefined/)
  }
  assert.match(conversaRanking('tesouro-direto', [], 'ipca').contato, /IPCA/)
  assert.match(conversaRanking('tesouro-direto', [], 'prefixado').contato, /vencimentos/)
})
