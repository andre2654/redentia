/** Server-Timing com o tempo das chamadas à API do SSR (auditoria 17/12/2026, #48). */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registrarChamada, serverTimingDaApi } from '../server/utils/tempo-da-api.ts'

test('soma, máximo e quantidade; nada de URL', () => {
  const ctx: { tempoDaApi?: { n: number; soma: number; max: number } } = {}
  registrarChamada(ctx, 120.04); registrarChamada(ctx, 80); registrarChamada(ctx, 30.5)
  assert.deepEqual(serverTimingDaApi(ctx.tempoDaApi), ['api;dur=230.5;desc="3"', 'api_max;dur=120.0'])
  assert.ok(serverTimingDaApi(ctx.tempoDaApi).every(v => !/\/|http|token/i.test(v)))
})

test('sem chamada à API: nenhum cabeçalho a mais', () => {
  assert.deepEqual(serverTimingDaApi(undefined), [])
})
