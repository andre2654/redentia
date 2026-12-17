import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assuntoDaVisita, assuntoValido, lembrarAssunto, limparPerguntas, perguntasSalvas, PERGUNTAS_DA_CARTEIRA, salvarPerguntas } from '../app/utils/jornadaAportou.ts'
import { opcoesNaOrdem, PERGUNTAS } from '../app/utils/quizAssinatura.ts'
import { varianteDaVisita } from '../app/utils/testesAportou.ts'

test('a retomada aceita somente escolhas da lista e vence em 30 min', () => {
  const memoria = new Map<string, string>()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: (k: string) => memoria.get(k), setItem: (k: string, v: string) => memoria.set(k, v), removeItem: (k: string) => memoria.delete(k),
  } })
  try {
    lembrarAssunto('queda')
    assert.equal(assuntoDaVisita(), 'risco')
    lembrarAssunto('proventos')
    assert.equal(assuntoDaVisita(), 'proventos')
    salvarPerguntas({ bancos: ['xp', 'contato@exemplo.com'], ver: ['indo'], chamar: ['diario'] })
    assert.deepEqual(perguntasSalvas(), { bancos: ['xp'], ver: ['indo'], chamar: ['diario'] })
    assert.ok(!JSON.stringify([...memoria]).includes('@'))
    memoria.set('aportou:perguntas', JSON.stringify({ escolhas: [['xp']], ate: Date.now() - 1 }))
    assert.equal(perguntasSalvas(), null)
    limparPerguntas()
    assert.equal(perguntasSalvas(), null)
  } finally {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original)
    else Reflect.deleteProperty(globalThis, 'sessionStorage')
  }
})

test('o assunto da demonstração vai para o topo sem retirar escolhas', () => {
  const pergunta = PERGUNTAS.find(p => p.id === 'ver')!
  for (const tema of Object.keys(PERGUNTAS_DA_CARTEIRA)) {
    const ordenadas = opcoesNaOrdem(pergunta, 'home', assuntoValido(tema))
    assert.equal(ordenadas[0]?.id, tema)
    assert.deepEqual(new Set(ordenadas), new Set(pergunta.opcoes))
  }
  assert.equal(assuntoValido('__proto__'), undefined)
})

test('a versão é estável para a mesma visita e separa os experimentos', () => {
  assert.equal(varianteDaVisita('titulo', '00000001'), 'pergunta')
  assert.equal(varianteDaVisita('botao', '00000002'), 'como')
  assert.equal(varianteDaVisita('carteira', '00000001'), 'sugestao')
  assert.equal(varianteDaVisita('carteira', '00000002'), 'controle')
})
