import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aporteCarteira } from '../app/utils/aporteCarteira.ts'

test('a conversa pública continua o exemplo, a pessoal começa com os bancos conectados', () => {
  const cena = aporteCarteira(' itub4 ')!
  assert.equal(cena.exemplo, 'No exemplo do aporte de R$ 1.000 em ITUB4, quanto eu perderia se o ativo caísse 10%?')
  assert.match(cena.destaque, /5% para 9,5%/)
  assert.match(cena.pessoal, /bancos conectados.*ITUB4.*1\.000/)
  assert.doesNotMatch(cena.pessoal, /9,5|20 mil|21 mil|exemplo/)
  for (const ativo of ['B3SA3', 'HGLG11', 'PETR4']) {
    const outra = aporteCarteira(ativo)!
    for (const mensagem of [outra.chamada, outra.pergunta, outra.exemplo, outra.pessoal]) {
      assert.ok(mensagem.includes(ativo) && !mensagem.includes('ITUB4'))
    }
  }
  for (const invalido of ['', 'ITUB4 extra', 'R$ 999', 'ABCD123']) assert.equal(aporteCarteira(invalido), null)
})
