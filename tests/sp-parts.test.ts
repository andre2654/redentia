/** spParts com o formatador guardado no módulo dá a mesma saída (auditoria 17/12/2026, #77). */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spParts } from '../app/utils/format.ts'

function referencia(d: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(d).map((x) => [x.type, x.value])) as Record<string, string>
  const hour = p.hour === '24' ? '00' : p.hour
  return { ymd: `${p.year}-${p.month}-${p.day}`, hm: `${hour}:${p.minute}`, dm: `${p.day}/${p.month}`, day: Number(p.day), monthIdx: Number(p.month) - 1 }
}

test('bordas: virada do dia em São Paulo, horário de verão histórico, virada do ano', () => {
  const casos = [
    '2026-12-18T02:59:59Z', '2026-12-18T03:00:00Z', // 23:59:59 e 00:00 em SP
    '2018-11-04T02:59:00Z', '2018-11-04T03:00:00Z', // início do horário de verão de 2018 (00h vira 01h)
    '2019-02-17T01:59:00Z', '2019-02-17T02:00:00Z', // fim do horário de verão de 2019
    '2026-01-01T02:59:00Z', '2026-01-01T03:00:00Z', '2000-02-29T12:00:00Z', '2026-07-03T15:30:00Z',
  ]
  for (const iso of casos) assert.deepEqual(spParts(new Date(iso)), referencia(new Date(iso)), iso)
})

test('mil instantes sorteados (semente fixa) dão a mesma saída', () => {
  let x = 12345
  for (let i = 0; i < 1000; i++) {
    x = (x * 1103515245 + 12345) % 2147483648
    const d = new Date(946684800000 + (x / 2147483648) * 1.2e12)
    assert.deepEqual(spParts(d), referencia(d))
  }
})
