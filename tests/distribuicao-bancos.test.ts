import { test } from 'node:test'
import assert from 'node:assert/strict'
import { distribuicaoBancos } from '../app/utils/distribuicaoBancos.ts'

test('participações por instituição somam posições sem atribuir o saldo de origem desconhecida', () => {
  const resultado = distribuicaoBancos([
    { institution: 'Banco A ', value: 11.25 }, { institution: 'Banco B', value: 40 },
    { institution: 'Banco A', value: 38.75 }, { institution: null, value: 10 },
  ])
  assert.deepEqual(resultado.map(x => [x.name, x.pctNum]), [['Banco A', 50], ['Banco B', 40], ['Sem instituição', 10]])
  assert.equal(resultado[0]?.val.replace(/\s/g, ' '), 'R$ 50,00')
})
test('não oferece a divisão por banco quando faltam nomes ou saldos utilizáveis', () => {
  assert.deepEqual(distribuicaoBancos([{ institution: ' ', value: 120 }, { institution: 'Banco', value: NaN }]), [])
  assert.deepEqual(distribuicaoBancos([]), [])
})
