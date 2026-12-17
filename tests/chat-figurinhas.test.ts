/**
 * O repertório das figurinhas na tela (leva 3, 06/12/2026): as reações do
 * personagem entram, a aposentada (`sequencia`) segue aceita para a conversa
 * antiga, e toda chave tem a descrição para o leitor de tela no ChatFigurinha.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ehFigurinha, FIGURINHAS } from '../app/types/chat-pecas.ts'

const REACOES = ['rindo', 'chorando', 'chocado', 'apaixonado', 'pensando', 'piscadinha', 'comemorando', 'rico', 'pobre', 'nervoso', 'dormindo', 'joinha', 'vergonha', 'de_olho', 'oi']
const SITUACOES = ['caiu_na_conta', 'chuva_de_dinheiro', 'bandeira_no_topo', 'quase_la', 'aportou', 'bom_descanso', 'ops']

test('as reações, as de situação e a aposentada são aceitas; meme de fora não', () => {
  for (const k of [...REACOES, ...SITUACOES, 'sequencia']) assert.equal(ehFigurinha(k), true, k)
  assert.equal(FIGURINHAS.length, REACOES.length + SITUACOES.length + 1)
  for (const ruim of ['meme', 'RINDO', '../ops', '', null, 3]) assert.equal(ehFigurinha(ruim), false, String(ruim))
})

test('toda figurinha tem a descrição para o leitor de tela', () => {
  const vue = readFileSync(new URL('../app/components/chat/ChatFigurinha.vue', import.meta.url), 'utf8')
  for (const k of FIGURINHAS) assert.match(vue, new RegExp(`\\n  ${k}: 'Figurinha: `), k)
})

test('a Aportou inclui a versão animada e a estática para movimento reduzido', () => {
  for (const nome of FIGURINHAS) {
    const arquivo = (tipo: string) => readFileSync(new URL(`../public/figurinhas/${nome}.${tipo}`, import.meta.url))
    assert.ok(arquivo('webp').includes('ANIM'), nome)
    assert.equal(arquivo('png').toString('ascii', 1, 4), 'PNG', nome)
  }
})
