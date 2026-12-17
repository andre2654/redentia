// Um 503 do POST /me/carteira/ativos (lote) na Carteira (auditoria 17/12/2026, #7).
// Trazido de experimentos/front-revisao-codex/lote-503.test.ts. Em B: "No mundo"
// ficava em "Carregando regiões…" para sempre e "Na cadeia" afirmava "Sem relações
// confirmadas" para todas as empresas; o P/L sumia calado.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as vue from 'vue'

const raiz = new URL('../', import.meta.url).href
await import(raiz + 'tests/montar-sfc.ts')
// os composables importam './useLoteDaCarteira' sem extensão (o Vite resolve, o Node não)
registerHooks({
  resolve(esp, ctx, prox) {
    if (esp.startsWith('./') && ctx.parentURL?.includes('/app/composables/') && !/\.\w+$/.test(esp)) {
      const u = new URL(esp + '.ts', ctx.parentURL)
      if (existsSync(fileURLToPath(u))) return { url: u.href, shortCircuit: true }
    }
    return prox(esp, ctx)
  },
})

const g = globalThis as any
const montados: Array<() => void> = []
Object.assign(g, {
  ref: vue.ref, shallowRef: vue.shallowRef, computed: vue.computed, watch: vue.watch, toValue: vue.toValue,
  onMounted: (f: () => void) => montados.push(f), onBeforeUnmount: () => {},
  useAuthState: () => ({ token: vue.ref('tok-A') }),
})
const pedidos: string[] = []
function respostas(lote503: boolean) {
  g.$fetch = async (url: string, opts: any = {}) => {
    pedidos.push((opts.method ?? 'GET') + ' ' + url)
    if (url.includes('/me/carteira/ativos')) {
      if (lote503) throw Object.assign(new Error('503'), { statusCode: 503 })
      return { data: { receita: {}, paises: {}, fundos: {} } }
    }
    if (url.includes('revenue-geography')) return { data: { PETR4: { fatias: [{ pais: 'BR', pct: 100 }], status: 'ok', cobertura_pct: 100 } } }
    if (url.includes('supply-chain')) return { data: { clientes: [], fornecedores: [] } }
    throw Object.assign(new Error('404'), { statusCode: 404 })
  }
}
const espera = () => new Promise(r => setTimeout(r, 30))

const existeLote = existsSync(fileURLToPath(new URL('app/composables/useLoteDaCarteira.ts', raiz)))

test('No mundo: 503 do lote não pode deixar a seção carregando para sempre', async () => {
  respostas(true)
  const { useExposicaoNoMundo } = await import(raiz + 'app/composables/useExposicaoNoMundo.ts')
  const { vm } = useExposicaoNoMundo(() => [{ ticker: 'PETR4', classe: 'STOCK', valor: 1000 }])
  montados.splice(0).forEach(f => f())
  await espera(); await espera()
  assert.ok(existeLote)
  pedidos.splice(0)
  assert.equal(vm.value.pendente, false, 'a seção ficou em "Carregando regiões…" depois do 503')
})

test('Na cadeia: 503 do lote não pode virar "sem relações" (ausência) para todas as empresas', async () => {
  respostas(true)
  const { useCadeiaDaCarteira } = await import(raiz + 'app/composables/useCadeiaDaCarteira.ts')
  g.acaoFetchSupplyChain = (_b: string, t: string) => g.$fetch('/api/backend/assets/' + t + '/supply-chain')
  const { pendente, vm, falhou } = useCadeiaDaCarteira(() => [{ ticker: 'PETR4', classe: 'STOCK', valor: 1000 }, { ticker: 'VALE3', classe: 'STOCK', valor: 900 }])
  montados.splice(0).forEach(f => f())
  await espera(); await espera()
  pedidos.splice(0)
  // Sem o dado não é "sem relações confirmadas": deveria haver estado de indisponível/repetir.
  // A tela (AtivosExposicao) só afirma a ausência com `!pendente && !falhou && vazia`.
  assert.notEqual(vm.value.vazia === true && pendente.value === false && falhou.value === false, true, 'mostrou "Sem relações confirmadas" sem ter lido nenhuma empresa')
})

test('Na cadeia: o 503 marca a falha (a frase de ausência e o botão ficam de fora) e não refaz 12 pedidos', async () => {
  respostas(true)
  const { useCadeiaDaCarteira } = await import(raiz + 'app/composables/useCadeiaDaCarteira.ts')
  const { pendente, falhou } = useCadeiaDaCarteira(() => [{ ticker: 'PETR4', classe: 'STOCK', valor: 1000 }, { ticker: 'VALE3', classe: 'STOCK', valor: 900 }])
  montados.splice(0).forEach(f => f())
  await espera(); await espera()
  assert.equal(pendente.value, false)
  assert.equal(falhou.value, true)
  assert.deepEqual(pedidos.splice(0), ['POST /api/backend/me/carteira/ativos'])
})

test('No mundo e Na cadeia com o lote saudável: nada muda (sem falha marcada)', async () => {
  respostas(false)
  const { useExposicaoNoMundo } = await import(raiz + 'app/composables/useExposicaoNoMundo.ts')
  const { vm } = useExposicaoNoMundo(() => [{ ticker: 'PETR4', classe: 'STOCK', valor: 1000 }])
  const { useCadeiaDaCarteira } = await import(raiz + 'app/composables/useCadeiaDaCarteira.ts')
  g.$fetch = async (url: string, opts: any = {}) => {
    pedidos.push((opts.method ?? 'GET') + ' ' + url)
    if (url.includes('/me/carteira/ativos')) return { data: opts.body?.grupo === 'cadeia' ? { PETR4: { clientes: [], fornecedores: [] } } : { receita: { PETR4: { fatias: [{ pais: 'BR', pct: 100 }], status: 'ok', cobertura_pct: 100 } }, paises: {}, fundos: {} } }
    throw Object.assign(new Error('404'), { statusCode: 404 })
  }
  const c = useCadeiaDaCarteira(() => [{ ticker: 'PETR4', classe: 'STOCK', valor: 1000 }])
  montados.splice(0).forEach(f => f())
  await espera(); await espera()
  assert.equal(vm.value.pendente, false)
  assert.equal(c.falhou.value, false)
  pedidos.splice(0)
})

test('P/L: 503 do lote marca os papéis como indisponíveis (null), nunca zero nem sumido', async () => {
  respostas(true)
  Object.assign(g, { onMounted: (f: () => void) => montados.push(f) })
  const { usePlAtivos } = await import(raiz + 'app/composables/usePlAtivos.ts')
  const raizEl = vue.ref(undefined)
  const valores = usePlAtivos(raizEl as any, () => [{ ticker: 'PETR4', classe: 'STOCK' }, { ticker: 'VALE3', classe: 'STOCK' }] as any)
  montados.splice(0).forEach(f => f()) // sem IntersectionObserver no Node: visível na hora
  await espera(); await espera()
  assert.deepEqual(valores.value, { PETR4: null, VALE3: null })
  pedidos.splice(0)
})
