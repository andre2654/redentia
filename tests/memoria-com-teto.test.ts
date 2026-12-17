/**
 * Memória por processo com teto de espera (auditoria 17/12/2026, #65): base do
 * Preço Teto geral no SSR.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { criarMemoriaComTeto } from '../app/utils/memoriaComTeto.ts'

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))

function relogio() {
  let t = 1_000_000
  return { agora: () => t, andar: (ms: number) => { t += ms } }
}

test('sucesso válido fica até maxAge e depois relê (sem SWR)', async () => {
  const r = relogio()
  const m = criarMemoriaComTeto<{ ok: boolean; n: number }>({ maxAgeMs: 120_000, falhaMs: 5_000, valido: (v) => v.ok, agora: r.agora })
  let lidas = 0
  const ler = async () => ({ ok: true, n: ++lidas })
  assert.equal((await m.esperar('ITUB4', ler, 1000))?.n, 1)
  r.andar(119_000)
  assert.equal((await m.esperar('ITUB4', ler, 1000))?.n, 1)
  r.andar(2_000)
  assert.equal((await m.esperar('ITUB4', ler, 1000))?.n, 2)
  assert.equal(lidas, 2)
})

test('base incompleta serve quem esperou, mas não é guardada como boa', async () => {
  const r = relogio()
  const m = criarMemoriaComTeto<{ ok: boolean }>({ maxAgeMs: 120_000, falhaMs: 5_000, valido: (v) => v.ok, agora: r.agora })
  let lidas = 0
  assert.deepEqual(await m.esperar('k', async () => { lidas++; return { ok: false } }, 1000), { ok: false })
  // dentro da janela de falha: não relê, responde nulo
  assert.equal(await m.esperar('k', async () => { lidas++; return { ok: true } }, 1000), null)
  r.andar(5_001)
  assert.deepEqual(await m.esperar('k', async () => { lidas++; return { ok: true } }, 1000), { ok: true })
  assert.equal(lidas, 2)
})

test('falha é memorizada por poucos segundos (não martela a API caída)', async () => {
  const r = relogio()
  const m = criarMemoriaComTeto<number>({ maxAgeMs: 120_000, falhaMs: 5_000, valido: () => true, agora: r.agora })
  let lidas = 0
  const falhar = async () => { lidas++; throw new Error('503') }
  assert.equal(await m.esperar('k', falhar, 1000), null)
  assert.equal(await m.esperar('k', falhar, 1000), null)
  assert.equal(lidas, 1)
  r.andar(5_001)
  assert.equal(await m.esperar('k', falhar, 1000), null)
  assert.equal(lidas, 2)
})

test('teto estourado devolve nulo na hora; a leitura termina e abastece a próxima', async () => {
  const m = criarMemoriaComTeto<number>({ maxAgeMs: 120_000, falhaMs: 5_000, valido: () => true })
  let lidas = 0
  const lenta = async () => { lidas++; await pausa(80); return 42 }
  const t0 = performance.now()
  assert.equal(await m.esperar('k', lenta, 20), null)
  assert.ok(performance.now() - t0 < 70)
  // a segunda requisição, ainda em voo, divide a mesma leitura
  assert.equal(await m.esperar('k', lenta, 500), 42)
  assert.equal(await m.esperar('k', lenta, 500), 42)
  assert.equal(lidas, 1)
})

test('API saudável dentro do teto: o valor vem (o teto só corta a cauda)', async () => {
  const m = criarMemoriaComTeto<number>({ maxAgeMs: 120_000, falhaMs: 5_000, valido: () => true })
  assert.equal(await m.esperar('k', async () => { await pausa(10); return 7 }, 1000), 7)
})

test('origem pendurada: quem chega com a leitura em voo espera só o resto do teto', async () => {
  const m = criarMemoriaComTeto<number>({ maxAgeMs: 120_000, falhaMs: 5_000, valido: () => true })
  const pendurada = () => new Promise<number>(() => {})
  const t0 = performance.now()
  assert.equal(await m.esperar('k', pendurada, 60), null)
  const t1 = performance.now()
  assert.equal(await m.esperar('k', pendurada, 60), null)
  assert.ok(performance.now() - t1 < 15, 'a segunda não paga o teto de novo')
  assert.ok(t1 - t0 >= 55)
})
