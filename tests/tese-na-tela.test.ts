/**
 * Revisão da leva 2c, M2: entrar ou sair da conta sem recarregar troca a chave da tese; se a
 * nova leitura falha (503, 404, rede), a tela não pode quebrar. Comportamento, não texto do
 * fonte: um useAsyncData de mentira com a mesma mecânica do Nuxt 4.4.8 na troca de chave
 * (node_modules/nuxt/dist/app/composables/asyncData.js: a entrada nova nasce com o valor da
 * anterior; a falha zera `data` e põe `error`; clearNuxtData descarta a leitura em voo).
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import type { ShallowRef } from 'vue'
import type { TesePayload } from '../app/types/tese.ts'
import { teseDoVisitante } from '../app/utils/teseDoVisitante.ts'
import { lerTeseNaForma, teseNaTela } from '../app/utils/teseNaTela.ts'

const S = 'SENTINELA-COMPLETA'
const completa = {
  slug: 's', title: 'T', hero: { cat: 'c', titlePre: 'T', titleHi: '', titlePost: '', subtitle: 's', image: null, convBadge: null, sinceBadge: null, ativosBadge: '6 ativos', revalBadge: null },
  ativos: ['AAAA3', 'BBBB4', 'CCCC3', 'DDDD3', 'EEEE3', 'FFFF3'].map((t, i) => ({ ticker: t, name: t, role: 'p', status: i < 2 ? 'ok' : `${S} st`, rationale: i < 2 ? 'r' : `${S} r`, catalyst: i < 2 ? 'c' : `${S} c` })),
  verdicts: [], monitoring: null, editorial: null, numbers: null, evalSection: null, studiesCount: 1, drivers: null,
  diary: null, report: { metaLine: S, version: 1, toc: [], opportunityHtml: [`${S} rel`], thesisHtml: [], risksHtml: [], parts: [], valuation: null, conclusionHtml: [], milestones: [], sources: [] },
  seo: { title: 't', description: 'd', image: null, datePublished: null, dateModified: null, wordCount: null },
} as unknown as TesePayload

type Resposta = { ok: true; espera?: Promise<void> } | { ok: false; erro: Error & { statusCode?: number } }
const erro = (statusCode?: number, msg = 'falhou') => Object.assign(new Error(msg), statusCode ? { statusCode } : {})

/** Um useAsyncData com chave reativa, como o do Nuxt, sobre uma tese guardada na memória. */
function montar(comContaInicial: boolean) {
  const comConta = ref(comContaInicial)
  const respostas: Resposta[] = [] // a próxima leitura usa a 1ª da fila; fila vazia = sucesso
  let leituras = 0
  type Entrada = { data: ShallowRef<TesePayload | undefined>; error: ShallowRef<unknown>; promessa?: Promise<void> }
  const entradas = new Map<string, Entrada>()
  const payload: Record<string, unknown> = {}
  const chave = computed(() => `tese:s:${comConta.value ? 'completa' : 'visitante'}`)
  // o handler do useTese (o mesmo lerTeseNaForma), sobre uma leitura de mentira
  const handler = lerTeseNaForma(() => (comConta.value ? 'completa' : 'visitante'), async () => {
    leituras++
    const r: Resposta = respostas.shift() ?? { ok: true }
    await (r.ok && r.espera ? r.espera : Promise.resolve())
    if (!r.ok) throw r.erro
    return completa
  })
  const executar = (k: string) => {
    const e = entradas.get(k)!
    const p: Promise<void> = handler().then(
      (v) => { if (e.promessa !== p) return; payload[k] = v; e.data.value = v; e.error.value = undefined },
      (err) => { if (e.promessa !== p) return; e.error.value = err; e.data.value = undefined },
    )
    e.promessa = p
    return p
  }
  const inicial = comContaInicial ? completa : teseDoVisitante(completa)
  entradas.set(chave.value, { data: shallowRef(inicial), error: shallowRef() })
  payload[chave.value] = inicial
  let anterior = chave.value
  const trocou = () => {
    const nova = chave.value
    if (nova === anterior) return
    const velha = entradas.get(anterior)
    if (!entradas.has(nova)) entradas.set(nova, { data: shallowRef(velha?.data.value ?? (payload[nova] as TesePayload | undefined)), error: shallowRef() })
    anterior = nova
    void executar(nova)
  }
  // como no Nuxt: o vigia da chave é síncrono e nasce antes de quem lê o `data`
  watch(chave, trocou, { flush: 'sync' })
  const data = computed(() => entradas.get(chave.value)?.data.value)
  const error = computed(() => entradas.get(chave.value)?.error.value)
  const agendados: Array<{ ms: number; fn: () => unknown }> = []
  const tela = teseNaTela({
    fonte: data,
    comConta,
    falha: error,
    tentarDeNovo: () => executar(chave.value),
    esquecerCompleta: () => {
      const e = entradas.get('tese:s:completa')
      if (e) { e.data.value = undefined; e.error.value = undefined; e.promessa = undefined }
      delete payload['tese:s:completa']
      const v = entradas.get('tese:s:visitante')
      if (v?.data.value && !v.data.value.paraVisitante) v.data.value = teseDoVisitante(v.data.value)
    },
    agendar: (fn, ms) => { const a = { ms, fn }; agendados.push(a); return () => { agendados.splice(agendados.indexOf(a), 1) } },
  })
  const mudarConta = async (c: boolean) => { comConta.value = c; await esperar() }
  const esperar = async () => { for (let i = 0; i < 5; i++) { await Promise.resolve(); await nextTick() } }
  const rodarAgendado = async () => { const a = agendados.shift()!; await a.fn(); await esperar(); return a.ms }
  const memoria = () => JSON.stringify([...entradas.values()].map((e) => e.data.value)) + JSON.stringify(payload)
  return { tela, mudarConta, respostas, agendados, rodarAgendado, memoria, leituras: () => leituras, entradas, comConta }
}

