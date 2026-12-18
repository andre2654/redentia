/**
 * Preço Teto geral: a navegação interna não espera a API (auditoria 17/12/2026, #15).
 * A base embutida no HTML só é lida no SSR e na hidratação dele; numa navegação
 * no navegador a página troca na hora e o número entra pelo seedFromBackend, como em A.
 *
 * Teste de comportamento (revisão da leva 2a, item 6b): monta a própria
 * `index.vue` com o compilador do Vue (tests/montar-sfc.ts), com o que o Nuxt
 * auto-importa trocado por dublês que contam as chamadas, nos três lados:
 * servidor, hidratação e navegação no cliente. Só a fronteira com a API e o
 * runtime do Nuxt são dublês; a página, a conta e os utils são os de verdade.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { esperar, ladoDoNuxt, montar, preparar, renderizarNoServidor, tela } from './preco-teto-pagina-montada.ts'
import type { BaseDaCalculadora } from '../app/composables/usePrecoTetoTicker.ts'

function base(price: number): BaseDaCalculadora {
  return {
    price, lpa: 3.6, vpa: 19.5, dividend: 3.17, pl: 9.1, nome: 'ITAU UNIBANCO', data: '2026-12-17', estimado: false,
    brutos: { price, lpa: 3.6, vpa: 19.5, dividend: 3.17, pl: 9.1 },
  } as BaseDaCalculadora
}
const painel = new Proxy({} as Record<string, unknown>, { get: (_a, k) => tela.painel[k as string] })

test('navegação interna no cliente: não roda o useAsyncData da abertura e busca o ativo na hora', async () => {
  let soltar!: (b: BaseDaCalculadora) => void
  const { chamadas } = preparar({ lado: 'client', hidratando: false, api: () => new Promise(r => { soltar = r }) })
  const m = await montar()
  await esperar()
  assert.deepEqual(chamadas.asyncData, [], 'a abertura embutida é só do SSR e da hidratação')
  assert.deepEqual(chamadas.api, ['/api/backend ITUB4'], 'o número entra pelo seedFromBackend')
  assert.equal(painel.origem, 'carregando', 'a página já está na tela, esperando o número')
  soltar(base(39.9))
  await esperar()
  assert.equal(painel.origem, 'mercado')
  assert.equal((painel.dados as { price: number }).price, 39.9)
  m.desmontar()
})

test('navegação interna com ?ticker: busca o ativo pedido, sem a abertura do ITUB4', async () => {
  const { chamadas } = preparar({ lado: 'client', hidratando: false, query: { ticker: 'petr4' }, api: async () => base(30) })
  const m = await montar()
  await esperar()
  assert.deepEqual(chamadas.asyncData, [])
  assert.deepEqual(chamadas.api, ['/api/backend PETR4'])
  assert.equal(painel.ticker, 'PETR4')
  m.desmontar()
})

test('hidratação: usa a base do HTML; depois de montar, só a releitura única (P1)', async () => {
  const doHtml = base(38.48)
  const { chamadas } = preparar({ lado: 'client', hidratando: true, payload: { mercado: doHtml }, api: async () => base(38.48) })
  const m = await montar()
  assert.deepEqual(chamadas.asyncData, ['teto:abertura:ITUB4'])
  assert.equal(painel.origem, 'mercado')
  assert.equal((painel.dados as { price: number }).price, 38.48)
  await esperar()
  // depois de montar, a releitura única da revisão P1 (mesma base: nada muda)
  assert.deepEqual(chamadas.api, ['/api/backend ITUB4'])
  assert.equal((painel.dados as { price: number }).price, 38.48)
  m.desmontar()
})

test('SSR sem mercado: o cliente tenta uma vez no onMounted (auditoria #16a)', async () => {
  const { chamadas } = preparar({ lado: 'client', hidratando: true, payload: { mercado: null }, api: async () => base(43.02) })
  const m = await montar()
  await esperar()
  assert.deepEqual(chamadas.api, ['/api/backend ITUB4'], 'uma tentativa só, depois de montar')
  assert.equal(painel.origem, 'mercado')
  assert.equal((painel.dados as { price: number }).price, 43.02)
  m.desmontar()
})

test('servidor: a abertura sai no HTML pela leitura do servidor; incompleta → private, no-store', async () => {
  const ok = preparar({ lado: 'server', hidratando: false, servidor: { mercado: base(38.48), completa: true } })
  const html = await renderizarNoServidor()
  assert.deepEqual(ok.chamadas.asyncData, ['teto:abertura:ITUB4'])
  assert.equal(ok.chamadas.servidor, 1)
  assert.deepEqual(ok.chamadas.api, [], 'o servidor não usa o proxy do navegador')
  assert.match(html, /ITUB4\|mercado\|38\.48/)
  assert.equal(ok.cacheControl.value, undefined, 'completa: a política pública do middleware fica')

  const falha = preparar({ lado: 'server', hidratando: false, servidor: { mercado: base(38.48), completa: false } })
  await renderizarNoServidor()
  assert.equal(falha.cacheControl.value, 'private, no-store')
  ladoDoNuxt(null)
})
