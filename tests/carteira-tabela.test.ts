/**
 * A tabela da /carteira de quem assina (K1Carteira, 07/12/2026): as posições
 * com o dia, o preço médio e o banco; o mesmo papel em dois bancos; as fatias
 * da barra do topo; os grupos por classe, por conta e por quem mexeu hoje; os
 * avisos do motor que falam de um ativo (o texto é o do motor, nunca o do
 * esboço); as perguntas prontas da gaveta e a linha do pregão.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  avisosDoAtivo, fatiasPorClasse, gruposDaTabela, juntarPorTicker, larguraDoPeso, linhaDosPrecos, modosDisponiveis,
  montarAtivos, perguntasDaGaveta, tickersComAtencao, trilhaDaSerie, variacaoDaSerie,
} from '../app/utils/carteiraTabela.ts'
import type { AtivoDaCarteira } from '../app/types/carteira.ts'
import type { Aviso } from '../app/types/carteiraVisao.ts'

const pos = (ticker: string, asset_class: string, quantity: number, average_price: number | null, current_value: number, institution_name: string | null = 'XP') => ({
  ticker, asset_class, name: ticker, quantity, average_price, current_price: null, current_value, sector: null, industry: null, institution_name, connection_status: null, dividend_yield: null,
})
const today = (linhas: [string, number, number][]) => ({
  as_of: '', price_dates: { today: '2026-12-04', previous: '2026-12-03' },
  totals: { value_now: 0, value_d1: 0, day_change_amount: 0, day_change_pct: 0 },
  positions: linhas.map(([ticker, amt, pct]) => ({ ticker, day_change_amount: amt, day_change_pct: pct, price_now: null, value_now: null })),
}) as never

const ativo = (ticker: string, classe: string, valor: number, extra: Partial<AtivoDaCarteira> = {}): AtivoDaCarteira => ({
  ticker, nome: ticker, classe, valor, quantidade: 10, precoMedio: null, instituicao: 'XP', diaPct: null, diaValor: null, ...extra,
})

const aviso = (id: string, gravidade: Aviso['gravidade'], detector = id.split(':')[0]!): Aviso => ({
  id, detector, gravidade, titulo: `título ${id}`, curto: `curto ${id}`, texto: '', emJogo: null, prazo: null, confianca: 'certeza',
  ressalva: null, prova: [], fonte: '', acoes: [], pergunta: '', canais: ['tela'], estado: 'novo',
})

test('as posições: o dia do /today, o preço médio, o banco, e a posição sem valor fica de fora', () => {
  const a = montarAtivos([
    pos('VALE3', 'STOCK', 100, 60, 5800),
    pos('LFT', 'TREASURY', 1, null, 12000, null),
    pos('ZERO3', 'STOCK', 10, 5, 0),
  ] as never, today([['VALE3', 65.5, 1.14]]))
  assert.deepEqual(a.map((x) => x.ticker), ['LFT', 'VALE3'])
  const vale = a.find((x) => x.ticker === 'VALE3')!
  assert.equal(vale.precoMedio, 60)
  assert.equal(vale.diaPct, 1.14)
  assert.equal(vale.instituicao, 'XP')
  const lft = a.find((x) => x.ticker === 'LFT')!
  assert.equal(lft.diaPct, null)
  assert.equal(lft.precoMedio, null)
  assert.equal(lft.instituicao, null)
})

test('o mesmo papel em dois bancos: o R$ do dia se divide pelo valor de cada pedaço, e a tabela junta numa linha', () => {
  const a = montarAtivos([pos('ITUB4', 'STOCK', 100, 30, 3000, 'XP'), pos('ITUB4', 'STOCK', 100, 34, 1000, 'Itaú')] as never, today([['ITUB4', 40, 1]]))
  assert.deepEqual(a.map((x) => Math.round(x.diaValor!)), [30, 10])
  const [junto] = juntarPorTicker(a)
  assert.equal(junto!.valor, 4000)
  assert.equal(junto!.quantidade, 200)
  assert.equal(junto!.precoMedio, 32)
  assert.equal(Math.round(junto!.diaValor!), 40)
  assert.equal(junto!.instituicao, 'XP, Itaú')
  // um pedaço sem preço médio: o junto não inventa
  assert.equal(juntarPorTicker([ativo('X1', 'STOCK', 1, { precoMedio: 2 }), ativo('X1', 'STOCK', 1)])[0]!.precoMedio, null)
})

test('as fatias da barra do topo: na ordem do esboço, ETF separado de ações, só o que tem dinheiro', () => {
  const f = fatiasPorClasse([ativo('AUPO11', 'ETF', 10), ativo('PETR4', 'STOCK', 60), ativo('BDR34', 'BDR', 10), ativo('HGLG11', 'REIT', 20)])
  assert.deepEqual(f.map((x) => [x.nome, Math.round(x.pct)]), [['Ações', 70], ['Fundos imobiliários', 20], ['ETFs', 10]])
  assert.equal(f[1]!.curto, 'FIIs')
  assert.deepEqual(fatiasPorClasse([]), [])
})

test('os grupos: por classe, por conta e por quem mexeu hoje, com o peso de cada linha e a marca de atenção', () => {
  const lista = [
    ativo('PETR4', 'STOCK', 50, { diaPct: -1, instituicao: 'XP' }),
    ativo('VALE3', 'STOCK', 30, { diaPct: 2, instituicao: 'Itaú' }),
    ativo('HGLG11', 'REIT', 20, { diaPct: 0, instituicao: null }),
  ]
  const classe = gruposDaTabela(lista, 'classe', new Set(['VALE3']))
  assert.deepEqual(classe.map((g) => [g.nome, g.pct]), [['Ações', 80], ['Fundos imobiliários', 20]])
  assert.deepEqual(classe[0]!.linhas.map((l) => [l.ticker, l.pct, l.atencao]), [['PETR4', 50, false], ['VALE3', 30, true]])
  const conta = gruposDaTabela(lista, 'conta')
  assert.deepEqual(conta.map((g) => g.nome), ['XP', 'Itaú', 'Sem banco informado'])
  const mexeu = gruposDaTabela(lista, 'mexeu')
  assert.deepEqual(mexeu.map((g) => [g.nome, g.linhas.map((l) => l.ticker)]), [['Subiram hoje', ['VALE3']], ['Caíram hoje', ['PETR4']], ['Ficaram iguais', ['HGLG11']]])
  assert.deepEqual(modosDisponiveis(lista), ['classe', 'conta', 'mexeu'])
  assert.deepEqual(modosDisponiveis([ativo('A1', 'STOCK', 1, { instituicao: null })]), ['classe'])
})

test('a barra do peso vai até 20% da carteira, ou até o maior peso', () => {
  assert.equal(larguraDoPeso(18.6, 18.6), 93)
  assert.equal(larguraDoPeso(40, 40), 100)
  assert.equal(larguraDoPeso(10, 40), 25)
})

test('os avisos de um ativo vêm da chave do motor; o de conexão não é de ativo; a sobreposição vai pela raiz', () => {
  const itens = [
    aviso('datacom:PETR4:2026-12-10', 'info'),
    aviso('ideia.troca_dy:VALE3-TAEE11:2026-12', 'media', 'ideia.troca_dy'),
    aviso('sobreposicao:ITUB:2026-12', 'media'),
    aviso('conexao.parada:3:2026-12-01', 'alta', 'conexao.parada'),
    aviso('imposto.darf:2026-11', 'alta', 'imposto.darf'),
  ]
  assert.deepEqual(avisosDoAtivo(itens, 'petr4').map((a) => a.id), ['datacom:PETR4:2026-12-10'])
  assert.deepEqual(avisosDoAtivo(itens, 'TAEE11').map((a) => a.id), ['ideia.troca_dy:VALE3-TAEE11:2026-12'])
  assert.deepEqual(avisosDoAtivo(itens, 'ITUB4').map((a) => a.id), ['sobreposicao:ITUB:2026-12'])
  assert.deepEqual(avisosDoAtivo(itens, '3').map((a) => a.id), [])
  // só o que pede atenção marca a linha (o "bom saber" do PETR4 não marca)
  assert.deepEqual([...tickersComAtencao(itens, ['PETR4', 'VALE3', 'ITUB4', 'WEGE3'])], ['VALE3', 'ITUB4'])
})

test('as perguntas da gaveta: o ano pela série, o provento pela classe, sem conselho de compra ou venda', () => {
  assert.deepEqual(perguntasDaGaveta({ ticker: 'VALE3', nome: 'Vale', classe: 'STOCK' }), ['O que mexeu com VALE3 nos últimos 12 meses?', 'Quanto VALE3 paga de proventos?'])
  assert.equal(perguntasDaGaveta({ ticker: 'VALE3', nome: 'Vale', classe: 'STOCK' }, -23)[0], 'Por que VALE3 caiu tanto em 12 meses?')
  assert.equal(perguntasDaGaveta({ ticker: 'WEGE3', nome: 'WEG', classe: 'STOCK' }, 4)[0], 'Por que WEGE3 subiu em 12 meses?')
  assert.deepEqual(perguntasDaGaveta({ ticker: 'BRSTN', nome: 'Tesouro IPCA+ 2035', classe: 'TREASURY' }), ['Quanto Tesouro IPCA+ 2035 rendeu até aqui?', 'Quando Tesouro IPCA+ 2035 vence e quanto rende?'])
  for (const q of [...perguntasDaGaveta({ ticker: 'BTC', nome: 'Bitcoin', classe: 'CRYPTO' }, 10), ...perguntasDaGaveta({ ticker: 'X1', nome: 'X', classe: 'REIT' }, -5)]) {
    assert.doesNotMatch(q, /\b(compr|vend)/i)
  }
})

test('a série de 12 meses: a variação e o caminho do desenho', () => {
  assert.equal(Math.round(variacaoDaSerie([{ v: 100 }, { v: 80 }])!), -20)
  assert.equal(variacaoDaSerie([{ v: 100 }]), null)
  const c = trilhaDaSerie([{ v: 1 }, { v: 3 }, { v: 2 }], 100, 50)!
  assert.match(c.linha, /^M0\.0 46\.0 L50\.0 4\.0 L100\.0 25\.0$/)
  assert.match(c.area, /L100 50 L0 50 Z$/)
  assert.equal(trilhaDaSerie([{ v: 1 }], 10, 10), null)
})

test('a linha do pregão diz o dia da semana e a data', () => {
  assert.equal(linhaDosPrecos('2026-12-04'), 'Preços do pregão de sexta, 04/12/2026.')
  assert.equal(linhaDosPrecos(null), null)
})

test('a página: o azul e a conversa própria só para quem tem carteira, e fora do Google como antes', () => {
  const pagina = readFileSync(new URL('../app/pages/carteira.vue', import.meta.url), 'utf8')
  assert.match(pagina, /to\.meta\.azul = temCarteira/)
  assert.doesNotMatch(pagina, /conversaPropria/)
  assert.match(pagina, /robots: 'noindex, nofollow'/)
  assert.match(pagina, /<AssinaturaMuro v-else-if="!assinatura\.assinante\.value"/)
  const k1 = readFileSync(new URL('../app/components/carteira/k1/K1Carteira.vue', import.meta.url), 'utf8')
  // a caixa encaixada no pé do azul, sem as sugestões (o quadro não tem)
  assert.match(k1, /<NuConversa encaixada :exemplos="exemplos" :sugestoes="false" \/>/)
  // o H1 continua "Sua carteira"; o número do azul é um <p>
  const azul = readFileSync(new URL('../app/components/carteira/k1/K1Azul.vue', import.meta.url), 'utf8')
  assert.match(azul, /<h1 class="k1a__h1">Sua carteira<\/h1>/)
  assert.doesNotMatch(azul, /<NuAzulNumero[^>]*tag="h1"/)
  // o link da gaveta vai para a página do ativo, sem a janelinha de espiar
  assert.match(readFileSync(new URL('../app/components/carteira/k1/K1Gaveta.vue', import.meta.url), 'utf8'), /:to="`\/asset\/\$\{linha\.ticker\.toUpperCase\(\)\}`" class="k1g__link" data-sem-espiar/)
})
