/**
 * /imposto-de-renda/{TICKER}: o que a API responde e o que a página faz. O CNPJ
 * e o texto saem do arquivo fixo da CVM; só a saída da bolsa e a troca de
 * código tiram a página do ar. O carregador de verdade, com a API simulada.
 */
import { afterEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createJiti } from 'jiti'
import type { ImpostoRendaPayload } from '../app/composables/useImpostoRendaTicker.ts'
import { renamedTargetOfError } from '../app/utils/delisted.ts'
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
const pago = (dia: string) => ({ label: 'JCP', ex_date: dia, payment_date: dia, rate: 0.12 })
/** O arquivo é o de 2026: o relógio do teste também, senão ele quebra na virada do ano. */
const em = (instante: string) => { mock.timers.reset(); mock.timers.enable({ apis: ['Date'], now: new Date(instante) }) }
em('2026-12-23T15:00:00Z')
afterEach(() => em('2026-12-23T15:00:00Z'))
const hoje = '2026-12-23'
const pagou = { data: [pago(hoje)] }

test('papel que negocia: o CNPJ do arquivo e os proventos da API', async () => {
  const { pacote, erro } = await abrir('ITSA4', vivo('ITSA4'), pagou)
  assert.equal(erro, null)
  assert.equal(pacote?.pagina.cnpj, '61.532.644/0001-15')
  assert.deepEqual(pacote?.papel, { ticker: 'ITSA4', nome: 'Itaúsa', tipo: 'pn', cnpj: '61.532.644/0001-15' })
  assert.equal(pacote?.pagina.proventos.linhas.length, 1)
  assert.equal(pacote?.dataDate, hoje)
  assert.deepEqual(pacote?.existe, { ativo: true, dividendos: true })
  assert.equal(pacote?.incompleto, false)
})

// a declaração de março é do ano que acabou, e a data da página é a do último pagamento dele
test('virou o ano: os pagamentos e a data continuam os do ano que se declara', async () => {
  const historico = { data: ['2027-03-10', '2026-12-28', '2026-12-29', '2026-06-20', '2025-12-30'].map(pago) }
  // 1º de janeiro no relógio do servidor (UTC), ainda 31 de dezembro em São Paulo; depois, a virada e a temporada
  for (const instante of ['2027-01-01T01:30:00Z', '2027-01-01T12:00:00Z', '2027-03-20T12:00:00Z']) {
    em(instante)
    const { pacote } = await abrir('PETR4', vivo('PETR4'), historico)
    assert.deepEqual(pacote?.pagina.proventos.linhas.map(([dia]) => dia), ['29 dez 2026', '28 dez 2026', '20 jun 2026'], instante)
    assert.equal(pacote?.dataDate, '2026-12-29', instante)
    assert.equal(pacote?.pagina.faq.at(-1)?.q, 'Quais proventos de PETR4 pagos em 2026 a página lista?', instante)
  }
})

test('papel vivo e 30 dias sem pregão: a API dá 404 e a página fica', async () => {
  const { pacote, erro } = await abrir('SEED11', falha(404), { data: [] })
  assert.equal(erro, null)
  assert.equal(pacote?.pagina.cnpj, '35.689.497/0001-81')
  assert.deepEqual(pacote?.existe, { ativo: false, dividendos: false })
  // o 404 é resposta, não falha
  assert.equal(pacote?.incompleto, false)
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

test('basta uma leitura falhar para a página sair marcada como incompleta', async () => {
  const marca = async (perfil: unknown, proventos: unknown) => (await abrir('PETR4', perfil, proventos)).pacote?.incompleto
  assert.equal(await marca(falha(503), falha(503)), true)
  assert.equal(await marca(vivo('PETR4'), falha(500)), true, 'sem os proventos')
  assert.equal(await marca(falha(429), pagou), true, 'sem saber se o papel ainda está na bolsa')
  assert.equal(await marca(vivo('PETR4'), {}), true, 'corpo sem a lista')
  assert.equal(await marca(vivo('PETR4'), { data: [] }), false, 'papel sem provento está completo')
})

test('corpo sem a lista não vira "a base não registra provento"', async () => {
  const { pacote } = await abrir('PETR4', vivo('PETR4'), {})
  assert.match(pacote?.pagina.proventos.vazio ?? '', /não está disponível agora/)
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
