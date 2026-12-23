/**
 * /estudos/imposto-sobre-dividendos-2026: os números da página saem todos do
 * arquivo de conteúdo. Este teste prende a conta (R$ 50 mil dividido pelo
 * dividendo do mês, vezes o preço), a ordem da tabela e os três números do
 * topo, para que uma atualização de dado não deixe frase e tabela em desacordo.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'
import {
  COLUNAS_ESTUDO,
  EMPRESAS,
  ESTUDO_DESCRIPTION,
  ESTUDO_FAQ,
  ESTUDO_LINKS,
  ESTUDO_PATH,
  ESTUDO_TITLE,
  LIMITE_MENSAL,
  LINHAS_ESTUDO,
  abaixoDe,
  acoesParaOLimite,
  linhasDaTabela,
  medianaDaPosicao,
  mesPorExtenso,
  posicaoParaOLimite,
  reaisCurto,
} from '../app/content/estudos/imposto-dividendos-2026.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('a conta: R$ 50 mil dividido pelo dividendo do mês, vezes o preço', () => {
  assert.equal(LIMITE_MENSAL, 50_000)
  const cpfl = LINHAS_ESTUDO.find((l) => l.ticker === 'CPFE3')!
  assert.equal(Math.round(acoesParaOLimite(cpfl)), 13_399)
  assert.ok(Math.abs(posicaoParaOLimite(cpfl) - 557_679) < 50)
  const petr = LINHAS_ESTUDO.find((l) => l.ticker === 'PETR4')!
  // os dois dividendos de dezembro somados
  assert.ok(Math.abs(petr.dividendo - 1.681926) < 1e-6)
  assert.equal(Math.round(acoesParaOLimite(petr)), 29_728)
})

test('a tabela tem uma linha por empresa, da menor posição para a maior', () => {
  assert.equal(LINHAS_ESTUDO.length, 29)
  assert.equal(new Set(LINHAS_ESTUDO.map((l) => l.ticker.slice(0, 4))).size, 29)
  const posicoes = LINHAS_ESTUDO.map(posicaoParaOLimite)
  assert.deepEqual(posicoes, [...posicoes].sort((a, b) => a - b))
  for (const l of LINHAS_ESTUDO) {
    assert.match(l.ticker, /^[A-Z]{4}\d{1,2}$/)
    assert.match(l.mes, /^2026-(0[1-9]|1[0-2])$/)
    assert.ok(l.dividendo > 0 && l.preco > 0, l.ticker)
  }
  const tabela = linhasDaTabela()
  assert.equal(tabela.length, 29)
  assert.equal(tabela[0]!.length, COLUNAS_ESTUDO.length)
  assert.deepEqual(tabela[0], ['CPFL Energia (CPFE3)', 'dezembro, agendado', 'R$ 3,7315', '13.399', 'R$ 557.679'])
  assert.equal(mesPorExtenso('2026-09'), 'setembro')
})

test('os números do topo saem da tabela e batem com o texto', () => {
  // mediana de R$ 3,8 milhões; nenhuma abaixo de R$ 500 mil; duas abaixo de R$ 1 milhão; sete abaixo de R$ 2 milhões
  assert.equal(reaisCurto(medianaDaPosicao()), 'R$ 3,8 milhões')
  assert.equal(abaixoDe(500_000), 0)
  assert.equal(abaixoDe(1_000_000), 2)
  assert.equal(abaixoDe(2_000_000), 7)
  assert.match(ESTUDO_DESCRIPTION, /R\$ 3,8 milhões/)
  assert.equal(reaisCurto(557_679), 'R$ 558 mil')
  assert.equal(reaisCurto(1_176_032), 'R$ 1,2 milhão')
  assert.equal(reaisCurto(1_000_000), 'R$ 1 milhão')
  assert.equal(reaisCurto(2_000_000), 'R$ 2 milhões')
  // as 74 empresas do índice fecham a conta
  assert.equal(EMPRESAS.comDividendoSujeito + EMPRESAS.soJcpOuIsento + EMPRESAS.semProvento, EMPRESAS.total)
  // 29 na tabela mais a que tem data de pagamento a definir
  assert.equal(LINHAS_ESTUDO.length + 1, EMPRESAS.comDividendoSujeito)
})

test('title, description, perguntas e links', () => {
  assert.ok(ESTUDO_TITLE.length + SUFIXO_MARCA.length <= TETO_TITULO, String(ESTUDO_TITLE.length))
  assert.ok(ESTUDO_DESCRIPTION.length >= 120 && ESTUDO_DESCRIPTION.length <= TETO_DESCRICAO, String(ESTUDO_DESCRIPTION.length))
  assert.ok(ESTUDO_FAQ.length >= 4)
  for (const link of ESTUDO_LINKS) assert.match(link.to, /^\//)
})

test('a página, o sitemap, o cache e o endereço antigo da tabela', () => {
  const pagina = ler('app/pages/estudos/imposto-sobre-dividendos-2026.vue')
  assert.match(pagina, /usePageSeo\(/)
  assert.match(pagina, /REGRA_DIVIDENDO/)
  assert.match(pagina, /AVISO_ESTUDO/)
  assert.match(pagina, /NuFaqAccordion/)
  assert.doesNotMatch(pagina, /—/)
  assert.doesNotMatch(ler('app/content/estudos/imposto-dividendos-2026.ts'), /—/)
  assert.match(ler('server/utils/site-pages.ts'), /path: ESTUDO_PATH/)
  assert.match(ler('server/middleware/cache-sessao.ts'), /'\/estudos\/imposto-sobre-dividendos-2026': HORA/)
  assert.equal(ESTUDO_PATH, '/estudos/imposto-sobre-dividendos-2026')
  // /estudo/<algo> é do B2B; /estudos/ (plural) fica na Aportou
  assert.match(ler('server/utils/destino-b2b.ts'), /\\\/estudo\\\/\[\^\/\?\]/)
  // a tabela fica na página: não há arquivo para baixar, e quem guardou o endereço dele chega aqui
  assert.match(pagina, /<CalcTableCard :columns="COLUNAS_ESTUDO" :rows="linhas"/)
  assert.doesNotMatch(pagina, /\.csv|\bdownload\b/i)
  assert.ok(!existsSync(new URL(`../public${ESTUDO_PATH}.csv`, import.meta.url)), 'o arquivo venceria o redirecionamento')
  assert.match(ler('nuxt.config.ts'), /'\/estudos\/imposto-sobre-dividendos-2026\.csv': \{ redirect: \{ to: '\/estudos\/imposto-sobre-dividendos-2026', statusCode: 301 \} \}/)
})
