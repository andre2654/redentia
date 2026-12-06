/**
 * Os cartões de ativo e a figurinha ligados ao fio (05/12/2026,
 * utils/chat-cartoes.ts): os eventos `ativos` e `figurinha` ao vivo e a volta
 * pelo histórico (meta.forma). Evento malformado nunca quebra a conversa.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ehCartaoDeAtivo, ehFigurinha } from '../app/types/chat-pecas.ts'
import { aplicarEventoDeCartoes, cartoesDoBloco, cartoesDoEvento, cartoesNoTopo, MAX_CARTOES, type MensagemComCartoes } from '../app/utils/chat-cartoes.ts'

const CONFERIR = { cartao: ehCartaoDeAtivo, figurinha: ehFigurinha }
const BASE = 'https://chat.exemplo/figurinhas'
const petr4 = { tipo: 'cartao_de_ativo', ticker: 'PETR4', classe: 'acao', preco: 38.42, variacao_pct: 1.24, destaques: [] }
const vale3 = { tipo: 'cartao_de_ativo', ticker: 'VALE3', classe: 'acao', preco: 56.18 }
const evento = (cartoes: unknown[], texto?: string) => ({ id: 'e1', ...(texto ? { texto } : {}), cartoes: cartoes.map((cartao, i) => ({ id: `c${i}`, cartao })) })
const nova = (content = ''): MensagemComCartoes => ({ content })

test('ativos: guarda os cartões válidos, com o ponto do fio em que chegaram', () => {
  const m = nova('Olha. ')
  assert.equal(aplicarEventoDeCartoes(m, 'ativos', evento([petr4, vale3], 'Lado a lado.'), BASE, CONFERIR), true)
  assert.deepEqual(m.cartoesDeAtivo, {
    id: 'e1',
    texto: 'Lado a lado.',
    cartoes: [{ id: 'c0', cartao: petr4 }, { id: 'c1', cartao: vale3 }],
    apos: 6,
  })
  assert.equal(cartoesNoTopo(m), false)
})

test('ativos: cartão fora do contrato sai; nenhum válido, nada muda; o segundo evento é ignorado', () => {
  const m = nova()
  aplicarEventoDeCartoes(m, 'ativos', evento([{ tipo: 'cartao_de_ativo', ticker: 'X', preco: 'caro' }]), BASE, CONFERIR)
  assert.equal(m.cartoesDeAtivo, undefined)
  aplicarEventoDeCartoes(m, 'ativos', evento([petr4, { tipo: 'outro' }]), BASE, CONFERIR)
  assert.deepEqual(m.cartoesDeAtivo?.cartoes.map((c) => c.cartao.ticker), ['PETR4'])
  assert.equal(cartoesNoTopo(m), true)
  aplicarEventoDeCartoes(m, 'ativos', evento([vale3]), BASE, CONFERIR)
  assert.deepEqual(m.cartoesDeAtivo?.cartoes.map((c) => c.cartao.ticker), ['PETR4'])
  assert.equal(aplicarEventoDeCartoes(m, 'ativos', 'lixo', BASE, CONFERIR), true)
})

test('ativos: no máximo dez cartões', () => {
  const muitos = Array.from({ length: 13 }, (_, i) => ({ ...vale3, ticker: `ABCD${i}` }))
  assert.equal(cartoesDoEvento(evento(muitos), CONFERIR)?.cartoes.length, MAX_CARTOES)
})

test('figurinha: só chave do repertório, uma por resposta, com a base do chat', () => {
  const m = nova()
  aplicarEventoDeCartoes(m, 'figurinha', { chave: 'meme' }, BASE, CONFERIR)
  assert.equal(m.figurinha, undefined)
  aplicarEventoDeCartoes(m, 'figurinha', { chave: 'caiu_na_conta' }, BASE, CONFERIR)
  aplicarEventoDeCartoes(m, 'figurinha', { chave: 'ops' }, BASE, CONFERIR)
  assert.deepEqual(m.figurinha, { chave: 'caiu_na_conta', base: BASE })
})

test('outros eventos não são destes (quem chamou trata)', () => {
  assert.equal(aplicarEventoDeCartoes(nova(), 'peca', {}, BASE, CONFERIR), false)
  assert.equal(aplicarEventoDeCartoes(nova(), 'text.delta', {}, BASE, CONFERIR), false)
})

test('histórico: meta.forma.ativos e meta.forma.figurinha voltam; forma sem eles não traz nada', () => {
  const metas = [null, { forma: { pecas: [], ativos: evento([petr4, vale3]), figurinha: 'aportou' } }]
  const d = cartoesDoBloco(metas, BASE, CONFERIR)
  assert.deepEqual(d.cartoesDeAtivo?.cartoes.map((c) => c.cartao.ticker), ['PETR4', 'VALE3'])
  assert.equal(d.cartoesDeAtivo?.apos, undefined)
  assert.deepEqual(d.figurinha, { chave: 'aportou', base: BASE })
  assert.deepEqual(cartoesDoBloco([{ forma: { pecas: [] } }, { kind: 'erro' }], BASE, CONFERIR), {})
  assert.deepEqual(cartoesDoBloco([{ forma: { figurinha: 'meme' } }], BASE, CONFERIR), {})
})

test('a ligação: useNuChat trata os dois eventos ao vivo e no histórico; ChatMensagem desenha os três componentes', () => {
  const composable = readFileSync(new URL('../app/composables/useNuChat.ts', import.meta.url), 'utf8')
  assert.match(composable, /aplicarEventoDeCartoes\(a, name, data, baseDasFigurinhas\(\), CONFERIR_CARTOES\)/)
  assert.match(composable, /cartoesDoBloco\(block\.map\(\(m\) => m\.meta\), baseDasFigurinhas\(\), CONFERIR_CARTOES\)/)
  assert.match(composable, /apiUrl\('\/figurinhas'\)/)
  const mensagem = readFileSync(new URL('../app/components/chat/ChatMensagem.vue', import.meta.url), 'utf8')
  assert.match(mensagem, /<PecaAtivo v-if="cartoes\.length === 1"/)
  assert.match(mensagem, /<ChatCarrosselDeAtivos v-else :cartoes="cartoes"/)
  assert.match(mensagem, /<ChatFigurinha :chave="msg\.figurinha\.chave" :base="msg\.figurinha\.base"/)
})
