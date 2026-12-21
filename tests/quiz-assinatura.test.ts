/**
 * O quiz da assinatura (Q1Quiz, 07/12/2026): três perguntas, o resultado com
 * o retrato parado, a conta antes do resultado (só para quem chega sem ela)
 * e os dados. O preço só aparece no resultado, e só para quem já usou o teste
 * e será cobrado no dia; nada recomenda comprar ou vender; o evento que sobe ao
 * backend só leva as chaves que ele aceita.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  PASSOS,
  PERGUNTAS,
  BANCOS_DO_QUIZ,
  RESPOSTAS_QUE_A_API_ACEITA,
  alternarBanco,
  avisoDoResultado,
  bancoComArtigo,
  corpoDoEventoDoQuiz,
  escolhasNoNome,
  linhaDosBancos,
  listaEmPalavras,
  nomeDoPasso,
  novaSessaoDoQuiz,
  passosDoQuiz,
  retratoDoResultado,
  rotuloDosBancos,
  tituloDoRetrato,
} from '../app/utils/quizAssinatura.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('três perguntas: bancos (vários), ver e chamar (um só)', () => {
  assert.deepEqual(PERGUNTAS.map((p) => p.id), ['bancos', 'ver', 'chamar'])
  const [bancos, ver, chamar] = PERGUNTAS
  assert.equal(bancos!.multipla, true)
  assert.equal(bancos!.forma, 'bancos')
  assert.deepEqual(bancos!.opcoes.map((o) => o.id), [...BANCOS_DO_QUIZ, 'outro'])
  assert.equal(ver!.titulo, 'O que você quer ver primeiro?')
  assert.deepEqual(ver!.opcoes.map((o) => o.id), ['proventos', 'indo', 'risco', 'somado'])
  assert.ok(!ver!.multipla)
  assert.equal(chamar!.titulo, 'Como quer acompanhar?')
  assert.deepEqual(chamar!.opcoes.map((o) => o.id), ['whatsapp', 'atencao', 'diario'])
  assert.ok(!chamar!.multipla)
})

test('passos com conta: as perguntas, o resultado e os dados', () => {
  assert.deepEqual(passosDoQuiz(false).map(nomeDoPasso), ['bancos', 'ver', 'chamar', 'resultado', 'dados'])
  assert.equal(passosDoQuiz(false), PASSOS)
})

test('passos sem conta: a conta vem ANTES do resultado, depois das perguntas', () => {
  assert.deepEqual(passosDoQuiz(true).map(nomeDoPasso), ['bancos', 'ver', 'chamar', 'conta', 'resultado', 'dados'])
  const p = passosDoQuiz(true).map(nomeDoPasso)
  assert.ok(p.indexOf('chamar') < p.indexOf('conta'))
  assert.ok(p.indexOf('conta') < p.indexOf('resultado'))
})

test('o preço não aparece nas perguntas', () => {
  const perguntas = JSON.stringify(PERGUNTAS)
  assert.doesNotMatch(perguntas, /R\$|19,99|por mês|preço|cobra(nça|do)?\b/i)
})

test('o retrato sai do "O que você quer ver primeiro?"', () => {
  assert.equal(retratoDoResultado({ ver: ['proventos'] }), 'proventos')
  assert.equal(retratoDoResultado({ ver: ['indo'] }), 'indo')
  assert.equal(retratoDoResultado({ ver: ['risco'] }), 'risco')
  assert.equal(retratoDoResultado({ ver: ['somado'] }), 'somado')
  // sem resposta (ou uma resposta estranha), o retrato de tudo somado
  assert.equal(retratoDoResultado({}), 'somado')
  assert.equal(retratoDoResultado({ ver: ['<script>'] }), 'somado')
  assert.equal(tituloDoRetrato('proventos'), 'Os proventos, de todos os bancos.')
  assert.equal(new Set((['proventos', 'indo', 'risco', 'somado'] as const).map(tituloDoRetrato)).size, 4)
})

test('o aviso de exemplo é o jeito de chamar escolhido', () => {
  assert.match(avisoDoResultado({ chamar: ['atencao'] }).texto, /150,62 de GARE11/)
  assert.equal(avisoDoResultado({ chamar: ['diario'] }).quando, '7h30')
  // resposta antiga guardada no navegador ('semanal', que saiu) cai no padrão, sem quebrar
  assert.equal(avisoDoResultado({ chamar: ['semanal'] }).quando, avisoDoResultado({}).quando)
  assert.equal(avisoDoResultado({}).rotulo, 'Aportou · WhatsApp')
})

test('os bancos: a linha do resultado, o artigo e o botão', () => {
  assert.equal(linhaDosBancos({ bancos: ['xp', 'itau', 'nubank'] }), 'XP, Itaú e Nubank juntos')
  assert.equal(linhaDosBancos({ bancos: ['nubank'] }), 'Nubank numa tela só')
  assert.equal(linhaDosBancos({ bancos: ['xp', 'itau', 'nubank', 'btg', 'c6'] }), 'XP, Itaú, Nubank e mais 2 juntos')
  assert.equal(linhaDosBancos({ bancos: ['outro'] }), 'Todos os seus bancos juntos')
  assert.equal(bancoComArtigo('xp'), 'a XP')
  assert.equal(bancoComArtigo('itau'), 'o Itaú')
  assert.equal(rotuloDosBancos([]), 'Continuar')
  assert.equal(rotuloDosBancos(['xp']), 'Continuar com 1 banco')
  assert.equal(rotuloDosBancos(['xp', 'itau', 'outro']), 'Continuar com 3 bancos')
})

test('lista em palavras e "nenhum" que não convive com banco', () => {
  assert.equal(listaEmPalavras(['Nubank']), 'Nubank')
  assert.equal(listaEmPalavras(['Nubank', 'XP']), 'Nubank e XP')
  assert.equal(listaEmPalavras(['Nubank', 'Itaú', 'XP']), 'Nubank, Itaú e XP')
  assert.deepEqual(alternarBanco(['nubank', 'xp'], 'nenhum'), ['nenhum'])
  assert.deepEqual(alternarBanco(['nenhum'], 'itau'), ['itau'])
  assert.deepEqual(alternarBanco(['nubank', 'xp'], 'xp'), ['nubank'])
  // a ordem de marcação fica: o primeiro marcado é o primeiro a conectar
  assert.deepEqual(alternarBanco(['itau'], 'xp'), ['itau', 'xp'])
})

test('nenhuma frase do quiz, do retrato ou da oferta recomenda comprar ou vender', () => {
  const textos = JSON.stringify([
    PERGUNTAS,
    (['proventos', 'indo', 'risco', 'somado'] as const).map(tituloDoRetrato),
    [{}, { chamar: ['diario'] }, { chamar: ['atencao'] }].map((r) => avisoDoResultado(r)),
  ])
  assert.doesNotMatch(textos, /\b(compre|venda|comprar|vender|recomend)/i)
  // os componentes só citam compra e venda no aviso legal ("não recomenda compra ou venda")
  for (const p of ['app/components/assinatura/AssinaturaQuiz.vue', 'app/components/assinatura/AssinaturaQuizRetrato.vue']) {
    const semAvisoLegal = ler(p).replaceAll('não recomenda compra ou venda', '')
    assert.doesNotMatch(semAvisoLegal, /\b(compre|venda|comprar|vender|recomendamos|recomenda)\b/i, p)
  }
})

test('quem chega pela primeira vez não lê preço, cartão, cobrança nem teste no quiz', () => {
  const quiz = ler('app/components/assinatura/AssinaturaQuiz.vue')
  const tpl = quiz.slice(quiz.indexOf('<template>'), quiz.indexOf('<style')).replace(/<!--[\s\S]*?-->/g, '')
  // sai o que é só de quem já usou o teste (cobrado no dia) e só do /checkout-whatsapp
  const primeiraVez = tpl
    .replace(/<template v-else>\s*<div class="aqz__oferta-topo">[\s\S]*?<\/template>/, '')
    .replace(/<p v-if="!primeiraAssinatura"[\s\S]*?<\/p>/g, '')
    .replace(/primeiraAssinatura \? ('[^']*') : `[^`]*`/g, '$1')
    .replace(/checkoutWhatsapp \? '[^']*' : /g, '')
    .replace(/ @[a-z.]+="[^"]*"/g, '') // os nomes das funções não aparecem na tela
  assert.doesNotMatch(primeiraVez, /PRECO_MENSAL|DIAS_GRATIS|R\$|\/mês|por mês|cartão|cobran|cobrad|grátis|\bteste\b|pagamento/i)
  assert.match(primeiraVez, /'Continuar'/)
  // quem já usou é cobrado no dia, e lê isso antes de seguir: no resultado e na barra do pé
  assert.equal(tpl.match(/por mês, cobrado hoje no cartão/g)?.length, 2)
  assert.equal(tpl.match(/primeiraAssinatura \? 'Continuar' : `Assinar por \$\{PRECO_MENSAL\}\/mês`/g)?.length, 2)
})

test('o retrato é uma ilustração parada: selo, nada clicável', () => {
  const retrato = ler('app/components/assinatura/AssinaturaQuizRetrato.vue')
  const tpl = retrato.slice(retrato.indexOf('<template>'), retrato.indexOf('<style'))
  assert.match(tpl, />Ilustração</)
  assert.doesNotMatch(tpl, /<(button|a|NuxtLink|input)\b|@click|href=/)
})

test('o evento que sobe ao backend leva só as respostas dadas que ele aceita, o passo e o nome', () => {
  const sessao = novaSessaoDoQuiz()
  assert.match(sessao, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  assert.notEqual(sessao, novaSessaoDoQuiz())

  // `ver` e `chamar` ainda não estão na lista do QuizEventoController (array:investe,bancos,…):
  // se fossem, o Laravel recusaria o evento inteiro com 422
  assert.ok(!RESPOSTAS_QUE_A_API_ACEITA.includes('ver') && !RESPOSTAS_QUE_A_API_ACEITA.includes('chamar'))
  const r = { bancos: ['xp', 'itau'], ver: ['proventos'], chamar: ['atencao'] }
  assert.deepEqual(
    corpoDoEventoDoQuiz(sessao, 'quiz_resultado', 'assinar', { passo: 3, nome: escolhasNoNome(r) }, r),
    { sessao, evento: 'quiz_resultado', origem: 'assinar', passo: 3, nome: 'ver=proventos chamar=atencao', respostas: { bancos: ['xp', 'itau'] } },
  )
  // pergunta sem marca não vai; só as recusadas também não
  assert.equal(corpoDoEventoDoQuiz(sessao, 'quiz_passo', 'x', { passo: 1, nome: 'ver' }, { bancos: [], ver: ['indo'] }).respostas, null)
  // sem respostas, sem passo e sem origem: os campos vão nulos, nunca vazios
  assert.deepEqual(
    corpoDoEventoDoQuiz(sessao, 'quiz_aberto', '', { nova: true }),
    { sessao, evento: 'quiz_aberto', origem: null, passo: null, nome: null, respostas: null },
  )
  // o nome das escolhas cabe no limite do backend (40)
  assert.ok((escolhasNoNome({ ver: ['proventos'], chamar: ['atencao'] }) ?? '').length <= 40)
  assert.equal(escolhasNoNome({}), undefined)
})

test('os nomes dos eventos que o funil lê continuam', () => {
  const quiz = ler('app/components/assinatura/AssinaturaQuiz.vue')
  const composable = ler('app/composables/useQuizAssinatura.ts')
  assert.match(composable, /evento\('quiz_aberto'\)/)
  for (const nome of ['quiz_passo', 'quiz_resultado', 'quiz_oferta']) assert.match(quiz, new RegExp(`evento\\('${nome}'`), nome)
  for (const nome of ['quiz_aberto', 'quiz_passo', 'quiz_resultado', 'quiz_oferta']) assert.match(nome, /^quiz_[a-z_]{1,43}$/)
})