const aberta = (t: TesePayload | undefined) => !!t && !t.paraVisitante

test('entrar na conta com sucesso: a forma completa chega e a tela abre', async () => {
  const m = montar(false)
  assert.equal(m.tela.value!.paraVisitante, true)
  await m.mudarConta(true)
  assert.equal(aberta(m.tela.value), true)
  assert.equal(m.tela.value!.ativos![4]!.rationale, `${S} r`)
  assert.equal(m.agendados.length, 0)
})

for (const [nome, falha] of [['503', erro(503)], ['404 (tese despublicada no meio)', erro(404)], ['sem rede', new TypeError('Failed to fetch')]] as const) {
  test(`entrar na conta com a leitura completa falhando (${nome}): fica a forma do visitante, nunca vazia, e tenta de novo com espera crescente e teto`, async () => {
    const m = montar(false)
    const visitante = m.tela.value
    m.respostas.push(...Array.from({ length: 10 }, () => ({ ok: false as const, erro: falha })))
    await m.mudarConta(true)
    assert.ok(m.tela.value, 'a tela nunca fica sem tese')
    assert.equal(m.tela.value!.paraVisitante, true)
    assert.deepEqual(m.tela.value, visitante)
    const esperas: number[] = []
    while (m.agendados.length) esperas.push(await m.rodarAgendado())
    assert.deepEqual(esperas, [2000, 4000, 8000, 16000, 32000]) // crescente, e para
    assert.equal(m.leituras(), 6)
    assert.equal(m.tela.value!.paraVisitante, true)
  })
}

test('a nova tentativa que dá certo abre a tela e para de tentar', async () => {
  const m = montar(false)
  m.respostas.push({ ok: false, erro: erro(503) }, { ok: false, erro: erro(503) })
  await m.mudarConta(true)
  assert.equal(await m.rodarAgendado(), 2000)
  assert.equal(await m.rodarAgendado(), 4000)
  assert.equal(aberta(m.tela.value), true)
  assert.equal(m.agendados.length, 0)
})

test('sair da conta com a releitura falhando: o completo sai da tela e da memória na hora', async () => {
  const m = montar(true)
  assert.equal(aberta(m.tela.value), true)
  assert.ok(m.memoria().includes(S))
  m.respostas.push({ ok: false, erro: erro(503) })
  await m.mudarConta(false)
  assert.equal(m.tela.value!.paraVisitante, true)
  assert.equal(JSON.stringify(m.tela.value).includes(S), false)
  assert.equal(m.memoria().includes(S), false, m.memoria())
  assert.equal(m.agendados.length, 0) // sem conta, ninguém tenta a completa de novo
})

test('sair da conta com a leitura completa ainda em voo: o resultado atrasado não volta à tela nem à memória', async () => {
  const m = montar(false)
  let soltar!: () => void
  m.respostas.push({ ok: true, espera: new Promise<void>((r) => { soltar = r }) })
  await m.mudarConta(true) // a leitura completa fica em voo
  assert.equal(m.tela.value!.paraVisitante, true)
  await m.mudarConta(false)
  soltar()
  await new Promise((r) => setTimeout(r, 5))
  assert.equal(m.tela.value!.paraVisitante, true)
  assert.equal(m.memoria().includes(S), false, m.memoria())
})

test('sair e entrar de novo: a tela volta a abrir', async () => {
  const m = montar(true)
  await m.mudarConta(false)
  await m.mudarConta(true)
  assert.equal(aberta(m.tela.value), true)
})

