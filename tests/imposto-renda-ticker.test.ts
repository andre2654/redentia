/**
 * /imposto-de-renda/{TICKER}: 50 mais líquidos, texto legal já citado no
 * repo, tipo de Bens e Direitos sem código que a Receita não publica, e
 * proventos só da base.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ANO_DO_CADASTRO, CADASTRO_IR, FONTES_DO_CADASTRO } from '../app/content/imposto-de-renda/cadastro.ts'
import { PRECO_TETO_FICHA } from '../server/data/preco-teto-lotes.ts'
import { destinoSemBarra } from '../server/utils/sem-barra.ts'
import { tipoDoSitemap } from '../server/utils/sitemap-xml.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'
import { TICKERS_IMPOSTO_RENDA, TICKERS_IMPOSTO_RENDA_PROCURADOS, pathsImpostoRenda, tickerNaListaImpostoRenda } from '../app/utils/impostoRendaLiquidos.ts'
import {
  URL_BENS_RECEITA,
  classeDoPapel,
  descricaoImpostoRenda,
  montarPaginaImpostoRenda,
  tituloImpostoRenda,
  type ClasseIr,
  type LinhaProventoIr,
} from '../app/utils/impostoRendaPagina.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

const TOPO = Object.entries(PRECO_TETO_FICHA)
  .sort((a, b) => b[1].volume - a[1].volume || a[0].localeCompare(b[0]))
  .slice(0, 50)
  .map(([ticker]) => ticker)

test('os 50 seguem a liquidez de PRECO_TETO_FICHA e pulam RZZI11, que não tem perfil', () => {
  assert.equal(TICKERS_IMPOSTO_RENDA.length, 50)
  const esperados = [...TOPO.filter((t) => t !== 'RZZI11'), 'XPML11']
  assert.deepEqual([...TICKERS_IMPOSTO_RENDA], esperados)
  assert.equal(TICKERS_IMPOSTO_RENDA[0], 'VALE3')
  assert.equal(tickerNaListaImpostoRenda('petr4'), true)
  assert.equal(tickerNaListaImpostoRenda('RZZI11'), false)
  assert.equal(tickerNaListaImpostoRenda('XPML11'), true)
  const todos = [...TICKERS_IMPOSTO_RENDA, ...TICKERS_IMPOSTO_RENDA_PROCURADOS]
  assert.deepEqual(pathsImpostoRenda(), todos.map((t) => `/imposto-de-renda/${t}`))
  const universo = new Map(todos.map((t) => [t, { aliasOf: t === 'PETR3' ? 'PETR4' : null }]))
  const paths = pathsImpostoRenda(universo)
  assert.equal(paths.includes('/imposto-de-renda/PETR3'), false)
  assert.equal(paths.length, todos.length - 1)
  assert.deepEqual(pathsImpostoRenda(new Map()), pathsImpostoRenda())
})

test('a segunda leva soma 212 tickers procurados, sem repetir os 50 e no formato de ticker', () => {
  assert.equal(TICKERS_IMPOSTO_RENDA_PROCURADOS.length, 212)
  const liquidos = new Set<string>(TICKERS_IMPOSTO_RENDA)
  const vistos = new Set<string>()
  for (const ticker of TICKERS_IMPOSTO_RENDA_PROCURADOS) {
    assert.match(ticker, /^[A-Z][A-Z0-9]{3}\d{1,2}$/, ticker)
    assert.equal(liquidos.has(ticker), false, `${ticker} já está nos 50`)
    assert.equal(vistos.has(ticker), false, `${ticker} repetido`)
    vistos.add(ticker)
    assert.equal(tickerNaListaImpostoRenda(ticker), true)
    // o title com CNPJ cabe com a marca em todo ticker da lista
    assert.ok(tituloImpostoRenda(ticker, true).length + SUFIXO_MARCA.length <= TETO_TITULO, ticker)
  }
  assert.equal(TICKERS_IMPOSTO_RENDA_PROCURADOS[0], 'SAPR4')
  assert.equal(tickerNaListaImpostoRenda('HGLG11'), true)
  // fora das duas listas segue 404
  assert.equal(tickerNaListaImpostoRenda('RZZI11'), false)
  assert.equal(tickerNaListaImpostoRenda('BOVA11'), false)
})

test('title cabe em 60 com a marca e a description fica entre 120 e 155', () => {
  const classes: ClasseIr[] = ['acao', 'fii', 'bdr', 'bonus', 'etf']
  for (const ticker of TICKERS_IMPOSTO_RENDA) {
    const title = tituloImpostoRenda(ticker)
    assert.ok(title.length + SUFIXO_MARCA.length <= TETO_TITULO, `${title} ${title.length}`)
    assert.match(title, new RegExp(`^Como declarar ${ticker} no Imposto de Renda$`))
    for (const classe of classes) {
      const desc = descricaoImpostoRenda(ticker, classe)
      assert.ok(desc.length >= 120 && desc.length <= TETO_DESCRICAO, `${classe} ${ticker} ${desc.length}`)
      assert.match(desc, /não é consultoria tributária/)
    }
  }
})

test('com o CNPJ no cadastro, o title e a description dizem CNPJ, e a página o mostra no alto', () => {
  const classes: ClasseIr[] = ['acao', 'fii', 'bdr', 'bonus', 'etf']
  for (const ticker of ['VALE3', 'TAEE11', 'XPML11', 'BOVA11']) {
    const title = tituloImpostoRenda(ticker, true)
    assert.equal(title, `${ticker} no Imposto de Renda: CNPJ e como declarar`)
    assert.ok(title.length + SUFIXO_MARCA.length <= TETO_TITULO, `${title} ${title.length}`)
    for (const classe of classes) {
      const desc = descricaoImpostoRenda(ticker, classe, true)
      assert.match(desc, new RegExp(`^CNPJ de ${ticker} para o IR e como declarar: `))
      assert.ok(desc.length >= 120 && desc.length <= TETO_DESCRICAO, `${classe} ${ticker} ${desc.length}`)
      assert.match(desc, /não é consultoria tributária/)
    }
  }
  const base = { ticker: 'PETR4', nome: 'Petrobras', classe: 'acao' as const, anoDoCadastro: 2026, hoje: '2026-11-24', rows: [] as const }
  const com = montarPaginaImpostoRenda({ ...base, cnpj: '33.000.167/0001-01' })
  assert.equal(com.cnpj, '33.000.167/0001-01')
  assert.equal(com.seo.title, 'PETR4 no Imposto de Renda: CNPJ e como declarar')
  // sem o CNPJ no cadastro, a página não promete o que não mostra
  const sem = montarPaginaImpostoRenda({ ...base, cnpj: null })
  assert.equal(sem.cnpj, null)
  assert.equal(sem.seo.title, 'Como declarar PETR4 no Imposto de Renda')
  assert.doesNotMatch(sem.seo.description, /CNPJ/)
  assert.match(ler('app/pages/imposto-de-renda/[ticker].vue'), /v-if="ir\.cnpj" class="ir-t__cnpj"/)
})

/** A página de um papel da lista, montada como o useImpostoRendaTicker monta. */
function paginaDe(ticker: string) {
  const papel = CADASTRO_IR[ticker]!
  return montarPaginaImpostoRenda({
    ticker, ...papel, classe: classeDoPapel(papel.tipo), fontes: FONTES_DO_CADASTRO, anoDoCadastro: ANO_DO_CADASTRO, rows: [], hoje: '2026-12-23',
  })
}
const corrido = (paragrafos: { texto: string }[][]) => paragrafos.map((p) => p.map((x) => x.texto).join('')).join('\n')
const secao = (ticker: string, id: string) => corrido(paginaDe(ticker).secoes.find((s) => s.id === id)?.paragrafos ?? [])

