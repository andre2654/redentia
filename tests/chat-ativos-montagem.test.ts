/**
 * O cartão de ativo, o carrossel e a figurinha montados de verdade (leva 2,
 * 05/12/2026): PecaAtivo mostra a mesma informação da imagem do WhatsApp com
 * os números em pt-BR, tudo o que é opcional some, e o grupo acessível diz os
 * números; ChatCarrosselDeAtivos põe de 2 a 10 cartões com setas, pontos e a
 * posição; ChatFigurinha troca o WebP pelo PNG parado com "reduzir movimento".
 * Mais o conferidor ehCartaoDeAtivo. Monta com tests/montar-sfc.ts, sem Nuxt.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { globais, renderizar, urlDe } from './montar-sfc.ts'
import * as format from '../app/utils/format.ts'
import * as forma from '../app/utils/chat-forma.ts'
import { ehCartaoDeAtivo, ehFigurinha, FIGURINHAS, type CartaoDeAtivo } from '../app/types/chat-pecas.ts'

globais(format, forma)

const carregar = async (p: string) => (await import(urlDe(p))).default
const ChatBandeira = await carregar('app/components/chat/ChatBandeira.vue')
const PecaAtivo = await carregar('app/components/chat/pecas/PecaAtivo.vue')
const Carrossel = await carregar('app/components/chat/ChatCarrosselDeAtivos.vue')
const ChatFigurinha = await carregar('app/components/chat/ChatFigurinha.vue')
const registrados = { ChatBandeira }
const textoDe = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ')
const rotuloDe = (html: string) => (html.match(/role="group" aria-label="([^"]*)"/)?.[1] ?? '').replace(/&quot;/g, '"')

const PETR4: CartaoDeAtivo = {
  tipo: 'cartao_de_ativo',
  ticker: 'PETR4',
  nome: 'Petrobras PN',
  classe: 'acao',
  preco: 38.42,
  variacao_pct: 1.24,
  quando: 'fechamento de sexta, 04/12',
  serie: [35.97, 36.4, 36.1, 37.2, 37.9, 37.5, 38.42],
  periodo: '30 dias',
  na_carteira: { valor: 11526, pct: 6.2, quantidade: 300, resultado_pct: 18.4 },
  destaques: [
    { rotulo: 'DY 12 meses', valor: 11.8, unidade: 'pct' },
    { rotulo: 'P/L', valor: 5.4 },
    { rotulo: 'No ano', valor: -4.2, unidade: 'pct' },
    { rotulo: 'Mínima 52 sem.', valor: 31.2, unidade: 'brl' },
  ],
  proximo: 'resultado do 4º tri dia 26/02',
  fonte: 'B3 · fechamento de 04/12',
}
const BTC: CartaoDeAtivo = { tipo: 'cartao_de_ativo', ticker: 'BTC', nome: 'Bitcoin', classe: 'cripto', preco: 534120, variacao_pct: -6.4, serie: [588400, 560000, 534120] }
const MINIMO: CartaoDeAtivo = { tipo: 'cartao_de_ativo', ticker: 'BOVA11', preco: 128.4 }

test('PecaAtivo monta com os números em pt-BR, na ordem do cartão', async () => {
  const html = await renderizar(PecaAtivo, { cartao: PETR4 }, registrados)
  const texto = textoDe(html)
  for (const n of ['PETR4', 'Petrobras PN', 'Ação', 'R$ 38,42', '+1,24%', 'hoje', 'fechamento de sexta, 04/12', '30 dias', 'Na sua carteira', 'R$ 11.526', '+18,40%', 'desde a compra', '6,20% do patrimônio · 300 ações', 'DY 12 meses', '11,80%', 'P/L', '5,4', '-4,20%', 'R$ 31,20', 'O que vem', 'resultado do 4º tri dia 26/02', 'B3 · fechamento de 04/12'])
    assert.ok(texto.includes(n), `falta "${n}" em: ${texto}`)
  // o preço vem antes do traço, que vem antes da carteira
  assert.ok(html.indexOf('pat__preco') < html.indexOf('pat__traco') && html.indexOf('pat__traco') < html.indexOf('pat__carteira'))
  // o traço com <title>, a bandeira hasteada no último ponto e a seta da alta
  assert.match(html, /<title>PETR4 em 30 dias: de R\$ 35,97 a R\$ 38,42<\/title>/)
  assert.match(html, /class="pat__bandeira"[\s\S]*?class="cbd"/)
  assert.match(html, /pat__pilula--sobe/)
  const rotulo = rotuloDe(html)
  for (const n of ['PETR4', 'R$ 38,42', '+1,24% hoje', 'na sua carteira R$ 11.526', 'o que vem']) assert.ok(rotulo.includes(n), `aria-label sem "${n}": ${rotulo}`)
})

test('PecaAtivo: sem carteira, a linha discreta; cripto em 24h; queda em vermelho', async () => {
  const html = await renderizar(PecaAtivo, { cartao: BTC }, registrados)
  const texto = textoDe(html)
  assert.ok(texto.includes('Você não tem na carteira'))
  assert.ok(texto.includes('R$ 534.120'))
  assert.ok(texto.includes('em 24h'))
  assert.doesNotMatch(html, /class="pat__carteira"/)
  assert.match(html, /pat__pilula--cai/)
  assert.match(html, /pat__mov--cai/)
})

test('PecaAtivo: só o obrigatório, nada de buraco (sem traço, destaques, o que vem nem fonte)', async () => {
  const html = await renderizar(PecaAtivo, { cartao: MINIMO }, registrados)
  for (const classe of ['pat__traco', 'pat__destaques', 'pat__vem', 'pat__fonte', 'pat__dia', 'pat__classe', 'pat__nome']) assert.doesNotMatch(html, new RegExp(`class="${classe}"`), classe)
  assert.ok(textoDe(html).includes('R$ 128,40'))
})

test('PecaAtivo no carrossel: no máximo dois destaques e o "o que vem" vai para o texto', async () => {
  const html = await renderizar(PecaAtivo, { cartao: PETR4, noCarrossel: true }, registrados)
  assert.equal((html.match(/class="pat__destaque"/g) ?? []).length, 2)
  assert.doesNotMatch(html, /class="pat__vem"/)
  assert.match(html, /pat--carrossel/)
})

test('ChatCarrosselDeAtivos: cartões com posição, setas e pontos; o inválido fica de fora', async () => {
  const html = await renderizar(Carrossel, { cartoes: [PETR4, { tipo: 'cartao_de_ativo', ticker: '' }, BTC, MINIMO], rotulo: 'Seus ativos' }, registrados)
  assert.match(html, /role="region" aria-roledescription="carrossel" aria-label="Seus ativos"/)
  assert.equal((html.match(/class="cca__item"/g) ?? []).length, 3)
  assert.match(html, /aria-label="1 de 3: PETR4"/)
  assert.match(html, /aria-label="3 de 3: BOVA11"/)
  assert.equal((html.match(/role="tab"/g) ?? []).length, 3)
  assert.match(html, /aria-label="Cartão anterior" disabled/)
  assert.doesNotMatch(html, /aria-label="Próximo cartão" disabled/)
  assert.match(html, /class="cca__faixa" tabindex="0"/)
  assert.ok(textoDe(html).includes('1 de 3'))
  const src = readFileSync(new URL('../app/components/chat/ChatCarrosselDeAtivos.vue', import.meta.url), 'utf8')
  assert.match(src, /scroll-snap-type: x mandatory/)
  assert.match(src, /@media \(hover: hover\) and \(pointer: fine\)/)
  assert.match(src, /prefers-reduced-motion/)
})

test('ChatCarrosselDeAtivos: um cartão só não é carrossel; dez no máximo; nenhum, nada', async () => {
  const um = await renderizar(Carrossel, { cartoes: [PETR4] }, registrados)
  assert.doesNotMatch(um, /cca__faixa/)
  assert.match(um, /class="pat"/)
  const muitos = await renderizar(Carrossel, { cartoes: Array.from({ length: 12 }, (_, i) => ({ ...MINIMO, ticker: `T${i}` })) }, registrados)
  assert.equal((muitos.match(/class="cca__item"/g) ?? []).length, 10)
  assert.match(await renderizar(Carrossel, { cartoes: [] }, registrados), /^<!--[^>]*-->$/)
})

test('ChatFigurinha: o WebP animado, o PNG parado para movimento reduzido, alt e 160 px', async () => {
  const html = await renderizar(ChatFigurinha, { chave: 'caiu_na_conta', base: 'https://chat.exemplo/figurinhas/' })
  assert.match(html, /<source srcset="https:\/\/chat\.exemplo\/figurinhas\/caiu_na_conta\.png" media="\(prefers-reduced-motion: reduce\)" type="image\/png">/)
  assert.match(html, /<img class="cfg__img" src="https:\/\/chat\.exemplo\/figurinhas\/caiu_na_conta\.webp" alt="Figurinha: [^"]*caiu na conta[^"]*" width="160" height="160"/)
  const propria = await renderizar(ChatFigurinha, { chave: 'ops', alt: 'A bandeirinha tropeça' })
  assert.match(propria, /src="\/figurinhas\/ops\.webp" alt="A bandeirinha tropeça"/)
})

test('ehCartaoDeAtivo e ehFigurinha conferem o contrato', () => {
  assert.equal(ehCartaoDeAtivo(PETR4), true)
  assert.equal(ehCartaoDeAtivo(MINIMO), true)
  assert.equal(ehCartaoDeAtivo({ ...MINIMO, ticker: '' }), false)
  assert.equal(ehCartaoDeAtivo({ ...MINIMO, ticker: 'MUITOLONGO1234' }), false)
  assert.equal(ehCartaoDeAtivo({ ...MINIMO, preco: Number.NaN }), false)
  assert.equal(ehCartaoDeAtivo({ ...MINIMO, classe: 'imovel' }), false)
  assert.equal(ehCartaoDeAtivo({ ...MINIMO, serie: [1] }), false)
  assert.equal(ehCartaoDeAtivo({ ...MINIMO, na_carteira: { valor: 10, pct: 120 } }), false)
  assert.equal(ehCartaoDeAtivo({ ...MINIMO, destaques: Array.from({ length: 5 }, () => ({ rotulo: 'x', valor: 1 })) }), false)
  assert.equal(ehCartaoDeAtivo({ ...PETR4, tipo: 'ranking' }), false)
  assert.equal(FIGURINHAS.length, 8)
  assert.equal(ehFigurinha('quase_la'), true)
  assert.equal(ehFigurinha('https://x/y.webp'), false)
})

test('o cartão, o carrossel e a figurinha só usam cor de token e nunca espelham a bandeira', () => {
  for (const n of ['pecas/PecaAtivo.vue', 'ChatCarrosselDeAtivos.vue', 'ChatFigurinha.vue']) {
    const src = readFileSync(new URL(`../app/components/chat/${n}`, import.meta.url), 'utf8')
    assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b|rgba?\(/, n)
    assert.doesNotMatch(src, /scaleX\(-1\)|scale\(-1|rotate\(180deg\)|scaleY\(-1\)/, n)
    assert.doesNotMatch(src, / — /, `${n}: travessão`)
  }
})
