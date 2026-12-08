/**
 * O cartão de ativo, o carrossel e a figurinha montados de verdade (leva 2,
 * 05/12/2026; cartão enxuto e na cor do ativo, 06/12/2026): PecaAtivo mostra
 * só ícone, ticker, classe, preço, o dia, o traço pequeno e o DY, na cor do
 * ativo tratada pela regra do PNG, com a posição e o "o que vem" numa legenda
 * embaixo; tudo o que é opcional some, e o grupo acessível diz os números; ChatCarrosselDeAtivos põe de 2 a 10 cartões com setas, pontos e a
 * posição; ChatFigurinha troca o WebP pelo PNG parado com "reduzir movimento".
 * Mais o conferidor ehCartaoDeAtivo. Monta com tests/montar-sfc.ts, sem Nuxt.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as vue from 'vue'
import { globais, renderizar, urlDe } from './montar-sfc.ts'
import * as format from '../app/utils/format.ts'
import * as forma from '../app/utils/chat-forma.ts'
import * as tickerClass from '../app/utils/tickerClass.ts'
import * as portfolio from '../app/utils/portfolio.ts'
import * as corDoAtivo from '../app/utils/corDoAtivo.ts'
import { ehCartaoDeAtivo, ehFigurinha, FIGURINHAS, type CartaoDeAtivo } from '../app/types/chat-pecas.ts'

globais(format, forma, tickerClass, portfolio, corDoAtivo)

const carregar = async (p: string) => (await import(urlDe(p))).default
const ChatBandeira = await carregar('app/components/chat/ChatBandeira.vue')
const PecaAtivo = await carregar('app/components/chat/pecas/PecaAtivo.vue')
const Carrossel = await carregar('app/components/chat/ChatCarrosselDeAtivos.vue')
const ChatFigurinha = await carregar('app/components/chat/ChatFigurinha.vue')
const NuAssetLogo = await carregar('app/components/nu/NuAssetLogo.vue')
const ChatLogoDoAtivo = await carregar('app/components/chat/ChatLogoDoAtivo.vue')
// o NuxtLink do "Detalhar" (07/12/2026): sem Nuxt, um <a href> de verdade
const NuxtLink = vue.defineComponent({ props: { to: { type: String, default: '' } }, setup: (p, { slots }) => () => vue.h('a', { href: p.to }, slots.default?.()) })
const registrados = { ChatBandeira, NuAssetLogo, ChatLogoDoAtivo, NuxtLink }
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

test('PecaAtivo enxuto: ícone grande, ticker, classe, preço, o dia, o traço pequeno e o DY; nada mais', async () => {
  const html = await renderizar(PecaAtivo, { cartao: PETR4 }, registrados)
  const texto = textoDe(html)
  for (const n of ['PETR4', 'Petrobras PN', 'Ação', 'R$ 38,42', '+1,24%', 'hoje', 'fechamento de sexta, 04/12', '30 dias', '+6,81%', 'DY 12 meses', '11,80%'])
    assert.ok(texto.includes(n), `falta "${n}" em: ${texto}`)
  // saíram do desenho a pedido do dono: os outros destaques, o bloco da carteira, o "o que vem" em caixa e a fonte
  for (const n of ['P/L', 'No ano', 'Mínima 52 sem.', 'Na sua carteira', 'desde a compra', 'O que vem', 'B3 · fechamento de 04/12', 'Você não tem'])
    assert.ok(!texto.includes(n), `sobrou "${n}" em: ${texto}`)
  for (const classe of ['pat__carteira', 'pat__destaques', 'pat__vem', 'pat__fonte', 'pat__bandeira'])
    assert.doesNotMatch(html, new RegExp(`class="${classe}"`), classe)
  // a ordem: o ícone, o ticker, o preço, o traço e o DY no pé
  const ordem = ['pat__icone', 'pat__ticker', 'pat__preco', 'pat__traco', 'pat__rodape', 'pat__legenda'].map((k) => html.indexOf(k))
  assert.deepEqual([...ordem].sort((a, b) => a - b), ordem, `fora de ordem: ${ordem}`)
  // o ícone grande, raio 26, decorativo (o ticker está escrito embaixo)
  assert.match(html, /class="cld pat__icone" style="width:108px;height:108px;border-radius:26px;"/)
  assert.match(html, /<img src="https:\/\/icons\.brapi\.dev\/icons\/PETR4\.svg" alt(="")? class="nal__img"/)
  // o traço pequeno com <title>, sem guia nem bandeira; o período uma vez só
  assert.match(html, /<title>PETR4 em 30 dias: de R\$ 35,97 a R\$ 38,42<\/title>/)
  assert.doesNotMatch(html, /<line /)
  // fora o <title> do traço (para o leitor de tela), o período aparece uma vez só
  assert.equal((html.match(/>30 dias</g) ?? []).length, 1)
  assert.match(html, /pat__pilula--sobe/)
  // a posição e o "o que vem" viram a legenda de texto embaixo do cartão, fora do grupo
  assert.match(html, /<\/section><p class="pat__legenda">Você tem R\$ 11\.526 \(6,2% da carteira\) · Resultado do 4º tri dia 26\/02<\/p>/)
  const rotulo = rotuloDe(html)
  for (const n of ['PETR4', 'Petrobras PN', 'R$ 38,42', '+1,24% hoje', 'em 30 dias, +6,81%', 'DY 12 meses 11,80%']) assert.ok(rotulo.includes(n), `aria-label sem "${n}": ${rotulo}`)
})

test('PecaAtivo veste a cor do ativo: escura com tinta branca, clara com tinta escura, sem cor no carvão', async () => {
  // o verde da Petrobras: fundo escuro, a cor e o fim do degradê inline, a tinta suave calculada
  const escuro = await renderizar(PecaAtivo, { cartao: { ...PETR4, cor: '#008542' } }, registrados)
  const k = corDoAtivo.coresDoAtivo('#008542')
  assert.equal(k.modo, 'escuro')
  assert.match(escuro, /class="pat pat--escuro"/)
  assert.ok(escuro.includes(`--cor-do-ativo:${k.fundo};--cor-do-ativo-fim:${k.fundoFim};--pat-tinta-suave:${k.tintaSuave};`), escuro.slice(0, 400))
  // o amarelo do Banco do Brasil: fundo claro
  const claro = await renderizar(PecaAtivo, { cartao: { ...PETR4, ticker: 'BBAS3', cor: '#FCF000' } }, registrados)
  assert.match(claro, /class="pat pat--claro"/)
  assert.match(claro, /--cor-do-ativo:#[0-9a-f]{6};/)
  // sem cor, cor cinza ou cor fora do formato: o neutro, 100% token (nada inline)
  for (const cor of [undefined, '#808080', 'verde']) {
    const neutro = await renderizar(PecaAtivo, { cartao: { ...PETR4, cor } }, registrados)
    assert.match(neutro, /class="pat pat--neutro"/, String(cor))
    assert.doesNotMatch(neutro, /--cor-do-ativo:/, String(cor))
  }
  // o componente declara os tokens dos três modos e o degradê sai das duas variáveis
  const src = readFileSync(new URL('../app/components/chat/pecas/PecaAtivo.vue', import.meta.url), 'utf8')
  assert.match(src, /background: linear-gradient\(155deg, var\(--cor-do-ativo\) 0%, var\(--cor-do-ativo-fim\) 100%\)/)
  assert.match(src, /\.pat--neutro \{\s*--cor-do-ativo: var\(--nu-navy-2\);\s*--cor-do-ativo-fim: var\(--nu-navy\);\s*--pat-tinta: var\(--nu-cream-text\);/)
  assert.match(src, /\.pat--claro \{\s*--pat-tinta: var\(--nu-ink\);/)
  assert.match(src, /--pat-tinta: var\(--nu-white\);/)
  // a pílula quase branca com o texto de alta e queda dos tokens
  assert.match(src, /\.pat__pilula--sobe \{ color: var\(--nu-green-text\); \}/)
  assert.match(src, /\.pat__pilula--cai \{ color: var\(--nu-red-text\); \}/)
})

test('PecaAtivo usa o ícone que o servidor mandou (cartao.icone), até na cripto', async () => {
  const html = await renderizar(PecaAtivo, { cartao: { ...BTC, icone: 'https://icons.exemplo/btc.svg' } }, registrados)
  assert.match(html, /<img src="https:\/\/icons\.exemplo\/btc\.svg"/)
  // sem ícone e sem forma da B3: o tile de letra, sem pedir nada à rede
  const semIcone = await renderizar(PecaAtivo, { cartao: BTC }, registrados)
  assert.doesNotMatch(semIcone, /<img /)
  assert.match(semIcone, /class="nal"[^>]*>(<!--\[-->)?B(<!--\]-->)?<\/span>/)
  // URL que não é http(s) é ignorada
  assert.doesNotMatch(await renderizar(PecaAtivo, { cartao: { ...BTC, icone: 'javascript:alert(1)' } }, registrados), /javascript:/)
})

test('PecaAtivo: cripto em 24h, queda em vermelho, sem carteira não há legenda', async () => {
  const html = await renderizar(PecaAtivo, { cartao: BTC }, registrados)
  const texto = textoDe(html)
  assert.ok(texto.includes('R$ 534.120'))
  assert.ok(texto.includes('em 24h'))
  assert.ok(texto.includes('Cripto'))
  assert.match(html, /pat__pilula--cai/)
  assert.doesNotMatch(html, /class="pat__legenda"/)
  assert.doesNotMatch(html, /class="pat__rodape"/)
})

test('PecaAtivo: só o obrigatório, nada de buraco (sem traço, DY, legenda, classe, nome nem o dia)', async () => {
  const html = await renderizar(PecaAtivo, { cartao: MINIMO }, registrados)
  for (const classe of ['pat__traco', 'pat__rodape', 'pat__legenda', 'pat__dia', 'pat__classe', 'pat__nome']) assert.doesNotMatch(html, new RegExp(`class="${classe}"`), classe)
  assert.ok(textoDe(html).includes('R$ 128,40'))
  // só o "o que vem", sem posição: a legenda é ele sozinho
  const soProximo = await renderizar(PecaAtivo, { cartao: { ...MINIMO, proximo: 'data-com 12/12' } }, registrados)
  assert.match(soProximo, /<p class="pat__legenda">Data-com 12\/12<\/p>/)
})

test('PecaAtivo no carrossel: ícone um pouco menor, cartão e legenda nas linhas da faixa', async () => {
  const html = await renderizar(PecaAtivo, { cartao: PETR4, noCarrossel: true }, registrados)
  assert.match(html, /class="pta pta--carrossel"/)
  assert.match(html, /pat--carrossel/)
  assert.match(html, /style="width:96px;height:96px;border-radius:26px;"/)
  assert.match(html, /class="pat__legenda"/)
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
  // cada cartão no seu modo de cor; o ícone em todos
  assert.equal((html.match(/class="cld pat__icone"/g) ?? []).length, 3)
  const src = readFileSync(new URL('../app/components/chat/ChatCarrosselDeAtivos.vue', import.meta.url), 'utf8')
  assert.match(src, /scroll-snap-type: x mandatory/)
  assert.match(src, /@media \(hover: hover\) and \(pointer: fine\)/)
  assert.match(src, /prefers-reduced-motion/)
  // a mesma altura para todos: três linhas (cartão, legenda, Detalhar) e cada item nelas por subgrid
  assert.match(src, /grid-template-rows: 1fr auto auto;/)
  assert.match(src, /\.cca__item \{ grid-row: span 3; display: grid; grid-template-rows: subgrid;/)
  // o "Detalhar" de cada cartão leva ao ativo (a janelinha de espiar o pega)
  assert.equal((html.match(/<a href="\/asset\/[A-Z0-9]+" class="cca__detalhar" aria-label="Detalhar [A-Z0-9]+">/g) ?? []).length, 3)
})

test('ChatCarrosselDeAtivos: um cartão só não é carrossel; dez no máximo; nenhum, nada', async () => {
  const um = await renderizar(Carrossel, { cartoes: [PETR4] }, registrados)
  assert.doesNotMatch(um, /cca__faixa/)
  assert.match(um, /class="pta"/)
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
  // cor e ícone novos (06/12/2026): opcionais, só texto
  assert.equal(ehCartaoDeAtivo({ ...MINIMO, cor: '#008542', icone: 'https://icons.brapi.dev/icons/BOVA11.svg' }), true)
  assert.equal(ehCartaoDeAtivo({ ...MINIMO, cor: 42 }), false)
  assert.equal(ehCartaoDeAtivo({ ...MINIMO, icone: ['x'] }), false)
  assert.equal(FIGURINHAS.length, 23) // leva 3: 15 reações, 7 de situação e a aposentada (tests/chat-figurinhas.test.ts)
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
