/**
 * Auditoria #87: voltar ao ativo refazia 12 GETs. O `useAsyncData` do ativo
 * reaproveita o dado que a página já tinha por até o s-maxage dela (120 s),
 * contado de quando foi lido; depois disso, num refresh pedido ou sem dado,
 * busca de novo.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { esquecerLeituras, lidoAgora, reaproveitarPor } from '../app/utils/reaproveitarAoVoltar.ts'

;(globalThis as Record<string, unknown>).window = globalThis
let relogio = 1_000_000
const agora = () => relogio
const app = (data: Record<string, unknown>, isHydrating = false) => ({ isHydrating, payload: { data } })

test('voltar dentro de 120 s: o mesmo objeto que estava na tela, sem buscar', async () => {
  esquecerLeituras()
  const dado = { preco: 38.48, data: '2026-12-17' }
  const lido = await lidoAgora('acao:PETR4', async () => dado, agora)()
  const g = reaproveitarPor(120_000, agora)
  relogio += 119_000
  assert.equal(g('acao:PETR4', app({ 'acao:PETR4': lido }), { cause: 'initial' }), dado)
})

test('depois de 120 s, num refresh pedido ou sem dado: busca de novo', async () => {
  esquecerLeituras()
  const g = reaproveitarPor(120_000, agora)
  await lidoAgora('acao:PETR4', async () => ({ a: 1 }), agora)()
  relogio += 120_001
  assert.equal(g('acao:PETR4', app({ 'acao:PETR4': { a: 1 } }), { cause: 'initial' }), undefined)
  await lidoAgora('acao:PETR4', async () => ({ a: 2 }), agora)()
  assert.equal(g('acao:PETR4', app({ 'acao:PETR4': { a: 2 } }), { cause: 'refresh:manual' }), undefined)
  assert.equal(g('acao:PETR4', app({ 'acao:PETR4': null }), { cause: 'initial' }), undefined, 'falha não conta como dado')
  assert.equal(g('acao:VALE3', app({ 'acao:VALE3': { a: 3 } }), { cause: 'initial' }), undefined, 'nunca lido aqui')
})

test('falha no handler não marca leitura', async () => {
  esquecerLeituras()
  const g = reaproveitarPor(120_000, agora)
  await assert.rejects(lidoAgora('acao:X', async () => { throw new Error('503') }, agora)())
  assert.equal(g('acao:X', app({ 'acao:X': { velho: true } }), { cause: 'initial' }), undefined)
})

test('hidratação: o payload do SSR, como o padrão do Nuxt; a idade conta da hidratação', () => {
  esquecerLeituras()
  const g = reaproveitarPor(120_000, agora)
  const d = { ssr: true }
  assert.equal(g('acao:ITUB4', app({ 'acao:ITUB4': d }, true)), d)
  relogio += 60_000
  assert.equal(g('acao:ITUB4', app({ 'acao:ITUB4': d }), { cause: 'initial' }), d)
  relogio += 61_000
  assert.equal(g('acao:ITUB4', app({ 'acao:ITUB4': d }), { cause: 'initial' }), undefined)
})
