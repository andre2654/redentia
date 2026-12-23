/**
 * /imposto-de-renda, o índice: a lista inteira, a busca que filtra na hora, os
 * passos com o que não muda de um ano para o outro, e o registro no sitemap, na
 * busca do site, no llms.txt e no cache. A página montada fica em
 * imposto-renda-montagem.test.ts.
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
  assert.equal(achados('ação')?.length, achados('ações')?.length)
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

// trocas de código entre 2024 e 2026, que os arquivos da CVM não ligam ao papel
// de agora: a lista, com o dia de cada uma, está no script que gera o cadastro
test('os códigos trocados nos últimos anos acham o papel de agora, e a tela fica sabendo', () => {
  const trocas: Record<string, string> = {
    ARZZ3: 'AZZA3', SOMA3: 'AZZA3', TRPL4: 'ISAE4', CCRO3: 'MOTV3', NTCO3: 'NATU3', BRFS3: 'MBRF3', MRFG3: 'MBRF3',
    LVTC3: 'WDCN3', EMBR3: 'EMBJ3', PETZ3: 'AUAU3', AXIA5: 'AXIA3', AXIA6: 'AXIA3',
  }
  for (const [velho, novo] of Object.entries(trocas)) {
    assert.deepEqual(achados(velho), [novo], velho)
    assert.deepEqual(achados(`${velho.toLowerCase()} imposto de renda`), [novo], velho)
    assert.equal(buscarPapel(velho)?.[0]?.deAntes, true, velho)
  }
  assert.ok(buscarPapel('eletrobras')?.every((p) => p.deAntes))
  assert.ok(buscarPapel('axia')?.every((p) => !p.deAntes))
  // o CNPJ é o da empresa de agora, não o da que foi incorporada
  assert.equal(buscarPapel('BRFS3')?.[0]?.cnpj, CADASTRO_IR.MBRF3!.cnpj)
})

test('a busca entende a frase: vale o código, ou o nome sem as palavras do assunto', () => {
  for (const q of ['itsa4 imposto de renda', 'cnpj itsa4 para imposto de renda', 'qual o cnpj da ITSA4?', 'como declarar itsa4 no ir 2027', 'informe de rendimentos itsa4', 'cnpj itsa 4']) {
    assert.deepEqual(achados(q), ['ITSA4'], q)
  }
  // o F do mercado fracionário e o ponto que outros sites põem
  assert.deepEqual([achados('ITSA4F'), achados('petr4f'), achados('petr4.sa')], [['ITSA4'], ['PETR4'], ['PETR4']])
  assert.deepEqual(achados('itsa4 e petr4'), ['ITSA4', 'PETR4'])
  for (const q of ['ação petrobras', 'qual o cnpj da petrobras', 'petrobras imposto de renda', 'ações da petrobras']) {
    assert.deepEqual(achados(q), ['PETR3', 'PETR4'], q)
  }
  assert.equal(achados('cnpj do banco do brasil')?.[0], 'BBAS3')
  assert.deepEqual(achados('c&a imposto de renda'), ['CEAB3'])
  // palavra do assunto que também é nome de fundo continua achando o fundo
  for (const q of ['maxi renda', 'cnpj da maxi renda', 'maxi renda imposto de renda']) assert.deepEqual(achados(q), ['MXRF11'], q)
  assert.deepEqual(achados('kinea rendimentos'), ['KNCR11'])
  // a marca que a pessoa conhece
  assert.deepEqual([achados('magalu'), achados('vivo'), achados('rd saúde')], [['MGLU3'], ['VIVT3'], ['RADL3']])
  // a nota de corretagem inteira, com o nome colado e a sigla do segmento
  assert.deepEqual([achados('PETROBRAS PN N2'), achados('VALE ON NM'), achados('ITAUUNIBANCO PN N1')], [['PETR4'], ['VALE3'], ['ITUB4']])
})

test('enquanto a pessoa termina de escrever o assunto, o resultado não some', () => {
  const frase = 'petrobras imposto de renda 2027'
  for (let i = 'petrobras'.length; i <= frase.length; i++) assert.deepEqual(achados(frase.slice(0, i)), ['PETR3', 'PETR4'], frase.slice(0, i))
})

test('fora da lista não há resultado parecido, e sem papel na frase vale a lista inteira', () => {
  for (const q of ['BOVA11', 'BOVA11F', 'xyz', 'AAPL34', '99.999.999/0001-99', '0001-15', 'cnpj xyz', 'tesouro selic']) assert.deepEqual(achados(q), [], q)
  for (const q of ['', '   ', 'cnpj', 'CNPJ ', '.', 'imposto de renda', 'como declarar', 'informe de rendimentos 2026']) assert.equal(achados(q), null, q)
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

test('a página não pede nada à rede, nem a página de cada papel antes de a pessoa apontar para ela', () => {
  const pagina = ler('app/pages/imposto-de-renda/index.vue')
  assert.match(pagina, /usePageSeo\(/)
  assert.match(pagina, /prefetch-on="interaction"/)
  assert.doesNotMatch(pagina, /ClientOnly|useFetch|\$fetch|\/api\/|<form[\s>]/)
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
