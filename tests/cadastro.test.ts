/**
 * Cadastro sem muro (21/10/2026): a folha que sobe no lugar do /login. Estes
 * testes travam os textos de cada gesto (só o que a conta entrega de verdade)
 * e as contas dos gráficos do herói, que usam dado real: a série do mês do
 * ativo e a mesma conta de juros compostos da calculadora.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { brlInteiro, citaOutroPapel, codigoMorreu, curvaJuros, linhaDoMes, motivoCurto, pctTexto, pontoNaPolilinha, primeiraFrase, quandoDoPregao, seloDaCalculadora, textoDoGesto, totalJuros } from '../app/utils/cadastro.ts'
import { compoundProjection } from '../app/components/calc/compound-math.ts'

test('cada gesto tem selo, título, duas linhas, o botão com a ação e o rodapé grátis (C1FolhaVariantes)', () => {
  for (const g of ['seguir', 'resumo', 'simulacao', 'aposentadoria', 'conta', 'carteira', 'pergunta', 'tese', 'geral'] as const) {
    const t = textoDoGesto(g, { ticker: 'wege3', minutos: 3 })
    assert.ok(t.selo.length > 0, g)
    assert.ok(t.titulo.endsWith('.'), g)
    assert.equal(t.linhas.length, 2, g)
    assert.ok(t.botao.length > 0 && !/criar conta/i.test(t.botao), g)
    assert.equal(t.rodape, 'Grátis, sem cartão.', g)
  }
  const s = textoDoGesto('seguir', { ticker: 'wege3' })
  assert.equal(s.selo, 'WEGE3')
  assert.equal(s.titulo, 'Siga WEGE3. Avisamos do que mexer no papel e dos proventos.')
  assert.equal(s.botao, 'Seguir WEGE3')
  // o resumo das 19h só sai com o tópico ligado: a linha precisa dizer isso
  assert.match(s.linhas[0]!.titulo, /resumo às 19h/)
  assert.equal(textoDoGesto('resumo', { minutos: 3 }).linhas[0]!.texto, 'Três minutos de leitura antes de o pregão abrir.')
  assert.equal(textoDoGesto('resumo', {}).linhas[0]!.texto, 'Uma leitura curta antes de o pregão abrir.')
  // as calculadoras: o título leva a conta da pessoa (o exemplo do esboço: R$ 1.000 por mês, 10 anos a 10%)
  const juros = textoDoGesto('simulacao', { inicial: 0, mensal: 1000, taxa: 10, anos: 10 })
  assert.equal(juros.titulo, 'Guarde a conta: R$ 1.000 por mês vira R$ 199.863,86.')
  assert.equal(juros.linhas[0]!.titulo, '10 anos a 10% ao ano')
  assert.equal(juros.linhas[0]!.texto, 'A conta fica no Histórico da calculadora.')
  assert.equal(juros.botao, 'Guardar esta conta')
  assert.equal(textoDoGesto('aposentadoria', { aposentaAos: 60, total: 1_200_000, necessario: 900_000 }).titulo, 'Guarde a conta: aos 60, R$ 1.200.000 guardados.')
  assert.equal(textoDoGesto('aposentadoria').botao, 'Guardar esta conta')
  assert.equal(textoDoGesto('conta', { valor: 'R$ 2.457/mês', rotulo: 'Meta de R$ 500 mil em 10 anos', calculadora: 'Quanto investir' }).titulo, 'Guarde a conta: R$ 2.457/mês.')
  assert.equal(textoDoGesto('conta', { calculadora: 'Quanto investir' }).selo, 'Quanto investir')
  // conectar a carteira: o botão diz a ação e a segurança vem na segunda linha
  assert.equal(textoDoGesto('carteira').botao, 'Conectar minha carteira')
  assert.equal(textoDoGesto('carteira').linhas[1]!.titulo, 'Só leitura')
  // a conversa: a pergunta guardada, entre aspas, e o botão do esboço
  const p = textoDoGesto('pergunta', { pergunta: 'Por que a PETR4 caiu?' })
  assert.equal(p.linhas[0]!.texto, '“Por que a PETR4 caiu?”')
  assert.equal(p.botao, 'Continuar a conversa')
})

test('o selo da calculadora sai do caminho', () => {
  assert.equal(seloDaCalculadora('/calculadora/juros-compostos'), 'Juros compostos')
  assert.equal(seloDaCalculadora('/calculadora/juros-compostos/aposentar-cedo?x=1'), 'Juros compostos')
  assert.equal(seloDaCalculadora('/calculadora/imposto-renda'), 'IR de dividendos e JCP')
  assert.equal(seloDaCalculadora('/calculadora/preco-teto'), null)
  assert.equal(seloDaCalculadora('/rankings'), null)
})

test('variação e dinheiro no formato da casa', () => {
  assert.equal(pctTexto(7.78), '+7,78%')
  assert.equal(pctTexto(-5.17), '−5,17%')
  assert.equal(pctTexto(0), '0,00%')
  assert.equal(brlInteiro(103925.6), 'R$ 103.926')
})

test('primeira frase do briefing e o porquê pela manchete', () => {
  assert.equal(
    primeiraFrase('O Ibovespa subiu 1,57%, a 208.296 pontos, com 71 de 76 papéis em alta. A cinco dias do segundo turno, o dinheiro foi para o varejo.'),
    'O Ibovespa subiu 1,57%, a 208.296 pontos, com 71 de 76 papéis em alta.',
  )
  assert.equal(primeiraFrase('   '), null)
  assert.equal(
    motivoCurto('WEG (WEGE3) lucra R$ 1,67 bilhão no 3T e fica abaixo das projeções do mercado', 'WEGE3'),
    'WEG lucra R$ 1,67 bilhão no 3T e fica abaixo das projeções do mercado',
  )
  const longo = motivoCurto('Palavra '.repeat(30), 'XPTO3', 40)
  assert.ok(longo && longo.length <= 41 && longo.endsWith('…'))
})

test('resumo do dia não vira o porquê, e o "hoje" só vale com o pregão aberto', () => {
  assert.equal(citaOutroPapel('Petrobras, WEG (WEGE3) e Cosan (CSAN3) são alguns dos destaques desta quarta-feira (21)', 'PETR4'), true)
  assert.equal(citaOutroPapel('Petrobras (PETR3; PETR4) aprova dividendos', 'PETR4'), false)
  assert.equal(citaOutroPapel('WEG lucra R$ 1,67 bilhão no 3T e fica abaixo das projeções', 'WEGE3'), false)
  // 21/10/2026 é quarta: 10h em Brasília são 13h UTC
  assert.equal(quandoDoPregao(new Date('2026-10-21T13:00:00Z')), 'hoje')
  assert.equal(quandoDoPregao(new Date('2026-10-21T12:59:00Z')), 'no último pregão')
  assert.equal(quandoDoPregao(new Date('2026-10-22T02:30:00Z')), 'hoje') // quarta, 23h30 em Brasília
  assert.equal(quandoDoPregao(new Date('2026-10-24T15:00:00Z')), 'no último pregão') // sábado
})

test('a linha do mês separa o trecho de hoje e marca o fechamento de ontem', () => {
  // série real da WEG, 21/09 a 21/10/2026
  const weg = [51.08, 51.8, 51.16, 50.74, 51.07, 50.12, 50.29, 49.46, 49.56, 51.45, 51.25, 50.75, 51.27, 51.77, 51.47, 50.81, 50.44, 49.09, 47.99, 47.67, 48.79, 46.43]
  const l = linhaDoMes(weg, 456, 120, 8)
  assert.ok(l)
  assert.equal(l.subiu, false)
  assert.deepEqual(l.fim, [448, 112])
  assert.equal(l.ontemY, 66.3)
  assert.match(l.queda, /^M427\.0 66\.3 L448\.0 112\.0$/)
  assert.ok(l.comprimentoCorpo > 400 && l.comprimentoQueda > 40)
  assert.equal(linhaDoMes([10, null, 11]), null)
  assert.equal(linhaDoMes([10, 11, 12])?.subiu, true)
})

test('a curva de juros usa a mesma conta da calculadora', () => {
  const c = { inicial: 0, mensal: 500, taxa: 10.75, anos: 10 }
  assert.equal(Math.round(totalJuros(c)), Math.round(compoundProjection({ ji: 0, jm: 500, jt: 10.75, jp: 10 }).total))
  assert.equal(brlInteiro(totalJuros(c)), 'R$ 103.926')
  const k = curvaJuros(c)
  assert.ok(k)
  assert.equal(Math.round(k.aportado), 60000)
  assert.ok(k.pontos.length >= 20)
  // começa embaixo à esquerda e termina no topo à direita
  assert.deepEqual(k.pontos[0], [10, 110])
  assert.deepEqual(k.pontos[k.pontos.length - 1], [446, 10])
  assert.equal(curvaJuros({ inicial: 0, mensal: 0, taxa: 10, anos: 10 }), null)
})

test('a bola de neve anda pelo comprimento da curva', () => {
  const pts: Array<[number, number]> = [[0, 0], [10, 0], [10, 10]]
  assert.deepEqual(pontoNaPolilinha(pts, 0), [0, 0])
  assert.deepEqual(pontoNaPolilinha(pts, 0.5), [10, 0])
  assert.deepEqual(pontoNaPolilinha(pts, 1), [10, 10])
  assert.deepEqual(pontoNaPolilinha(pts, 2), [10, 10])
})

test('o código morto (vencido, travado, sem código ativo) libera o Reenviar na hora; o só errado não', () => {
  assert.equal(codigoMorreu('Código expirado. Solicite um novo.'), true)
  assert.equal(codigoMorreu('Código inválido ou expirado. Solicite um novo.'), true)
  assert.equal(codigoMorreu('Muitas tentativas. Solicite um novo código.'), true)
  assert.equal(codigoMorreu('Código incorreto. Restam 3 tentativas.'), false)
  assert.equal(codigoMorreu(null), false)
  const fonte = readFileSync(new URL('../app/composables/useCadastroInline.ts', import.meta.url), 'utf8')
  assert.match(fonte, /if \(codigoMorreu\(erro\.value\)\) liberarReenvio\(\)/)
})
