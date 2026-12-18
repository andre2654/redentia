/**
 * Auditoria #52: o driver do cache compartilhado (desligado por padrão). L1 na memória como
 * hoje; L2 só com entrada dentro do prazo da função; erro do L2 vira falta; sem a variável
 * o nuxt.config não monta nada.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { criarDriverCompartilhado, prazoRestanteS, type CacheRemoto } from '../server/cache/compartilhado.ts'

const entrada = (valor: unknown, expires: number) => JSON.stringify({ value: valor, mtime: expires - 60_000, integrity: 'x', expires })

function remotoDeMentira() {
  const m = new Map<string, { v: unknown, ttl?: number }>()
  let falhar = false
  const r: CacheRemoto & { m: typeof m, falhar: (f: boolean) => void } = {
    m, falhar: (f) => { falhar = f },
    async get(k) { if (falhar) throw new Error('fora'); return m.get(k)?.v ?? null },
    async set(k, v, o) { if (falhar) throw new Error('fora'); m.set(k, { v, ttl: o?.ttl }) },
    async delete(k) { m.delete(k) },
  }
  return r
}

test('instância nova lê do L2 a entrada no prazo (e a guarda na memória)', async () => {
  let agora = 1_000_000
  const r = remotoDeMentira()
  const a = criarDriverCompartilhado(() => r, () => agora)
  const b = criarDriverCompartilhado(() => r, () => agora)
  const e = entrada({ linhas: [1, 2] }, agora + 300_000)
  await a.setItem!('cache:nitro/functions:setor:x.json', e, {})
  assert.equal(r.m.get('v1:cache:nitro/functions:setor:x.json')?.ttl, 300) // o prazo da própria entrada
  assert.equal(await b.getItem('cache:nitro/functions:setor:x.json', {}), e)
  r.m.clear()
  assert.equal(await b.getItem('cache:nitro/functions:setor:x.json', {}), e) // agora no L1 de b
})

test('entrada vencida no L2 é falta (a instância nova busca na hora, como hoje)', async () => {
  let agora = 1_000_000
  const r = remotoDeMentira()
  const a = criarDriverCompartilhado(() => r, () => agora)
  await a.setItem!('k', entrada(1, agora + 5_000), {})
  agora += 6_000
  const b = criarDriverCompartilhado(() => r, () => agora)
  assert.equal(await b.getItem('k', {}), null)
  assert.equal(await b.hasItem('k', {}), false)
})

test('L2 fora do ar: falta na leitura e silêncio na escrita; a memória segue como hoje', async () => {
  const r = remotoDeMentira()
  const d = criarDriverCompartilhado(() => r, () => 0)
  r.falhar(true)
  await d.setItem!('k', entrada(1, 60_000), {})
  assert.equal(await d.getItem('k', {}), entrada(1, 60_000))
  const outra = criarDriverCompartilhado(() => r, () => 0)
  assert.equal(await outra.getItem('k', {}), null)
})

test('sem L2 (fora da Vercel) é só a memória; texto sem prazo nunca vai ao L2', async () => {
  const d = criarDriverCompartilhado(() => null)
  await d.setItem!('k', 'v', {})
  assert.equal(await d.getItem('k', {}), 'v')
  const r = remotoDeMentira()
  const d2 = criarDriverCompartilhado(() => r, () => 0)
  await d2.setItem!('k', JSON.stringify({ value: 1 }), {})
  assert.equal(r.m.size, 0)
  assert.equal(prazoRestanteS('{"value":1,"expires":61000}', 0), 61)
  assert.equal(prazoRestanteS('nada'), null)
})

test('nuxt.config: o driver só entra com APORTOU_CACHE_COMPARTILHADO=1 e no preset da Vercel', () => {
  const cfg = readFileSync(new URL('../nuxt.config.ts', import.meta.url), 'utf8')
  const m = /const CACHE_COMPARTILHADO = (.+)/.exec(cfg)
  assert.ok(m, 'a condição está no nuxt.config')
  const cond = new Function('process', `return ${m![1]}`) as (p: { env: Record<string, string | undefined> }) => boolean
  assert.equal(cond({ env: {} }), false)
  assert.equal(cond({ env: { VERCEL: '1' } }), false)
  assert.equal(cond({ env: { APORTOU_CACHE_COMPARTILHADO: '1' } }), false) // node-server: nunca
  assert.equal(cond({ env: { APORTOU_CACHE_COMPARTILHADO: '0', VERCEL: '1' } }), false)
  assert.equal(cond({ env: { APORTOU_CACHE_COMPARTILHADO: '1', VERCEL: '1' } }), true)
  assert.equal(cond({ env: { APORTOU_CACHE_COMPARTILHADO: '1', NITRO_PRESET: 'vercel' } }), true)
  assert.match(cfg, /\.\.\.\(CACHE_COMPARTILHADO \? \{ storage: \{ cache: \{ driver: /)
})
