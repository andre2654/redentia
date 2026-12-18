/**
 * Revisão da leva 2a, B7: na espera da visão o topo (CarteiraAgora com
 * `cartao sem-pe` e `visao` nula) buscava as contas conectadas sem mostrá-las
 * (as contas moram na linha de CarteiraContas/CarteiraOrigens). Só a tela
 * antiga, que mostra o pé com as contas, busca.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { topoBuscaContas } from '../app/utils/carteiraVisao.ts'

test('espera da visão (cartão sem pé, visão nula): nenhuma busca de contas', () => {
  assert.equal(topoBuscaContas({ visao: null, semPe: true }), false)
})

test('tela nova com a visão e "só gráfico": nenhuma busca, como antes', () => {
  assert.equal(topoBuscaContas({ visao: { avisos: [] }, semPe: true }), false)
  assert.equal(topoBuscaContas({ visao: null, soGrafico: true }), false)
})

test('tela antiga (sem visão, com o pé das contas): busca, como antes', () => {
  assert.equal(topoBuscaContas({}), true)
  assert.equal(topoBuscaContas({ visao: null }), true)
})

test('o pé das contas do topo aparece exatamente quando a busca sai (mesma condição de pé)', () => {
  const src = readFileSync(new URL('../app/components/carteira/CarteiraAgora.vue', import.meta.url), 'utf8')
  assert.match(src, /<div v-if="!semPe && !soGrafico" class="tbo__pe">/)
  assert.match(src, /onMounted\(\(\) => \{ if \(topoBuscaContas\(props\)\) void carregarContas\(\) \}\)/)
  // as contas do pé só são lidas dentro dele
  const fora = src.split('<div v-if="!semPe && !soGrafico" class="tbo__pe">')[0]!.split('<template>')[1] ?? ''
  assert.doesNotMatch(fora, /connections|contasCarregando/)
})
