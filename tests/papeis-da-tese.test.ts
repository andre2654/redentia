import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mapaDePapeis, memoriaDePapeis, PAPEIS_TTL_MS, PAPEIS_VAZIO_TTL_MS } from '../app/utils/papeisDaTese.ts'

test('o mapa guarda a primeira empresa de cada ticker, em maiúsculas, só papel e justificativa', () => {
  const m = mapaDePapeis([
    { ticker: 'itub4', role: 'Núcleo', rationale: 'Banco grande.', extra: 'x'.repeat(1000) } as never,
    { ticker: 'ITUB4', role: 'Outro', rationale: 'Repetido' },
    { ticker: null, role: 'Sem ticker' },
  ])
  assert.deepEqual([...m.entries()], [['ITUB4', { role: 'Núcleo', rationale: 'Banco grande.' }]])
  assert.equal(mapaDePapeis(undefined).size, 0)
})

test('memória: 5 min, leituras simultâneas dividem o pedido, falha não fica guardada', async () => {
  let t = 0
  let chamadas = 0
  let falhar = false
  const ler = memoriaDePapeis(async (slug) => {
    chamadas++
    if (falhar) throw new Error('503')
    return mapaDePapeis([{ ticker: 'PETR4', role: slug }])
  }, PAPEIS_TTL_MS, () => t)
  const [a, b] = await Promise.all([ler('t1'), ler('t1')])
  assert.equal(a, b)
  assert.equal(chamadas, 1)
  t = PAPEIS_TTL_MS - 1
  await ler('t1')
  assert.equal(chamadas, 1)
  t = PAPEIS_TTL_MS
  await ler('t1')
  assert.equal(chamadas, 2)
  falhar = true
  await assert.rejects(ler('t2'))
  falhar = false
  assert.equal((await ler('t2')).get('PETR4')?.role, 't2')
  assert.equal(chamadas, 4)
})

// Revisão da leva 2c, B2: vencidas saem, há teto, e a lista vazia não vale 5 min.
test('memória: entrada vencida sai do mapa (não fica só sobrescrita) e há teto', async () => {
  let t = 0
  const ler = memoriaDePapeis(async (slug) => mapaDePapeis([{ ticker: 'PETR4', role: slug }]), PAPEIS_TTL_MS, () => t, { teto: 3 })
  await ler('a'); await ler('b')
  assert.equal(ler.tamanho(), 2)
  t = PAPEIS_TTL_MS
  await ler('c') // 'a' e 'b' venceram: saem
  assert.equal(ler.tamanho(), 1)
  for (const s of ['d', 'e', 'f', 'g']) await ler(s)
  assert.equal(ler.tamanho(), 3)
})

test('memória: 200 com a lista de empresas vazia fica só 30 s', async () => {
  let t = 0
  let chamadas = 0
  let vazio = true
  const ler = memoriaDePapeis(async () => { chamadas++; return mapaDePapeis(vazio ? [] : [{ ticker: 'PETR4', role: 'Núcleo' }]) }, PAPEIS_TTL_MS, () => t)
  assert.equal((await ler('t')).size, 0)
  t = PAPEIS_VAZIO_TTL_MS - 1
  await ler('t')
  assert.equal(chamadas, 1) // leituras seguidas não releem
  t = PAPEIS_VAZIO_TTL_MS
  vazio = false
  assert.equal((await ler('t')).get('PETR4')?.role, 'Núcleo') // e não ficou 5 min presa no vazio
  assert.equal(chamadas, 2)
  t = PAPEIS_VAZIO_TTL_MS + PAPEIS_TTL_MS - 1
  await ler('t')
  assert.equal(chamadas, 2) // a cheia vale os 5 min
})
