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
  for (const a of v.ativos!.slice(2, 5)) {
    assert.ok(a.ticker && a.name && a.role)
    assert.equal(a.status + a.rationale + a.catalyst, '')
  }
  // além das 3 trancadas de amostra, a tela não desenha linha nenhuma: só a contagem
  for (const a of v.ativos!.slice(5)) assert.equal(Object.values(a).join(''), '')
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

// Auditoria M1 (revisão da leva 2c): cada trecho trancado leva uma frase-sentinela; nenhuma
// pode sobrar na forma do visitante, por nenhuma chave (nem pela avaliação, nem pela reserva).
const S = 'SENTINELA-TRANCADO'
const cartao = (t: string, i: number, trancado: boolean) => ({
  ticker: t, name: `Nome ${t}`, letter: t[0], tileBg: 'var(--a)', tileFg: 'var(--b)',
  badgeText: trancado ? `${S} selo ${t}` : 'Mantém', badgeVariant: 'green', highlight: false,
  txt: trancado ? `${S} avaliação ${t}` : `Avaliação ${t}`, pq: trancado ? `${S} porquê ${t}` : `Porquê ${t}`,
})
const tickers = ['AAAA3', 'BBBB4', 'CCCC3', 'DDDD3', 'EEEE3', 'FFFF3', 'GGGG3']
const comSentinelas = (comAtivos: boolean) => ({
  ...tese,
  hero: { cat: 'c', titlePre: 'T', titleHi: '', titlePost: '', subtitle: 's', image: '/teses/capa.png', convBadge: null, sinceBadge: null, ativosBadge: '7 ativos', revalBadge: null },
  ativos: comAtivos ? tickers.map((t, i) => (i < 2 ? ativo(t) : { ticker: i < 5 ? t : `${S}-T${i}`, name: i < 5 ? `Nome ${t}` : `${S} nome ${t}`, role: i < 5 ? `Papel ${t}` : `${S} papel ${t}`, status: `${S} status ${t}`, rationale: `${S} porque ${t}`, catalyst: `${S} gatilho ${t}` })) : [],
  evalSection: { metaLine: 'Da revalidação de 10 dez 2026', cards: tickers.map((t, i) => cartao(i < 5 ? t : `${S}-C${i}`, i, i >= 2)) },
  drivers: { favor: [`${S} driver`], sinal: [], risco: null },
  diary: {
    metaLine: 'm', moreLabel: `${S} Ver os 4 anteriores`,
    studies: Array.from({ length: 9 }, (_, i) => ({
      ...estudo(i), title: i < 5 ? `Título ${i}` : `${S} título ${i}`, summary: i === 0 ? 'Resumo 0' : `${S} resumo ${i}`,
      decisions: [{ tag: 'MANTÉM', variant: 'green', txt: `${S} decisão ${i}` }],
      sources: [{ title: `${S} fonte ${i}`, meta: 'x', url: 'https://x.test' }],
      assets: tickers.map((t, k) => ({ ticker: t, name: t, decision: 'Mantém', variant: 'green', assessment: i === 0 && k < 2 ? `Av ${t}` : `${S} av ${t}`, why: i === 0 && k < 2 ? `Pq ${t}` : `${S} pq ${t}` })),
    })),
  },
  report: { ...tese.report!, opportunityHtml: [`<p>${S} relatório</p>`], risksHtml: [`${S} risco`], milestones: [`${S} marco`] },
}) as unknown as TesePayload

test('nenhum trecho trancado sobra na forma do visitante (com ativos: a avaliação de todos fica de fora)', () => {
  const t = comSentinelas(true)
  assert.ok(JSON.stringify(t).includes(S)) // a fixture tem as sentinelas
  const v = teseDoVisitante(t)
  assert.equal(JSON.stringify(v).includes(S), false, JSON.stringify(v).match(new RegExp(`.{60}${S}.{40}`))?.[0])
  // o que a tela do visitante lê continua: a linha de data, as 2 abertas inteiras, 3 trancadas com código, nome e papel
  assert.equal(v.evalSection!.metaLine, 'Da revalidação de 10 dez 2026')
  assert.deepEqual(v.evalSection!.cards, [])
  assert.deepEqual(v.ativos!.slice(0, 2), t.ativos!.slice(0, 2))
  assert.deepEqual(v.ativos!.slice(2, 5).map((a) => [a.ticker, a.name, a.role]), t.ativos!.slice(2, 5).map((a) => [a.ticker, a.name, a.role]))
  assert.equal(v.ativos!.length, 7) // "Você viu 2 dos 7"
  assert.deepEqual(v.diary!.studies[0]!.assets!.map((a) => [a.assessment, a.why]), [['Av AAAA3', 'Pq AAAA3'], ['Av BBBB4', 'Pq BBBB4']])
  assert.equal(v.diary!.moreLabel, null)
  assert.equal(v.drivers, null) // os vereditos já estão (a página só cai nos drivers sem eles)
  assert.equal(v.hero.image, null)
  assert.equal(v.hero.subtitle, 's')
  // quem tem conta: nada mudou no objeto de origem
  assert.equal(t.evalSection!.cards[4]!.txt, `${S} avaliação EEEE3`)
  assert.equal(t.hero.image, '/teses/capa.png')
})

test('caminho de reserva (sem ativos): os cartões abertos ficam, os trancados só com código e nome', () => {
  const t = comSentinelas(false)
  const v = teseDoVisitante(t)
  assert.equal(JSON.stringify(v).includes(S), false, JSON.stringify(v).match(new RegExp(`.{60}${S}.{40}`))?.[0])
  const c = v.evalSection!.cards
  assert.equal(c.length, 7) // a contagem
  assert.deepEqual(c.slice(0, 2).map((x) => [x.ticker, x.name, x.badgeText, x.badgeVariant, x.txt, x.pq]), [
    ['AAAA3', 'Nome AAAA3', 'Mantém', 'green', 'Avaliação AAAA3', 'Porquê AAAA3'],
    ['BBBB4', 'Nome BBBB4', 'Mantém', 'green', 'Avaliação BBBB4', 'Porquê BBBB4'],
  ])
  assert.deepEqual(c.slice(2, 5).map((x) => [x.ticker, x.name, x.txt, x.pq, x.badgeText]), ['CCCC3', 'DDDD3', 'EEEE3'].map((k) => [k, `Nome ${k}`, '', '', '']))
  assert.deepEqual(c.slice(5).map((x) => x.ticker + x.name), ['', ''])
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
