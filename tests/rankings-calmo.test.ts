/**
 * Os rankings no desenho novo (R1Rankings, 07/12/2026): a escala da régua, o
 * número gigante em pedaços, a data do pregão, os irmãos e o seletor; e o
 * contrato das páginas (o mesmo H1, as 50 linhas no HTML, o texto de antes
 * nas sanfonas, nenhum "Criar conta grátis" fora do topo).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  escalaDaRegua,
  fraseDoLider,
  irmaosDoRanking,
  linhaDoRecorte,
  numeroDoTexto,
  partesDoNumero,
  posicaoNaRegua,
  pregaoPorExtenso,
  universoEmPalavras,
  formatoDaRegua,
  PILULAS_DO_SELETOR,
} from '../app/utils/rankingCalmo.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('a escala da régua é a do quadro: 43,7 vira 0, 15, 30, 45', () => {
  assert.deepEqual(escalaDaRegua([43.7, 39.7, 12.1]).marcas, [0, 15, 30, 45])
  const baixas = escalaDaRegua([-58.6, -40, -12])
  assert.ok(baixas.min <= -58.6 && baixas.max === 0)
  assert.equal(posicaoNaRegua(45, escalaDaRegua([43.7])), 1)
  assert.equal(posicaoNaRegua(0, escalaDaRegua([43.7])), 0)
  assert.deepEqual(escalaDaRegua([]).marcas.length > 1, true)
})

test('o número gigante sai em pedaços', () => {
  assert.deepEqual(partesDoNumero('43,7%'), { valor: '43,7', sufixo: '%', tom: 'neutro' })
  assert.deepEqual(partesDoNumero('+12,3%'), { valor: '12,3', sinal: '+', sufixo: '%', tom: 'alta' })
  assert.deepEqual(partesDoNumero('-4,5%'), { valor: '4,5', sinal: '−', sufixo: '%', tom: 'queda' })
  assert.deepEqual(partesDoNumero('R$ 3,5 tri'), { valor: '3,5', moeda: 'R$', sufixo: ' tri', tom: 'neutro' })
  assert.deepEqual(partesDoNumero('85/100'), { valor: '85', sufixo: '/100', tom: 'neutro' })
})

test('o texto do recorte vira número para a barrinha', () => {
  assert.equal(numeroDoTexto('11,00%'), 11)
  assert.equal(numeroDoTexto('R$ 1,0 mi'), 1e6)
  assert.equal(numeroDoTexto('R$ 161,00'), 161)
  assert.equal(numeroDoTexto('R$ 1.234,5 bi'), 1234.5e9)
  assert.equal(numeroDoTexto('—'), null)
  const l = linhaDoRecorte({ ticker: 'MXRF11', nome: 'Maxi Renda', numeros: [{ rotulo: 'DY 12 meses', valor: '11,00%' }, { rotulo: 'Cotação', valor: 'R$ 9,80' }] })
  assert.equal(l.bruto, 11)
  assert.equal(l.preco, 'R$ 9,80')
  assert.equal(l.href, '/asset/MXRF11')
})

test('datas e palavras no jeito brasileiro, sem travessão', () => {
  assert.equal(pregaoPorExtenso('2026-12-04'), 'sexta, 04/12/2026')
  assert.equal(pregaoPorExtenso('x'), null)
  assert.equal(universoEmPalavras(['acoes', 'fiis', 'bdrs']), 'Ações, FIIs e BDRs.')
  assert.equal(universoEmPalavras(['acoes']), 'Ações.')
  assert.equal(formatoDaRegua('dy')(15), '15%')
  assert.equal(formatoDaRegua('marketCap')(2e9), 'R$ 2 bi')
  assert.match(fraseDoLider('dy', 'Riachuelo'), /^é quanto Riachuelo pagou em proventos em 12 meses/)
  for (const f of [fraseDoLider('pe', 'X'), fraseDoLider('change', 'X', '30 dias')]) assert.doesNotMatch(f, /—|–/)
})

test('os irmãos: nove, sem a própria página, "Todos os rankings" por último', () => {
  const dy = irmaosDoRanking('maiores-dividend-yield', ['maiores-dividend-yield'])
  assert.equal(dy.length, 9)
  assert.deepEqual(dy.map((i) => i.to).slice(0, 4), ['/acoes-que-pagam-dividendos', '/acoes-que-pagam-dividendos-mensais', '/dividendos/agenda', '/rankings/fiis'])
  assert.equal(dy.at(-1)!.to, '/rankings')
  const fiis = irmaosDoRanking('fiis')
  assert.ok(!fiis.some((i) => i.to === '/rankings/fiis'))
  const hub = irmaosDoRanking('todos')
  assert.ok(!hub.some((i) => i.to === '/rankings'))
  const roe = irmaosDoRanking('maiores-roe', ['redentia-score', 'buy-and-hold', 'maiores-roe'])
  assert.equal(roe[0]!.to, '/ranking/redentia-score')
  assert.equal(new Set(roe.map((i) => i.to)).size, roe.length)
  assert.deepEqual(PILULAS_DO_SELETOR.map((p) => p.to), ['/ranking/maiores-dividend-yield', '/ranking/mais-baratas-graham', '/ranking/mais-baratas-bazin', '/rankings/fiis'])
})

test('as páginas: o H1 de sempre, a tabela calma, o texto de antes nas sanfonas e o seletor com links', () => {
  const slug = ler('app/pages/ranking/[slug].vue')
  assert.match(slug, /:titulo="meta\.h1"/)
  assert.match(slug, /<RankCalma\b/)
  assert.match(slug, /<RankSeletor\b/)
  assert.match(slug, /copy\.educationalSections/)
  assert.match(slug, /copy\.crossLinks/)
  assert.match(slug, /<NuFaqAccordion :items="copy\.faqItems"/)
  // a conversa mora no lançador do canto: o ranking vai junto, a caixa em linha saiu
  assert.doesNotMatch(slug, /<NuConversa|conversaPropria/)
  assert.match(slug, /useChatDaPagina\(\(\) => \(\{\n  contexto: contextoDaConversa\.value,/)
  assert.doesNotMatch(slug, /Criar conta grátis/)
  // as 50 linhas no HTML: a tabela calma esconde com v-show (não v-if) o que passa de dez
  const calma = ler('app/components/ranking/RankCalma.vue')
  assert.match(calma, /v-show="aberta \|\| i < visiveis"/)
  assert.doesNotMatch(calma, /IntersectionObserver/)
  // o seletor é feito de links de verdade (o NuFiltro como link, segunda passada)
  const seletor = ler('app/components/ranking/RankSeletor.vue')
  assert.match(seletor, /<NuFiltro como="link" :opcoes="pilulas"/)
  assert.match(seletor, /<details ref="mais"/)
  // o "Criar conta grátis" do topo azul abre o quiz (de=topo)
  assert.match(ler('app/components/ranking/RankAzul.vue'), /to="\/assinar\?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis/)
  for (const p of ['app/pages/rankings/index.vue', 'app/pages/rankings/fiis.vue', 'app/pages/rankings/small-caps.vue', 'app/pages/ranking/acoes-baratas.vue']) {
    const src = ler(p)
    assert.match(src, /<RankAzul\b/, p)
    assert.match(src, /<RankSeletor\b/, p)
    assert.match(src, /usePageSeo\(/, p)
  }
})
