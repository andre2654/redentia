/**
 * /imposto-de-renda/{TICKER}: o que a API responde e o que a página faz. O CNPJ
 * e o texto saem do arquivo fixo da CVM; só a saída da bolsa e a troca de
 * código tiram a página do ar. O carregador de verdade, com a API simulada.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createJiti } from 'jiti'
import type { ImpostoRendaPayload } from '../app/composables/useImpostoRendaTicker.ts'
import { renamedTargetOfError } from '../app/utils/delisted.ts'
import { spISODate } from '../app/utils/format.ts'
import { symbolShape } from '../app/utils/tickerClass.ts'

const g = globalThis as Record<string, unknown>
g.createError = (o: object) => Object.assign(new Error('erro'), o)
g.useRuntimeConfig = () => ({})
g.symbolShape = symbolShape
g.useAsyncData = (_chave: string, carregar: () => Promise<unknown>) => carregar().then(
  (value) => ({ data: { value }, error: { value: null } }),
  (value: unknown) => ({ data: { value: null }, error: { value } }),
)
const jiti = createJiti(import.meta.url, { interopDefault: true, alias: { '~': new URL('../app/', import.meta.url).pathname } })
const { useImpostoRendaTicker } = await jiti.import('../app/composables/useImpostoRendaTicker.ts') as typeof import('../app/composables/useImpostoRendaTicker.ts')

const falha = (statusCode: number, data?: object) => Object.assign(new Error(String(statusCode)), { statusCode, data })
async function abrir(ticker: string, perfil: unknown, proventos: unknown) {
  const pedidos: string[] = []
  g.$fetch = async (url: string) => {
    pedidos.push(url)
    const r = url.includes('/dividends/') ? proventos : perfil
    if (r instanceof Error) throw r
    return r
  }
  const { data, error } = await useImpostoRendaTicker(ticker) as unknown as { data: { value: ImpostoRendaPayload | null }, error: { value: { statusCode?: number, data?: { delistedAt?: string } } | null } }
  return { pacote: data.value, erro: error.value, pedidos }
}
const vivo = (ticker: string) => ({ data: { ticker, name: ticker, type: 'STOCK' } })
const hoje = spISODate()
const pagou = { data: [{ label: 'JCP', ex_date: hoje, payment_date: hoje, rate: 0.12 }] }

test('papel que negocia: o CNPJ do arquivo e os proventos da API', async () => {
  const { pacote, erro } = await abrir('ITSA4', vivo('ITSA4'), pagou)
  assert.equal(erro, null)
  assert.equal(pacote?.pagina.cnpj, '61.532.644/0001-15')
  assert.deepEqual(pacote?.papel, { ticker: 'ITSA4', nome: 'Itaúsa', tipo: 'pn', cnpj: '61.532.644/0001-15' })
  assert.equal(pacote?.pagina.proventos.linhas.length, 1)
  assert.equal(pacote?.dataDate, hoje)
  assert.deepEqual(pacote?.existe, { ativo: true, dividendos: true })
})

test('papel vivo e 30 dias sem pregão: a API dá 404 e a página fica', async () => {
  const { pacote, erro } = await abrir('SEED11', falha(404), { data: [] })
  assert.equal(erro, null)
  assert.equal(pacote?.pagina.cnpj, '35.689.497/0001-81')
  assert.deepEqual(pacote?.existe, { ativo: false, dividendos: false })
})

test('papel sem provento na base: não aponta para /dividendos, que responde 404', async () => {
  const { pacote } = await abrir('PINE14', vivo('PINE14'), { data: [] })
  assert.deepEqual(pacote?.existe, { ativo: true, dividendos: false })
  const pagina = readFileSync(new URL('../app/pages/imposto-de-renda/[ticker].vue', import.meta.url), 'utf8')
  assert.match(pagina, /v-if="pacote\.existe\.dividendos" :to="`\/dividendos\//)
  assert.match(pagina, /v-if="pacote\.existe\.ativo" :to="`\/asset\//)
})

test('com a API fora do ar, o CNPJ e o texto continuam lá', async () => {
  const { pacote, erro } = await abrir('PETR4', falha(503), falha(503))
  assert.equal(erro, null)
  assert.equal(pacote?.pagina.cnpj, '33.000.167/0001-01')
  assert.match(pacote?.pagina.proventos.vazio ?? '', /não está disponível agora/)
  assert.equal(pacote?.dataDate, null)
  assert.deepEqual(pacote?.existe, { ativo: true, dividendos: true })
})

test('papel que saiu da bolsa: 410, com a data, venha do perfil ou dos proventos', async () => {
  const pelosProventos = await abrir('ITSA4', vivo('ITSA4'), falha(410, { delisted_at: '2026-12-01T00:00:00+00:00' }))
  const peloPerfil = await abrir('ITSA4', { ...vivo('ITSA4'), meta: { delisted: true, delisted_at: '2026-12-01T00:00:00+00:00' } }, { data: [] })
  for (const { pacote, erro } of [pelosProventos, peloPerfil]) {
    assert.equal(pacote, null)
    assert.equal(erro?.statusCode, 410)
    assert.equal(erro?.data?.delistedAt, '2026-12-01T00:00:00+00:00')
  }
})

test('código trocado: segue para o código novo', async () => {
  const { erro } = await abrir('ITSA4', { ...vivo('PETR4'), meta: { alias_resolved_from: 'ITSA4' } }, { data: [] })
  assert.equal(renamedTargetOfError(erro), 'PETR4')
})

test('fora da lista: 404, sem perguntar à API', async () => {
  const { pacote, erro, pedidos } = await abrir('BOVA11', vivo('BOVA11'), { data: [] })
  assert.equal(pacote, null)
  assert.equal(erro?.statusCode, 404)
  assert.deepEqual(pedidos, [])
})
