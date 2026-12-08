/**
 * A tabela no celular (≤ 640) é linha de lista, não planilha (08/12/2026):
 * a métrica principal fica inteira à direita, sem rolagem lateral; só a
 * matriz (.nu-tabela--matriz) rola com a 1ª coluna presa.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const ler = (p: string) => readFileSync(new URL(`../app/${p}`, import.meta.url), 'utf8')
const base = ler('assets/css/base.css')
const card = ler('components/nu/NuTabelaCartao.vue')

test('base: no celular a lista não tem largura mínima e a coluna só-computador some', () => {
  assert.match(base, /\.nu-tabela:not\(\.nu-tabela--matriz\) \{ min-width: 0 !important; \}/)
  assert.match(base, /\.nu-tabela \.nu-tabela__so-desk \{ display: none !important; \}/)
  assert.match(base, /\.nu-tabela \.nu-tabela__so-cel \{ display: none; \}/)
})

test('base: a 1ª coluna presa no celular é só da matriz', () => {
  assert.match(base, /@media \(max-width: 640px\) \{\n\s*\.nu-tabela-rola \.nu-tabela--matriz/)
})

test('NuTabelaCartao: prop matriz e a coluna que dobra para a 2ª linha (celular)', () => {
  assert.match(card, /matriz\?: boolean/)
  assert.match(card, /'nu-tabela--matriz': matriz/)
  assert.match(card, /class="nu-tabela__sub nu-tabela__so-cel"/)
})

test('as listas do mercado escondem as colunas secundárias no celular (o dado segue no HTML)', () => {
  for (const p of ['components/ranking/RankTable.vue', 'components/ranking/RankCalma.vue', 'components/tesouro/TesouroTable.vue', 'components/dividendos/AgendaLista.vue', 'components/dividendos/AcoesDividendosLista.vue', 'pages/fiis.vue']) {
    assert.match(ler(p), /nu-tabela__so-desk/, p)
  }
})
