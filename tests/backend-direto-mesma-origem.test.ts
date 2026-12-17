/**
 * Revisão da leva 1 (item 5 / B5): o SSR que lê o backend direto (/fiis,
 * /rankings/fiis, /rankings/small-caps, ativo, Preço Teto…) chega ao mesmo backend
 * que o proxy /api/backend, sem variável nova: sem NUXT_BACKEND_DIRECT_BASE no
 * ambiente, `runtimeConfig.backendDirectBase` é o mesmo NUXT_BACKEND_URL do proxy
 * (ou o mesmo padrão de produção quando nenhum dos dois existe).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

;(globalThis as Record<string, unknown>).defineNuxtConfig = (c: unknown) => c
type Cfg = { runtimeConfig: { backendDirectBase: string }; routeRules: Record<string, { proxy?: { to?: string } | string }> }

async function carregar(env: Record<string, string | undefined>, n: number): Promise<Cfg> {
  const antes = { ...process.env }
  for (const [k, v] of Object.entries(env)) { if (v == null) delete process.env[k]; else process.env[k] = v }
  try { return (await import(`../nuxt.config.ts?caso=${n}`)).default as Cfg }
  finally { process.env = antes }
}
const alvoDoProxy = (c: Cfg) => String((c.routeRules['/api/backend/**']!.proxy as { to: string }).to).replace(/\/\*\*$/, '')

test('sem nenhuma variável: os dois apontam para o backend de produção', async () => {
  const c = await carregar({ NUXT_BACKEND_URL: undefined, NUXT_BACKEND_DIRECT_BASE: undefined }, 1)
  assert.equal(c.runtimeConfig.backendDirectBase, alvoDoProxy(c))
  assert.equal(alvoDoProxy(c), 'https://redentia-api.saraivada.com/api')
})

test('com NUXT_BACKEND_URL (o que o proxy usa) e sem a variável direta: a leitura direta segue o proxy', async () => {
  const c = await carregar({ NUXT_BACKEND_URL: 'https://api-previa.exemplo.test/api', NUXT_BACKEND_DIRECT_BASE: undefined }, 2)
  assert.equal(c.runtimeConfig.backendDirectBase, 'https://api-previa.exemplo.test/api')
  assert.equal(alvoDoProxy(c), 'https://api-previa.exemplo.test/api')
})