test('a classe, o nome e o CNPJ saem do cadastro fixo, sem perguntar à API', () => {
  const classe = (ticker: string) => classeDoPapel(CADASTRO_IR[ticker]!.tipo)
  assert.deepEqual(['PETR3', 'PETR4', 'UNIP6', 'TAEE11'].map(classe), ['acao', 'acao', 'acao', 'acao'])
  assert.deepEqual(['HGLG11', 'AURA33', 'PINE14'].map(classe), ['fii', 'bdr', 'bonus'])
  const loader = ler('app/composables/useImpostoRendaTicker.ts')
  assert.match(loader, /import\('~\/content\/imposto-de-renda\/cadastro'\)/)
  assert.doesNotMatch(loader, /acaoFetchOverview|scrape_extras/)
})

test('o CNPJ vem com o nome registrado e o dia do cadastro da CVM', () => {
  assert.match(secao('RIAA3', 'bens'), /O CNPJ é 08\.402\.943\/0001-52, em nome de GUARARAPES CONFECÇÕES SA, no cadastro de companhias abertas da CVM de \d{2}\/\d{2}\/\d{4}\./)
  assert.match(secao('HGLG11', 'bens'), /O CNPJ é 11\.728\.688\/0001-47, em nome de PÁTRIA LOG .*, no registro de fundos da CVM de /)
  // a empresa estrangeira do BDR só está no formulário cadastral
  assert.match(secao('AURA33', 'bens'), /em nome de AURA MINERALS INC\., no formulário cadastral da CVM de /)
})

