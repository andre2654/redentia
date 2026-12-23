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
  DADO_EM,
  EMPRESAS,
  ESTUDO_DESCRIPTION,
  ESTUDO_FAQ,
  ESTUDO_LINKS,
  ESTUDO_PATH,
  ESTUDO_TITLE,
  LIMITE_MENSAL,
  LINHAS_ESTUDO,
  PRECO_EM,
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
  assert.equal(acoesParaOLimite(cpfl), 44_318)
  assert.equal(Math.round(posicaoParaOLimite(cpfl)), 1_850_720)
  const petr = LINHAS_ESTUDO.find((l) => l.ticker === 'PETR4')!
  // os dois dividendos de dezembro somados
  assert.ok(Math.abs(petr.dividendo - 1.681926) < 1e-6)
  assert.equal(acoesParaOLimite(petr), 29_728)
  // R$ 1 por ação: 50 mil ações dão R$ 50 mil exatos e ainda não passam do limite
  const ugpa = LINHAS_ESTUDO.find((l) => l.ticker === 'UGPA3')!
  assert.equal(ugpa.dividendo, 1)
  assert.equal(acoesParaOLimite(ugpa), 50_001)
  for (const l of LINHAS_ESTUDO) {
    assert.ok(acoesParaOLimite(l) * l.dividendo > LIMITE_MENSAL, l.ticker)
    assert.ok((acoesParaOLimite(l) - 1) * l.dividendo <= LIMITE_MENSAL + 1e-6, l.ticker)
  }
})

test('dividendo em parcelas: a linha é o que caiu no mês, não o total aprovado', () => {
  // CPFE3: R$ 3,731536 aprovados em 29/04/2026 e pagos em oito vezes
  const parcelas = [1.128223, 0.130179, 0.216965, 0.607504, 0.216965, 1.128223, 0.194401, 0.109072]
  assert.ok(Math.abs(parcelas.reduce((a, b) => a + b, 0) - 3.731536) < 1e-4)
  const cpfl = LINHAS_ESTUDO.find((l) => l.ticker === 'CPFE3')!
  assert.equal(cpfl.dividendo, Math.max(...parcelas))
  const pagina = ler('app/pages/estudos/imposto-sobre-dividendos-2026.vue')
  assert.match(pagina, /Corrigido em 23\/12\/2026/)
  assert.doesNotMatch(pagina, /menor posição do índice/)
  // o preço tem a data dele, que não é a da leitura da B3
  assert.equal(DADO_EM, '2026-12-23')
  assert.equal(PRECO_EM, '2026-12-22')
  assert.doesNotMatch(pagina, /[Pp]reço de \{\{ dataBr\(DADO_EM\)/)
})

test('a tabela tem uma linha por empresa, da menor posição para a maior', () => {
  assert.equal(LINHAS_ESTUDO.length, 31)
  assert.equal(new Set(LINHAS_ESTUDO.map((l) => l.ticker.slice(0, 4))).size, 31)
  const posicoes = LINHAS_ESTUDO.map(posicaoParaOLimite)
  assert.deepEqual(posicoes, [...posicoes].sort((a, b) => a - b))
  for (const l of LINHAS_ESTUDO) {
    assert.match(l.ticker, /^[A-Z]{4}\d{1,2}$/)
    assert.match(l.mes, /^2026-(0[1-9]|1[0-2])$/)
    assert.ok(l.dividendo > 0 && l.preco > 0, l.ticker)
  }
  const tabela = linhasDaTabela()
  assert.equal(tabela.length, 31)
  assert.equal(tabela[0]!.length, COLUNAS_ESTUDO.length)
  assert.deepEqual(tabela[0], ['Yduqs (YDUQ3)', 'dezembro, agendado', 'R$ 0,746115', '67.014', 'R$ 672.150'])
  assert.equal(mesPorExtenso('2026-09'), 'setembro')
})

test('os números do topo saem da tabela e batem com o texto', () => {
  // mediana de R$ 3,7 milhões; nenhuma abaixo de R$ 500 mil; duas abaixo de R$ 1 milhão; sete abaixo de R$ 2 milhões
  assert.equal(reaisCurto(medianaDaPosicao()), 'R$ 3,7 milhões')
  assert.equal(abaixoDe(500_000), 0)
  assert.equal(abaixoDe(1_000_000), 2)
  assert.equal(abaixoDe(2_000_000), 7)
  assert.ok(ESTUDO_DESCRIPTION.includes(reaisCurto(medianaDaPosicao())))
  assert.equal(reaisCurto(557_679), 'R$ 558 mil')
  assert.equal(reaisCurto(1_176_032), 'R$ 1,2 milhão')
  assert.equal(reaisCurto(1_000_000), 'R$ 1 milhão')
  assert.equal(reaisCurto(2_000_000), 'R$ 2 milhões')
  // as 74 empresas do índice fecham a conta
  assert.equal(EMPRESAS.comDividendoSujeito + EMPRESAS.soJcpOuIsento + EMPRESAS.semProvento, EMPRESAS.total)
  // 31 na tabela mais a que tem data de pagamento a definir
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
