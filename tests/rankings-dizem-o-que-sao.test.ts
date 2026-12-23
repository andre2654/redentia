/**
 * Os textos dos rankings dizem o que a lista é: a métrica, o período, a ordem
 * e quem entra nela. Uma lista de quedas não é uma lista de compras, e uma alta
 * de 12 meses não promete a alta seguinte. As palavras que a pessoa busca
 * continuam.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { criteriosRanking } from '../app/content/rankings/criterios.ts'
import { RANKINGS } from '../app/content/rankings/registry.ts'
import type { RankingCopy } from '../app/types/rankings.ts'
import { textoDaEdicao } from '../app/utils/anoDaEdicao.ts'
import { indiceDePaginas } from '../app/utils/buscaPaginas.ts'
import { TETO_DESCRICAO } from '../app/utils/serp.ts'
import { urlDe } from './montar-sfc.ts'

const CONVITE = /oportunidade|continuação de alta|value plays?|pechincha|barganha|hora de comprar|comprar (?:gradualmente|barato|ou esperar)|zonas? de entrada|entrada (?:de baixo risco|possível)|compra com desconto|começa a ser interessante|realização parcial|chance de capturar|antes de (?:comprar|qualquer entrada)|candidatos de|desconto significativo|tendem a continuar|estratégia perdedora/i
/** No topo da lista "turnaround" promete a virada. No guia é um assunto, com pergunta própria. */
const VIRADA = /turnaround/i
/** Ganho apoiado numa evidência que a página não diz de onde veio. */
const SEM_FONTE = /estatisticamente|backtests?|pesquisas mostram|evidência acadêmica/i

/** As páginas em que o topo foi reescrito: o guia diz a mesma coisa que o topo. */
const REESCRITAS = ['menores-pl', 'maior-potencial-upside', 'maiores-altas-mes', 'maiores-baixas-mes', 'maiores-altas-12-meses', 'maiores-baixas-12-meses']
const guias: Record<string, RankingCopy> = Object.fromEntries(await Promise.all(
  REESCRITAS.map(async slug => [slug, (await import(`../app/content/rankings/copy/${slug}.ts`)).default]),
))
const { default: dividendos } = await import('../app/content/rankings/copy/maiores-dividend-yield.ts')
/** O apoio da linha na busca do site: a primeira frase do lead. */
const naBusca = (slug: string) => indiceDePaginas(2026).find(p => p.href === `/ranking/${slug}`)!.sub

test('nenhum ranking se apresenta como lista de oportunidades', () => {
  for (const m of Object.values(RANKINGS)) {
    const texto = [m.title, textoDaEdicao(m.metaTitle, 2026), textoDaEdicao(m.h1, 2026), m.metaDescription, m.lead, ...m.chips].join('\n')
    assert.doesNotMatch(texto, CONVITE, m.slug)
    assert.doesNotMatch(texto, VIRADA, m.slug)
  }
})

test('o guia dessas páginas também não convida a comprar nem a vender', () => {
  for (const [slug, guia] of Object.entries(guias)) {
    const texto = JSON.stringify(guia)
    assert.doesNotMatch(texto, CONVITE, slug)
    assert.doesNotMatch(texto, SEM_FONTE, slug)
    assert.match(texto, /não (?:é )?um sinal de compra nem de venda/, slug)
  }
})

test('as perguntas de compra e venda continuam, e a variação sozinha não responde', () => {
  for (const [slug, perguntas] of Object.entries({
    'maiores-altas-mes': ['Devo comprar a ação que mais subiu no mês?'],
    'maiores-baixas-mes': ['Devo comprar a ação que mais caiu?'],
    'maiores-altas-12-meses': ['Comprar ações em alta funciona?', 'Vale a pena vender ações em alta?'],
    'maiores-baixas-12-meses': ['Comprar ações em queda funciona?', 'Vale a pena comprar bancos quando estão em forte queda?'],
  })) {
    for (const q of perguntas) {
      const item = guias[slug]!.faqItems.find(f => f.q === q)
      assert.ok(item, `${slug}: ${q}`)
      assert.match(item.a, /sozinha,? não (?:responde|diz)/, q)
      assert.doesNotMatch(item.a, /\bsim\b|\bfunciona\b/i, q)
    }
  }
})

test('o upside diz o piso de valor de mercado: empresa menor não entra na lista', async () => {
  const upside = RANKINGS['maior-potencial-upside']!
  for (const texto of [upside.metaDescription, naBusca(upside.slug), criteriosRanking[upside.slug]!]) assert.match(texto, /R\$ 1 bilhão/)
  // o número é o piso do RankingService da API para quem não manda min_cap, e a página não manda
  const { rankingFetchParams } = await import(urlDe('app/services/rankings.ts'))
  assert.equal(rankingFetchParams(upside, 'todos').min_cap, undefined)
})

test('as listas de altas e baixas dizem que têm BDRs, porque têm', () => {
  const listas = Object.values(RANKINGS).filter(m => /^(?:monthly|yearly)-change$/.test(m.endpoint))
  assert.equal(listas.length, 4)
  for (const m of listas) {
    assert.ok(m.types.includes('bdrs'), m.slug)
    for (const texto of [m.metaDescription, naBusca(m.slug)]) assert.match(texto, /50 ações, FIIs e BDRs/, m.slug)
  }
})

test('as palavras que a pessoa busca continuam nos textos', () => {
  for (const [slug, frase] of Object.entries({
    'maior-potencial-upside': /upside.*preço justo.*Graham.*Bazin/,
    'maiores-altas-mes': /mais subiram nos últimos 30 dias na B3/,
    'maiores-baixas-mes': /mais caíram em 30 dias na B3/,
    'maiores-altas-12-meses': /mais subiram nos últimos 12 meses na B3/,
    'maiores-baixas-12-meses': /mais caíram nos últimos 12 meses na B3/,
  })) {
    const { metaDescription } = RANKINGS[slug]!
    assert.match(metaDescription, frase, slug)
    assert.ok(metaDescription.length <= TETO_DESCRICAO, `${slug}: ${metaDescription.length}`)
  }
  for (const [slug, termos] of Object.entries({
    'menores-pl': ['P/L', 'value trap'],
    'maior-potencial-upside': ['upside', 'preço justo', 'Graham', 'Bazin', 'margem de segurança', 'armadilha de valor'],
    'maiores-altas-mes': ['momentum', 'Top gainers', 'Ibovespa'],
    'maiores-baixas-mes': ['armadilha de valor', 'value trap', 'stop loss', 'Ibovespa', 'mais caíram'],
    'maiores-altas-12-meses': ['momentum', 'contrarian', 'small caps'],
    'maiores-baixas-12-meses': ['contrarian', 'turnaround', 'armadilha de valor', 'bancos'],
  })) {
    const guia = JSON.stringify(guias[slug]).toLowerCase()
    for (const termo of termos) assert.ok(guia.includes(termo.toLowerCase()), `${slug}: ${termo}`)
  }
  const secoes = dividendos.educationalSections.map(s => s.h2)
  assert.ok(secoes.some(h2 => /^Ações Pagadoras de Dividendos/.test(h2 ?? '')), secoes.join(' | '))
})
