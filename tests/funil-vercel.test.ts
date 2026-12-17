import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dadosParaVercel, EVENTOS_DO_FUNIL, medirNaVercel } from '../app/utils/funilVercel.ts'

const ler = (p: string) => readFileSync(new URL(`../app/${p}`, import.meta.url), 'utf8')

test('funil na Vercel: manda o evento do funil com a origem e mais uma propriedade', () => {
  const chamadas: unknown[][] = []
  const alvo = { va: (...p: unknown[]) => { chamadas.push(p) } }
  assert.equal(medirNaVercel('quiz_passo', { origem: 'preco-teto-cenarios', passo: 2, nome: 'ver' }, alvo), true)
  assert.deepEqual(chamadas, [['event', { name: 'quiz_passo', data: { origem: 'preco-teto-cenarios', nome: 'ver' } }]])
})

test('funil na Vercel: no máximo 2 propriedades (plano Pro), só valores simples', () => {
  const d = dadosParaVercel({ origem: 'inicio', nome: 'x', gesto: 'y', perfil: 'z', items: [{ a: 1 }] })
  assert.equal(Object.keys(d).length, 2)
  assert.deepEqual(dadosParaVercel({ currency: 'BRL', value: 19.99, items: [], teste: true }), { teste: true })
})

test('funil na Vercel: nada de pessoa (e-mail, CPF, celular, respostas) passa', () => {
  const d = dadosParaVercel({ email: 'a@b.c', cpf: '123', celular: '11', respostas: 'x', whatsapp: true })
  assert.deepEqual(d, {})
})

test('funil na Vercel: evento fora do funil e página sem o script não mandam nada', () => {
  const chamadas: unknown[] = []
  assert.equal(medirNaVercel('page_view', {}, { va: () => { chamadas.push(1) } }), false)
  assert.equal(medirNaVercel('quiz_aberto', {}, {}), false)
  assert.equal(chamadas.length, 0)
})

test('funil na Vercel: o caminho até o checkout está na lista', () => {
  for (const e of ['cenarios_convite_click', 'preco_teto_convite_submit', 'quiz_aberto', 'quiz_resultado', 'quiz_oferta', 'muro_visto', 'begin_checkout', 'sign_up']) {
    assert.ok(EVENTOS_DO_FUNIL.has(e), e)
  }
})

test('funil na Vercel: o quiz, os convites, o checkout e a conta chamam medirNaVercel', () => {
  for (const p of ['composables/useQuizAssinatura.ts', 'composables/useConvites.ts', 'composables/useAssinatura.ts', 'composables/useCadastroFolha.ts', 'components/assinatura/AssinaturaCenarios.vue', 'utils/preco-teto-convite.ts', 'utils/atribuicao.ts', 'pages/carteira.vue']) {
    assert.match(ler(p), /medirNaVercel\(/, p)
  }
})

test('a medição da faixa de rankings envia só a rota pública e o tipo de conversa', () => {
  const chamadas: unknown[][] = []
  const alvo = { va: (...p: unknown[]) => { chamadas.push(p) } }
  const dados = { origem: 'ranking-maiores-lucros', gesto: 'rank-retorno' }
  for (const name of ['whatsapp_convite_visto', 'whatsapp_exemplo', 'whatsapp_abrir', 'whatsapp_contato_direto']) {
    assert.ok(medirNaVercel(name, { ...dados, busca: 'ABC', mensagem: 'privada', valor: 100 }, alvo))
    assert.deepEqual(chamadas.pop(), ['event', { name, data: dados }])
  }
})