test('quem manda o informe: escriturador na ação, administrador no fundo, e a frase geral quando a CVM não diz', () => {
  assert.match(secao('ITSA4', 'informe'), /^O informe de rendimentos de ITSA4 vem da Itaú Corretora de Valores, o escriturador da empresa segundo o formulário cadastral da CVM de \d{2}\/\d{2}\/\d{4}\./)
  assert.match(secao('PETR4', 'informe'), /vem do Banco Bradesco, o escriturador da empresa/)
  assert.match(secao('AURA33', 'informe'), /vem do Banco Bradesco, o escriturador dos BDRs/)
  assert.match(secao('MXRF11', 'informe'), /^O informe de rendimentos de MXRF11 vem do BTG Pactual Serviços Financeiros, o administrador do fundo segundo o registro de fundos da CVM de /)
  assert.match(secao('MXRF11', 'informe'), /art\. 4º da Lei 9\.779\/1999/)

  assert.match(secao('BRSR6', 'informe'), /^Quem manda é o banco escriturador da empresa; o nome vem no próprio informe\./)
  assert.doesNotMatch(secao('BRSR6', 'informe'), / vem d[ao] |segundo o/)

  // quem trocou no ano ouve os dois nomes, porque podem chegar dois informes
  assert.match(secao('ABEV3', 'informe'), /vem do Itaú Unibanco, .*\nNo começo de 2026, era o Banco Bradesco\. Se um informe não trouxer o ano inteiro, procure também o outro\./)
  assert.doesNotMatch(secao('ITSA4', 'informe'), /No começo de/)
})

test('bônus de subscrição não é ação: sem dividendo, sem JCP e sem a isenção de R$ 20 mil', () => {
  const p = paginaDe('PINE14')
  assert.equal(p.classeRotulo, 'Bônus de subscrição')
  assert.equal(p.seo.title, 'PINE14 no Imposto de Renda: CNPJ e como declarar')
  assert.deepEqual(p.secoes.map((s) => s.id), ['bens', 'ganho'])
  assert.match(secao('PINE14', 'bens'), /Exceto Ações e Fundos/)
  assert.match(secao('PINE14', 'ganho'), /A isenção de vendas de até R\$ 20 mil no mês é para ações/)
  assert.match(p.faq.map((f) => f.a).join(' '), /não paga dividendo nem JCP/)
})

