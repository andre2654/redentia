import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mapaDePapeis, memoriaDePapeis, PAPEIS_TTL_MS } from '../app/utils/papeisDaTese.ts'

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
