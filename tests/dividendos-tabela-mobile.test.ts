/**
 * Tabela de proventos de /dividendos/{TICKER} a 390 px: cartões, sem rolagem lateral.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// segunda passada (08/12/2026): o CalcTableCard virou o NuTabelaCartao com os nomes antigos
const card = readFileSync(new URL('../app/components/nu/NuTabelaCartao.vue', import.meta.url), 'utf8')
const page = readFileSync(new URL('../app/pages/dividendos/[ticker].vue', import.meta.url), 'utf8')

test('/dividendos: no celular o histórico é linha de lista (tipo sob a data, pagamento sob o valor), sem a pilha de cartões', () => {
  assert.match(page, /<NuTabelaCartao\n\s*v-if="div\.history"/)
  assert.match(page, /celular: 3, rotuloCel: 'pago em'/)
  assert.doesNotMatch(page, /cards-mobile|cartoes-no-celular/)
})

// 08/12/2026: o corte dos cartões subiu para 640, o mesmo da linha de lista
test('até 640 px a tabela some e os cartões aparecem', () => {
  assert.match(card, /@media \(max-width: 640px\)[\s\S]*\.ntc--cartoes \.ntc__rola \{ display: none; \}/)
  assert.match(card, /\.ntc--cartoes \.ntc__cartoes \{[\s\S]*?display: flex/)
  assert.match(card, /\.ntc__cartoes \{ display: none; \}/)
})

test('cada cartão leva o rótulo da coluna acima do valor', () => {
  assert.match(card, /<dt>\{\{ cols\[j \+ 1\]\?\.rotulo \}\}<\/dt>/)
  assert.match(card, /overflow-wrap: anywhere/)
})