test('as 262 páginas saem inteiras: sem buraco no texto, sem travessão, com as metas no tamanho', () => {
  for (const ticker of Object.keys(CADASTRO_IR)) {
    const p = paginaDe(ticker)
    const tudo = JSON.stringify(p)
    assert.doesNotMatch(tudo, /undefined|null,\s*"texto"|\[object|  |\.\.|[—–]/, ticker)
    assert.equal(p.cnpj, CADASTRO_IR[ticker]!.cnpj, ticker)
    assert.ok(p.seo.title.length + SUFIXO_MARCA.length <= TETO_TITULO, ticker)
    assert.ok(p.seo.description.length >= 120 && p.seo.description.length <= TETO_DESCRICAO, `${ticker} ${p.seo.description.length}`)
    assert.equal(new Set(p.secoes.map((s) => s.id)).size, p.secoes.length, ticker)
  }
})

test('proventos do ano saem só da base, com data de pagamento até hoje', () => {
  const pago = montarPaginaImpostoRenda({
    ticker: 'PETR4',
    nome: 'Petrobras',
    classe: 'acao',
    cnpj: '33.000.167/0001-01',
    anoDoCadastro: 2026,
    hoje: '2026-11-24',
    rows: [
      { payDate: '2026-06-15', rate: 0.5, label: 'Dividendo' },
      { payDate: '2026-08-20', rate: 0.21, label: 'JCP' },
      { payDate: '2026-12-20', rate: 1, label: 'JCP' },
      { payDate: '2025-12-01', rate: 2, label: 'Dividendo' },
      { payDate: '', rate: 3, label: 'Dividendo' },
    ],
  })
  assert.deepEqual(pago.proventos.linhas, [
    ['20 ago 2026', 'JCP', 'R$ 0,21'],
    ['15 jun 2026', 'Dividendo', 'R$ 0,50'],
  ])
  assert.match(pago.proventos.nota, /base de proventos/)
  assert.match(JSON.stringify(pago), /33\.000\.167\/0001-01/)
  assert.equal(pago.secoes.some((s) => s.id === 'jcp'), true)

  const semCnpj = montarPaginaImpostoRenda({
    ticker: 'VALE3', nome: 'Vale', classe: 'acao', cnpj: null, anoDoCadastro: 2026, hoje: '2026-11-24', rows: [],
  })
  assert.match(JSON.stringify(semCnpj.secoes), /não traz o CNPJ/)
  assert.equal(semCnpj.proventos.linhas.length, 0)
  assert.match(semCnpj.proventos.vazio ?? '', /não registra provento de VALE3/)

  const fora = montarPaginaImpostoRenda({
    ticker: 'ITUB4', nome: 'Itaú', classe: 'acao', cnpj: null, anoDoCadastro: 2026, hoje: '2026-11-24', rows: null,
  })
  assert.equal(fora.proventos.linhas.length, 0)
  assert.match(fora.proventos.vazio ?? '', /não está disponível/)
  assert.doesNotMatch(JSON.stringify(fora.proventos), /R\$/)
})

// de janeiro a maio se declara o ano que acabou. Pelo relógio, a tabela sumiria
// no dia 1º, e em março listaria o que ainda não se declara
test('na temporada a página segue no ano do cadastro, com o ano inteiro na tabela', () => {
  const doBanco: LinhaProventoIr[] = [
    { payDate: '2027-03-01', rate: 0.3, label: 'JCP' },
    { payDate: '2027-01-01', rate: 0.1, label: 'JCP' },
    { payDate: '2026-12-28', rate: 0.25, label: 'JCP' },
    { payDate: '2026-06-15', rate: 0.5, label: 'Dividendo' },
    { payDate: '2025-12-30', rate: 2, label: 'Dividendo' },
  ]
  const em = (hoje: string, rows = doBanco) => montarPaginaImpostoRenda({
    ticker: 'PETR4', nome: 'Petrobras', classe: 'acao', cnpj: null, anoDoCadastro: 2026, hoje, rows,
  })
  const dias = (hoje: string) => em(hoje).proventos.linhas.map(([dia]) => dia)
  // com o ano aberto, só o que já foi pago
  assert.deepEqual(dias('2026-12-23'), ['15 jun 2026'])
  assert.match(em('2026-12-23').proventos.nota, /pagamento em 2026, até 23 dez 2026, na base/)
  assert.match(em('2026-12-23', []).proventos.vazio ?? '', /pagamento em 2026 até 23 dez 2026\.$/)

  for (const hoje of ['2027-01-01', '2027-03-20', '2027-05-31']) {
    const { proventos, faq } = em(hoje)
    assert.equal(proventos.titulo, 'Proventos de PETR4 pagos em 2026', hoje)
    assert.deepEqual(dias(hoje), ['28 dez 2026', '15 jun 2026'], hoje)
    assert.equal(proventos.ultimo, '2026-12-28', hoje)
    assert.match(proventos.nota, /pagamento em 2026, na base/, 'ano encerrado não tem "até hoje"')
    assert.match(em(hoje, []).proventos.vazio ?? '', /pagamento em 2026\.$/, hoje)
    assert.equal(faq.at(-1)?.q, 'Quais proventos de PETR4 pagos em 2026 a página lista?')
    assert.match(faq.at(-1)?.a ?? '', /^A tabela lista 2 pagamentos de PETR4 em 2026,/)
    assert.doesNotMatch(JSON.stringify([proventos, faq]), /2027/, hoje)
  }
})

test('cada classe cita a regra já usada no site e não inventa código de grupo', () => {
  const base = { nome: 'Papel', cnpj: null, anoDoCadastro: 2026, hoje: '2026-11-24', rows: [] as const }
  const acao = montarPaginaImpostoRenda({ ...base, ticker: 'PETR4', classe: 'acao' })
  const fii = montarPaginaImpostoRenda({ ...base, ticker: 'KNCR11', classe: 'fii' })
  const bdr = montarPaginaImpostoRenda({ ...base, ticker: 'AURA33', classe: 'bdr' })
  const etf = montarPaginaImpostoRenda({ ...base, ticker: 'BOVA11', classe: 'etf' })
  const texto = (p: typeof acao) => JSON.stringify(p)

  assert.match(texto(acao), /Lei 15\.270\/2025/)
  assert.match(texto(acao), /17,5%/)
  assert.match(texto(acao), /Lei Complementar 224\/2025/)
  assert.match(texto(acao), /R\$ 20\.000/)
  assert.match(texto(acao), /6015/)
  assert.match(texto(acao), /linha 9/)
  assert.match(texto(acao), /linha 6/)
  assert.equal(acao.secoes.some((s) => s.id === 'jcp'), true)

  assert.match(texto(fii), /Lei 11\.033\/2004/)
  assert.match(texto(fii), /100 cotistas/)
  assert.match(texto(fii), /10%/)
  assert.match(texto(fii), /Lei 8\.668\/1993/)
  assert.match(texto(fii), /20%/)
  assert.equal(fii.secoes.some((s) => s.id === 'jcp'), false)

  assert.match(texto(bdr), /não tem a isenção do dividendo de ação brasileira/)
  assert.match(texto(bdr), /não paga JCP/)
  assert.match(texto(bdr), /sem a isenção de vendas de até R\$ 20 mil/)
  assert.equal(bdr.secoes.some((s) => s.id === 'jcp'), false)

  assert.match(texto(etf), /não vale para ETF/)
  assert.match(texto(etf), /paga 15%/)
  assert.equal(etf.secoes.some((s) => s.id === 'jcp'), false)

  for (const p of [acao, fii, bdr, etf]) {
    const cru = texto(p)
    assert.match(cru, /Conteúdo educativo/)
    assert.match(cru, /Não é consultoria tributária/)
    assert.match(cru, /não é recomendação de compra ou venda/)
    assert.match(cru, new RegExp(URL_BENS_RECEITA.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.doesNotMatch(cru, /grupo\s+\d/i)
    assert.doesNotMatch(cru, /código\s+(?!6015\b)\d/i)
    assert.doesNotMatch(cru, /\b(recomendamos|recomendo|vale a pena|compre agora)\b/i)
    assert.equal(p.faq.length >= 4, true)
  }
})

test('a página, o sitemap e o link em /dividendos ficam na lista', () => {
  const pagina = ler('app/pages/imposto-de-renda/[ticker].vue')
  const dividendos = ler('app/pages/dividendos/[ticker].vue')
  const sitemap = ler('server/utils/sitemap-xml.ts')
  const cfg = ler('nuxt.config.ts')
  assert.match(pagina, /usePageSeo\(/)
  assert.match(pagina, /tickerNaListaImpostoRenda/)
  assert.match(pagina, /NuFaqAccordion/)
  assert.match(pagina, /\/dividendos\/\$\{ticker\}/)
  assert.match(pagina, /\/calculadora\/imposto-renda/)
  assert.match(pagina, /to="\/jcp"/)
  assert.match(pagina, /ir\.aviso/)
  // a trilha leva ao índice, no dado estruturado e na tela
  assert.match(pagina, /\{ name: 'Imposto de Renda', path: '\/imposto-de-renda' \},\s*\{ name: ticker, path: `\/imposto-de-renda\/\$\{ticker\}` \}/)
  assert.match(pagina, /breadcrumbs: trilha/)
  assert.match(pagina, /<NuTrilha :crumbs="trilha" \/>/)
  assert.match(ler('app/utils/impostoRendaPagina.ts'), /Não é consultoria tributária/)
  assert.match(dividendos, /tickerNaListaImpostoRenda\(ticker\)/)
  assert.match(dividendos, /\/imposto-de-renda\/\$\{ticker\}/)
  assert.equal(tipoDoSitemap('imposto-de-renda.xml'), 'imposto-de-renda')
  assert.match(sitemap, /'imposto-de-renda': \['imposto-de-renda'\]/)
  assert.match(cfg, /'\/sitemaps\/imposto-de-renda\.xml': \{ isr: 3600 \}/)
  assert.match(ler('server/utils/site-pages.ts'), /id: 'imposto-de-renda'/)
  assert.match(ler('server/middleware/cache-sessao.ts'), /'\/imposto-de-renda\/', HORA/)
  assert.match(ler('server/routes/llms.txt.ts'), /\/imposto-de-renda\/PETR4/)
  assert.equal(destinoSemBarra('/imposto-de-renda/petr4/'), '/imposto-de-renda/PETR4')
  assert.equal(destinoSemBarra('/imposto-de-renda/petr4/?x=1'), '/imposto-de-renda/PETR4?x=1')
  assert.equal(destinoSemBarra('/imposto-de-renda/PETR4'), null)
})
