/**
 * /imposto-de-renda, o índice: a lista inteira, a busca que filtra na hora, os
 * passos com o que não muda de um ano para o outro, e o registro no sitemap, na
 * busca do site, no llms.txt e no cache.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  IR_DADO_EM,
  IR_DESCRIPTION,
  IR_GRUPOS,
  IR_PASSOS,
  IR_PATH,
  IR_TITLE,
  buscarPapel,
} from '../app/content/imposto-de-renda/indice.ts'
import { CADASTRO_IR, FONTES_DO_CADASTRO } from '../app/content/imposto-de-renda/cadastro.ts'
import { indiceDePaginas, paginasQueCasam } from '../app/utils/buscaPaginas.ts'
import { pathsImpostoRenda } from '../app/utils/impostoRendaLiquidos.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'
import { destinoSemBarra } from '../server/utils/sem-barra.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const achados = (q: string) => buscarPapel(q)?.map((p) => p.ticker) ?? null

test('a lista tem todos os papéis, cada um no seu grupo, de A a Z', () => {
  const [acoes, fundos] = IR_GRUPOS
  assert.deepEqual(IR_GRUPOS.map((g) => g.id), ['acoes', 'fundos'])
  assert.deepEqual([acoes!.papeis.length, fundos!.papeis.length], [187, 75])
  for (const g of IR_GRUPOS) {
    const tickers = g.papeis.map((p) => p.ticker)
    assert.deepEqual(tickers, [...tickers].sort())
    for (const p of g.papeis) assert.equal(p.cnpj, CADASTRO_IR[p.ticker]!.cnpj, p.ticker)
  }
  const todos = IR_GRUPOS.flatMap((g) => g.papeis.map((p) => `${IR_PATH}/${p.ticker}`))
  assert.deepEqual(todos.sort(), pathsImpostoRenda().sort())
})

test('a busca acha pelo código, pelo nome, pela razão social e pelo CNPJ', () => {
  assert.deepEqual(achados('petr'), ['PETR3', 'PETR4', 'RECV3'], 'o código antes do nome')
  assert.deepEqual(achados(' itsa4 '), ['ITSA4'])
  assert.deepEqual(achados('Itaúsa'), ['ITSA3', 'ITSA4'])
  assert.deepEqual(achados('itausa'), ['ITSA3', 'ITSA4'])
  assert.equal(achados('banco do brasil')?.[0], 'BBAS3')
  assert.equal(achados('b3')?.[0], 'B3SA3')
  assert.deepEqual(achados('rede dor'), ['RDOR3'])
  assert.deepEqual(achados("Rede D’Or"), ['RDOR3'])
  assert.deepEqual(achados('m dias'), ['MDIA3'])
  // o informe traz a razão social, que nem sempre lembra o nome da empresa
  assert.deepEqual(achados('guararapes'), ['RIAA3'])
  assert.deepEqual(achados('61.532.644/0001-15'), ['ITSA3', 'ITSA4'])
  assert.deepEqual(achados('61532644'), ['ITSA3', 'ITSA4'])
  assert.deepEqual(achados('11.728.688'), ['HGLG11'])
  assert.deepEqual(achados('2154'), ['AZZA3'])
  // "cnpj" é o que a pessoa procura, não o nome do papel
  assert.deepEqual(achados('itsa4 cnpj'), ['ITSA4'])
  assert.deepEqual(achados('CNPJ da Vale'), ['VALE3'])
  // a nota de corretagem escreve o tipo junto do nome
  assert.deepEqual(achados('PETROBRAS PN'), ['PETR4'])
  assert.deepEqual(achados('VALE ON'), ['VALE3'])
  assert.deepEqual(achados('taesa unt'), ['TAEE11'])
  assert.deepEqual(achados('fundos imobiliários')?.length, 75)
  // letra solta não casa com qualquer palavra da razão social
  assert.deepEqual(achados('c&a'), ['CEAB3'])
  assert.deepEqual(achados('plano e plano'), ['PLPL3'])
})

// quem declara copia do ano passado, com o nome e o código que valiam lá
test('o nome e o código de antes acham o papel de agora', () => {
  assert.deepEqual(achados('Eletrobras'), ['AXIA3', 'AXIA7'])
  assert.deepEqual(achados('ELET3'), ['AXIA3', 'AXIA7'])
  assert.deepEqual(achados('ccr'), ['MOTV3'])
  assert.deepEqual(achados('GUAR3'), ['RIAA3'])
  assert.deepEqual(achados('CPLE6'), ['CPLE3'])
  assert.deepEqual(achados('mall11'), ['PMLL11'])
  // o teclado do celular separa a letra do número
  assert.deepEqual(achados('itsa 4'), ['ITSA4'])
})

test('fora da lista não há resultado parecido, e sem nada digitado vale a lista inteira', () => {
  for (const q of ['BOVA11', 'xyz', 'AAPL34', '99.999.999/0001-99', '0001-15']) assert.deepEqual(achados(q), [], q)
  for (const q of ['', '   ', 'cnpj', 'CNPJ ', '.']) assert.equal(achados(q), null, q)
})

test('title e description cabem; os passos não têm código, linha nem data que muda', () => {
  assert.ok(IR_TITLE.length + SUFIXO_MARCA.length <= TETO_TITULO, String(IR_TITLE.length))
  assert.ok(IR_DESCRIPTION.length >= 120 && IR_DESCRIPTION.length <= TETO_DESCRICAO, String(IR_DESCRIPTION.length))
  assert.ok(IR_DESCRIPTION.includes(String(Object.keys(CADASTRO_IR).length)))
  assert.ok(IR_PASSOS.length >= 3 && IR_PASSOS.length <= 4)
  const texto = IR_PASSOS.map((p) => `${p.title} ${p.html}`).join(' ')
  assert.doesNotMatch(texto, /20\d\d|c[óo]digo|grupo|linha \d|R\$|[—–<]/i)
  assert.doesNotMatch(texto, /recomend|vale a pena|gr[áa]tis|isso/i)
  assert.equal(IR_DADO_EM, Object.values(FONTES_DO_CADASTRO).map((f) => f.data).sort().at(-1))
})

test('a página abre com a busca, traz a lista no HTML do servidor e não abre nada sozinha', () => {
  const pagina = ler('app/pages/imposto-de-renda/index.vue')
  assert.match(pagina, /usePageSeo\(/)
  assert.match(pagina, /<template #title>\{\{ IR_TITLE \}\}<\/template>/)
  assert.match(pagina, /type="search"/)
  assert.match(pagina, /v-for="g in grupos"/)
  assert.match(pagina, /:to="`\$\{IR_PATH\}\/\$\{p\.ticker\}`"/)
  // 262 links: a página de cada papel só desce quando a pessoa aponta para ela
  assert.match(pagina, /prefetch-on="interaction"/)
  assert.doesNotMatch(pagina, /ClientOnly|useFetch|\$fetch|\/api\/|<form[\s>]/)
  // o caminho do passo a passo e da conta do imposto continua a um toque
  assert.match(pagina, /\/guias\/como-declarar-investimentos-no-ir/)
  assert.match(pagina, /\/calculadora\/imposto-renda/)
  assert.match(pagina, /não é recomendação de compra ou venda/i)
})

test('o índice está no sitemap, na busca do site, no llms.txt e no cache', () => {
  assert.match(ler('server/utils/site-pages.ts'), /pages: \[\{ path: IR_PATH, title: IR_TITLE, description: IR_DESCRIPTION, lastmod: IR_DADO_EM \}, \.\.\.impostoRenda\]/)
  assert.match(ler('server/middleware/cache-sessao.ts'), /'\/imposto-de-renda': HORA/)

  const llms = ler('server/routes/llms.txt.ts')
  assert.match(llms, /\$\{o\}\/imposto-de-renda\)/)
  // a contagem é de papéis: o índice, que entra na mesma família, não conta
  assert.match(llms, /const nImpostoRenda = pathsImpostoRenda\(\)\.length/)
  assert.doesNotMatch(llms, /só para os mais líquidos/)

  const paginas = indiceDePaginas()
  for (const q of ['cnpj', 'imposto de renda', 'declarar', 'informe']) {
    assert.ok(paginasQueCasam(q, paginas).some((p) => p.href === IR_PATH), q)
  }
  assert.deepEqual(paginasQueCasam('petr4', paginas), [])

  assert.equal(destinoSemBarra('/imposto-de-renda/'), IR_PATH)
  assert.equal(destinoSemBarra('/imposto-de-renda'), null)
})
