import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import type { TesePayload, TeseStudyVM } from '../app/types/tese.ts'
import { teseDoVisitante } from '../app/utils/teseDoVisitante.ts'

const ativo = (t: string) => ({ ticker: t, name: `Nome ${t}`, role: `Papel ${t}`, status: `Status ${t}`, rationale: `Porque ${t}`, catalyst: `Gatilho ${t}` })
const estudo = (i: number): TeseStudyVM => ({
  id: i, dateBadge: `${i} dez`, isToday: i === 0, conv: null, title: `Título ${i}`, summary: `Resumo ${i}`,
  decisions: [{ tag: 'MANTÉM', variant: 'green', txt: `Decisão ${i}` }] as TeseStudyVM['decisions'],
  sources: [{ title: `Fonte ${i}`, meta: null, url: null }] as unknown as TeseStudyVM['sources'],
  rowDate: `${i} dez`, tag: 'MACRO', minutes: 3,
  assets: ['AAAA3', 'BBBB4', 'CCCC3'].map((t) => ({ ticker: t, name: t, decision: 'Mantém', variant: 'green', assessment: `Av ${t}`, why: `Pq ${t}` })) as TeseStudyVM['assets'],
})
const tese = {
  slug: 's', title: 'T', ativos: ['AAAA3', 'BBBB4', 'CCCC3', 'DDDD3', 'EEEE3', 'FFFF3'].map(ativo),
  verdicts: [{ kind: 'favor', title: 'v', body: 'corpo' }], monitoring: { eyebrow: 'e', body: 'b', ctaLabel: 'c' },
  hero: {} as TesePayload['hero'], editorial: null, numbers: null, evalSection: null, studiesCount: 9, drivers: null,
  diary: { metaLine: 'm', moreLabel: null, studies: Array.from({ length: 9 }, (_, i) => estudo(i)) },
  report: { metaLine: 'x', version: 1, toc: [{ id: 'a', label: 'b' }], opportunityHtml: ['<p>longo</p>'], thesisHtml: [], risksHtml: ['r'], parts: [], valuation: null, conclusionHtml: [], milestones: [], sources: [] },
  seo: { title: 't', description: 'd', image: null, datePublished: null, dateModified: null, wordCount: 1200 },
} as unknown as TesePayload

test('o visitante recebe o que a tela dele desenha e nada do trancado', () => {
  const v = teseDoVisitante(tese)
  assert.equal(v.paraVisitante, true)
  assert.equal(tese.paraVisitante, undefined)
  // contagem e as linhas trancadas (código, nome, papel) iguais
  assert.equal(v.ativos!.length, 6)
  assert.deepEqual(v.ativos!.slice(0, 2), tese.ativos!.slice(0, 2))
  for (const a of v.ativos!.slice(2)) {
    assert.ok(a.ticker && a.name && a.role)
    assert.equal(a.status + a.rationale + a.catalyst, '')
  }
  // diário: os 5 à vista com data, selo, título; resumo só do mais novo; nada do leitor
  assert.equal(v.diary!.studies.length, 5)
  assert.equal(v.diary!.metaLine, 'm')
  v.diary!.studies.forEach((s, i) => {
    assert.equal(s.title, `Título ${i}`)
    assert.equal(s.dateBadge, `${i} dez`)
    assert.equal(s.summary, i === 0 ? 'Resumo 0' : '')
    assert.deepEqual(s.decisions, [])
    assert.deepEqual(s.sources, [])
  })
  // o 1º estudo abre as linhas dos 2 ativos abertos, só deles
  assert.deepEqual(v.diary!.studies[0]!.assets!.map((a) => a.ticker), ['AAAA3', 'BBBB4'])
  // relatório: existe (o convite promete), sem conteúdo
  assert.ok(v.report)
  assert.deepEqual(v.report!.opportunityHtml, [])
  assert.deepEqual(v.report!.risksHtml, [])
  // o resto intacto (vereditos e monitoramento vão embaçados na tela, SEO lê o detail)
  assert.equal(v.verdicts, tese.verdicts)
  assert.equal(v.monitoring, tese.monitoring)
  assert.equal(v.seo, tese.seo)
  assert.equal(v.studiesCount, 9)
  // não muda a tese de quem tem conta
  assert.equal(tese.ativos![4]!.rationale, 'Porque EEEE3')
  assert.equal(tese.diary!.studies.length, 9)
})

test('sem relatório continua sem relatório; seed sem ativos nem estudos passa', () => {
  const v = teseDoVisitante({ ...tese, report: null, ativos: undefined, diary: null })
  assert.equal(v.report, null)
  assert.equal(v.ativos, undefined)
  assert.equal(v.diary, null)
})

test('useTese: chave por perfil e a forma do visitante só sem conta', () => {
  const src = readFileSync(new URL('../app/composables/useTese.ts', import.meta.url), 'utf8')
  assert.match(src, /tese:\$\{slug\}:\$\{forma\(\)\}/)
  assert.match(src, /isAuthenticated\.value \? tese : teseDoVisitante\(tese\)/)
})

test('a tela só abre com conta E com a forma completa (sem linhas vazias enquanto a completa não chega)', () => {
  const pg = readFileSync(new URL('../app/pages/tese/[slug].vue', import.meta.url), 'utf8')
  assert.match(pg, /comConta\.value && !tese\.value\.paraVisitante/)
  assert.match(pg, /provide\(TESE_ABERTA, isAuthenticated\)/)
  for (const c of ['TeseAtivos', 'TeseDiary']) {
    const src = readFileSync(new URL(`../app/components/tese/${c}.vue`, import.meta.url), 'utf8')
    assert.match(src, /inject\(TESE_ABERTA, null\) \?\? useAuthState\(\)\.isAuthenticated/, c)
  }
})
