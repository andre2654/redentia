/**
 * Revisão da leva 2b, A2: a visão do caminho legado (useCarteiraVisao) não
 * pode reaparecer como atual depois de um payload novo da abertura. Cenário:
 * abertura sem visão e sem pendência → o legado lê V1; a pessoa conecta um
 * banco → abertura nova com `visaoPendente`; a espera desiste → antes, `visao`
 * caía no legado e V1 aparecia inteira, sem marca.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ref } from 'vue'
import { globais, urlDe } from './montar-sfc.ts'

globais()
const { useLegadoDoPayload } = await import(urlDe('app/composables/useLegadoDoPayload.ts')) as typeof import('../app/composables/useLegadoDoPayload.ts')

const V1 = { patrimonio: 1000 } as never
const V2 = { patrimonio: 2000 } as never
const tique = () => new Promise((r) => setTimeout(r, 0))

function bancada(inicial: Record<string, unknown>, visaoInicial: unknown) {
  let payload = inicial
  const visao = ref(visaoInicial as never)
  const pendentes: Array<(v: unknown) => void> = []
  const legado = {
    visao,
    refresh: () => new Promise<unknown>((r) => { pendentes.push((v) => { visao.value = v as never; r(undefined) }) }),
  }
  const l = useLegadoDoPayload(() => payload as never, () => true, legado)
  return {
    l, legado, pendentes,
    trocar(novo: Record<string, unknown>) { const antes = payload; payload = novo; l.aoTrocar(novo as never, antes as never) },
  }
}

test('legado → pendente que desiste: a V1 do legado não volta (nem sem marca, nem como atual)', async () => {
  const b = bancada({ agora: {}, visao: null }, V1)
  assert.deepEqual(b.l.visao.value, V1, 'a tela legada mostra a visão que leu para este payload')
  b.trocar({ agora: {}, visao: null, visaoPendente: true })
  assert.equal(b.l.visao.value, null)
  // a espera desistiu: nada mais muda o payload; a visão do legado continua fora
  await tique()
  assert.equal(b.l.visao.value, null)
  assert.equal(b.pendentes.length, 0, 'nenhuma releitura do legado para um payload pendente')
})

test('refresh do legado em voo quando chega o payload pendente: o resultado tardio não aparece', async () => {
  const b = bancada({ agora: {}, visao: null, visaoPendente: true }, null)
  b.trocar({ agora: {}, visao: null }) // volta ao legado: relê
  assert.equal(b.pendentes.length, 1)
  b.trocar({ agora: {}, visao: null, visaoPendente: true })
  b.pendentes[0]!(V1) // a leitura antiga termina depois
  await tique()
  assert.equal(b.l.visao.value, null)
})

test('pendente → legado: a visão do legado só aparece relida para este payload', async () => {
  const b = bancada({ agora: {}, visao: null }, V1)
  b.trocar({ agora: {}, visao: null, visaoPendente: true })
  b.trocar({ agora: {}, visao: null })
  assert.equal(b.l.visao.value, null, 'enquanto relê, a V1 antiga não aparece')
  b.pendentes[0]!(V2)
  await tique()
  assert.deepEqual(b.l.visao.value, V2)
})

test('payload com a visão embutida: a do legado sai de cena', () => {
  const b = bancada({ agora: {}, visao: null }, V1)
  b.trocar({ agora: {}, visao: V2 })
  assert.equal(b.l.visao.value, null)
})
