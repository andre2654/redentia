/**
 * Revisão da leva 2b, A4 (Auditoria #69): `historicoDaTese` (o "antes" da
 * convicção da tese do dia, na bolsa do dia) não tinha `validate`; uma falha
 * vira `null` e o padrão do Nitro (`value !== undefined`) a guardava 1 h. Com
 * o dublê do Nitro: a falha não fica e a leitura seguinte vai à API; a série
 * boa fica.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globais } from './montar-sfc.ts'
import { defineCachedFunction, opcoesPorNome } from './cache-nitro-dubles.ts'

globais({ defineCachedFunction, useRuntimeConfig: () => ({ backendDirectBase: 'http://api.teste/api' }) })
await import('../server/utils/bolsa-do-dia.ts')

test('bolsa-historico-tese: falha (null) e série vazia não são guardadas; série com pontos é', () => {
  const o = opcoesPorNome['bolsa-historico-tese']
  assert.ok(o?.validate, 'tem validate')
  assert.equal(o.validate!({ value: null }), false)
  assert.equal(o.validate!({ value: [] }), false)
  assert.equal(o.validate!({ value: [{ date: '2026-12-17', conviction: 4 }] }), true)
})