// Revisão da leva 2c, B1: a forma é decidida no começo da leitura, não depois do await.
test('lerTeseNaForma: entrar na conta no meio da leitura do visitante devolve a forma do visitante (a da chave)', async () => {
  const comConta = ref(false)
  let soltar!: () => void
  const ler = lerTeseNaForma(() => (comConta.value ? 'completa' : 'visitante'), () => new Promise((r) => { soltar = () => r(completa) }))
  const p = ler()
  comConta.value = true // login no meio
  soltar()
  const t = await p
  assert.equal(t.paraVisitante, true)
  assert.equal(JSON.stringify(t).includes(S), false)
})

test('lerTeseNaForma: sair da conta no meio da leitura completa devolve a completa (fica só sob a chave dela)', async () => {
  const comConta = ref(true)
  let soltar!: () => void
  const ler = lerTeseNaForma(() => (comConta.value ? 'completa' : 'visitante'), () => new Promise((r) => { soltar = () => r(completa) }))
  const p = ler()
  comConta.value = false
  soltar()
  assert.equal((await p).paraVisitante, undefined)
})

test('login no meio da leitura do visitante: a chave do visitante nunca guarda a completa e a tela abre com a completa', async () => {
  const m = montar(true)
  let soltar!: () => void
  m.respostas.push({ ok: true, espera: new Promise<void>((r) => { soltar = r }) })
  await m.mudarConta(false) // sai: a leitura do visitante fica em voo
  await m.mudarConta(true) // entra antes de ela terminar (a da completa responde na hora)
  soltar()
  await new Promise((r) => setTimeout(r, 5))
  const v = m.entradas.get('tese:s:visitante')!.data.value
  assert.equal(v?.paraVisitante, true, 'a chave do visitante guarda a forma do visitante')
  assert.equal(JSON.stringify(v).includes(S), false)
  assert.equal(aberta(m.tela.value), true)
})

// Achado no teste de ponta a ponta da leva 2d: `useNuxtApp()` e os vigias depois do `await`
// do useAsyncData ficavam sem instância (SSR 500 "[nuxt] instance unavailable"; no cliente,
// vigias sem dono). teseNaTela nasce antes do await, com a tese ainda por chegar.
test('nasce antes da tese chegar (a ordem do SSR) e mostra a tese quando ela chega, sem vigia', async () => {
  const fonte = shallowRef<TesePayload | undefined>()
  const tela = teseNaTela({ fonte, comConta: ref(false), falha: ref(), tentarDeNovo: () => {}, esquecerCompleta: () => {} })
  assert.equal(tela.value, undefined)
  fonte.value = teseDoVisitante(completa)
  assert.equal(tela.value!.paraVisitante, true) // leitura direta (no SSR os vigias não rodam)
  fonte.value = undefined // falha depois: fica a última boa
  assert.equal(tela.value!.paraVisitante, true)
})

test('desmontar a página (fim do escopo) cancela a nova tentativa agendada', async () => {
  const { effectScope } = await import('vue')
  const escopo = effectScope()
  let canceladas = 0
  let chamadas = 0
  const falha = shallowRef<unknown>()
  const comConta = ref(true)
  escopo.run(() => teseNaTela({
    fonte: shallowRef(teseDoVisitante(completa)), comConta, falha, tentarDeNovo: () => { chamadas++ }, esquecerCompleta: () => {},
    agendar: () => () => { canceladas++ },
  }))
  falha.value = erro(503)
  escopo.stop()
  assert.equal(canceladas, 1)
  falha.value = erro(503) // vigia parado: nada novo
  comConta.value = false
  assert.equal(chamadas, 0)
  assert.equal(canceladas, 1)
})

// Revisão final do front, B3: a página sai enquanto a nova tentativa voa e essa leitura falha
// de novo: antes, o `proxima()` agendava mais uma tentativa sem dono (até 4 leituras inteiras).
test('sair da página com a nova tentativa em voo: a falha dela não agenda outra', async () => {
  const { effectScope } = await import('vue')
  const escopo = effectScope()
  const agendadas: Array<() => unknown> = []
  let soltar!: () => void
  const falha = shallowRef<unknown>()
  escopo.run(() => teseNaTela({
    fonte: shallowRef(teseDoVisitante(completa)), comConta: ref(true), falha, esquecerCompleta: () => {},
    tentarDeNovo: () => new Promise<void>((r) => { soltar = r }),
    agendar: (fn) => { agendadas.push(fn); return () => {} },
  }))
  falha.value = erro(503)
  assert.equal(agendadas.length, 1)
  const emVoo = agendadas[0]!() as Promise<void> // o temporizador dispara: a leitura sai
  escopo.stop() // a pessoa sai da página
  falha.value = erro(503) // a leitura em voo falha de novo (o mesmo objeto de erro também vale)
  soltar()
  await emVoo
  assert.equal(agendadas.length, 1, 'nenhuma tentativa nova depois de sair')
})
