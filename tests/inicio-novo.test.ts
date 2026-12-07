/**
 * O Início novo (ZHomeLogada e ZHomeVisitante, 07/12/2026): as contas dos
 * cartões (utils/inicio.ts) e as regras da tela que o dono pediu.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { agendaDoMes, janelaDaSemana, nomeDoPagador, proventosAReceber, proventosDaSemana, quemMexeuHoje, sugestoesDaCarteira, valorPorAcao } from '../app/utils/inicio.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('a semana do cartão vai de hoje até a sexta; no fim de semana, a semana que vem', () => {
  assert.deepEqual(janelaDaSemana('2026-12-07'), { de: '2026-12-07', ate: '2026-12-11', proxima: false }) // segunda
  assert.deepEqual(janelaDaSemana('2026-12-10'), { de: '2026-12-10', ate: '2026-12-11', proxima: false }) // quinta
  assert.deepEqual(janelaDaSemana('2026-12-12'), { de: '2026-12-14', ate: '2026-12-18', proxima: true }) // sábado
  assert.deepEqual(janelaDaSemana('2026-12-13'), { de: '2026-12-14', ate: '2026-12-18', proxima: true }) // domingo
})

test('quem paga esta semana: total sem repetir, uma linha por dia, ação na frente, nada fora da janela', () => {
  const dias = [
    { date: '2026-12-07', items: [
      { ticker: 'RBRI11', name: 'FII RBR III CI', type: 'REIT', label: 'Rendimento', rate: 0.1, payment_date: '2026-12-07' },
      { ticker: 'ISAE4', name: 'ISA ENERGIA PN      N1', type: 'STOCK', label: 'JCP', rate: 0.566877, payment_date: '2026-12-07' },
      { ticker: 'ISAE4', name: 'ISA ENERGIA PN      N1', type: 'STOCK', label: 'JCP', rate: 0.566877, payment_date: '2026-12-07' },
    ] },
    { date: '2026-12-11', items: [{ ticker: 'KNCR11', name: 'FII KINEA RENDIMENTOS', type: 'REIT', label: 'Rendimento', rate: 1, payment_date: '2026-12-11' }] },
    { date: '2026-12-14', items: [{ ticker: 'MXRF11', name: 'FII MAXI RENDA', type: 'REIT', label: 'Rendimento', rate: 0.095, payment_date: '2026-12-14' }] },
    { date: '2026-12-08', items: [{ ticker: 'ZERO3', name: 'ZERO', type: 'STOCK', label: 'Dividendo', rate: 0, payment_date: '2026-12-08' }] },
  ]
  const s = proventosDaSemana(dias, '2026-12-07')!
  assert.equal(s.titulo, 'Quem paga esta semana')
  assert.equal(s.total, 3) // ISAE4 (uma vez), RBRI11, KNCR11; o de 14/12 e o de valor zero ficam fora
  assert.equal(s.periodo, 'de 07 a 11/12')
  assert.deepEqual(s.linhas.map((l) => [l.dia, l.ticker, l.valor]), [['07/12', 'ISAE4', 'R$ 0,5669'], ['07/12', 'RBRI11', 'R$ 0,10'], ['11/12', 'KNCR11', 'R$ 1,00']])
  // uma por dia primeiro: 07/12 (a ação na frente do fundo) e 11/12; depois completa
  assert.equal(s.linhas[0]!.ticker, 'ISAE4')
  assert.equal(s.linhas[0]!.nome, 'Isa Energia')
  assert.ok(s.linhas.some((l) => l.ticker === 'KNCR11'))
  assert.equal(proventosDaSemana([], '2026-12-07'), null)
  assert.equal(proventosDaSemana(null, '2026-12-07'), null)
  assert.equal(proventosDaSemana(dias, '2026-12-12')!.titulo, 'Quem paga na semana que vem')
})

test('o valor por ação sai como a B3 publica e o nome sai limpo', () => {
  assert.equal(valorPorAcao(0.566877), 'R$ 0,5669')
  assert.equal(valorPorAcao(1), 'R$ 1,00')
  assert.equal(valorPorAcao(0.095), 'R$ 0,095')
  assert.equal(nomeDoPagador('FII ABC IMOBCI  ER', 'ABCP11'), 'Abc Imobci')
  assert.equal(nomeDoPagador('', 'XPTO3'), 'XPTO3')
})

test('quem mexeu hoje: os três maiores em R$, para cima ou para baixo; sem o dia, nada', () => {
  const linhas = [
    { ticker: 'VALE3', nome: 'Vale', valor: 50000, diaValor: 578.5 },
    { ticker: 'BBDC4', nome: 'Bradesco', valor: 40000, diaValor: -323.4 },
    { ticker: 'WEGE3', nome: 'WEG', valor: 54000, diaValor: 393.6 },
    { ticker: 'PETR4', nome: 'Petrobras', valor: 25000, diaValor: -50.1 },
    { ticker: 'TESOURO', nome: 'Tesouro', valor: 9000, diaValor: null },
  ]
  assert.deepEqual(quemMexeuHoje(linhas).map((l) => l.ticker), ['VALE3', 'WEGE3', 'BBDC4'])
  assert.deepEqual(quemMexeuHoje([{ ticker: 'X', nome: 'X', valor: 1, diaValor: null }]), [])
  const s = sugestoesDaCarteira(linhas, '2026-12-07')
  assert.deepEqual(s.sugestoes.map((x) => x.texto), ['Quanto a WEG pesa na carteira?', 'Por que o Bradesco caiu?', 'Quanto recebo em dezembro?'])
  assert.deepEqual(s.exemplos, ['Por que a Vale subiu hoje'])
})

test('proventos a receber: a agenda × a quantidade, só o que a pessoa tem e só de hoje em diante', () => {
  const dias = [
    { date: '2026-12-05', items: [{ ticker: 'MXRF11', name: null, label: 'Rendimento', rate: 0.1, payment_date: '2026-12-05' }] },
    { date: '2026-12-15', items: [
      { ticker: 'MXRF11', name: null, label: 'Rendimento', rate: 0.09, payment_date: '2026-12-15' },
      { ticker: 'ITUB4', name: null, label: 'JCP', rate: 1, payment_date: '2026-12-15' },
    ] },
    { date: '2026-12-20', items: [
      { ticker: 'VALE3', name: null, label: 'Dividendo', rate: 2, payment_date: '2026-12-20' },
      { ticker: 'VALE3', name: null, label: 'JCP', rate: 0.5, payment_date: '2026-12-20' },
    ] },
  ]
  const r = proventosAReceber(dias, [{ ticker: 'MXRF11', quantity: 2500 }, { ticker: 'vale3', quantity: 100 }], '2026-12-07')!
  assert.equal(Math.round(r.total * 100) / 100, 225 + 250)
  assert.deepEqual(r.proximo, { ticker: 'MXRF11', data: '2026-12-15', dia: '15/12', valor: 225 })
  assert.equal(r.ate, '2026-12-20')
  assert.equal(proventosAReceber(dias, [], '2026-12-07'), null)
  assert.equal(proventosAReceber(dias, [{ ticker: 'BBAS3', quantity: 10 }], '2026-12-07'), null)
})

test('a agenda do mês corrente', () => {
  assert.deepEqual(agendaDoMes('2026-12-07'), { href: '/dividendos/agenda/dezembro-2026', t: 'Agenda de dezembro' })
  assert.deepEqual(agendaDoMes('2027-03-02'), { href: '/dividendos/agenda/marco-2027', t: 'Agenda de março' })
})

test('a tela do Início: o H1 com a marca, o FAQPage uma vez, a home antiga fora de quem assina, sem preço em texto novo', () => {
  const conteudo = ler('app/components/home/HomeContent.vue')
  assert.match(conteudo, /useFaqSchema\(MERCADO_FAQS\)/)
  assert.doesNotMatch(conteudo, /<HomeAgoraFrase\b/)
  assert.doesNotMatch(conteudo, /<HomeHeroVisitante\b/)
  // a carteira só para quem assina: a decisão é do perfil da moldura, nunca do login
  assert.match(conteudo, /perfil\.value === 'assinante' && resumo\.value\?\.state === 'patrimonio'/)
  const sobre = ler('app/components/home/HomeSobre.vue')
  assert.equal((sobre.match(/<h1\b/g) ?? []).length, 1)
  // o H1 de produção, idêntico; a frase da marca nova é o apoio logo abaixo
  assert.match(sobre, /<h1 id="hso-h1" class="hso__h1">Simulamos a sua carteira em 2\.000 cenários para ver se ela é boa\.<\/h1>\n\s*<p class="hso__apoio">\{\{ MARCA\.nome \}\}: a sua carteira de todos os bancos, vigiada todo dia<\/p>/)
  // e a frase do H1 não se repete (nada de H2 igual na sanfona)
  assert.equal((sobre.match(/Simulamos a sua carteira em 2\.000 cenários/g) ?? []).length, 1)
  for (const p of ['HomeAzul', 'HomeAbertoCartoes', 'HomeCarteiraCartoes', 'HomeConviteCel', 'HomeFilmeCartao', 'HomeSobre', 'HomeContent']) {
    const sfc = ler(`app/components/home/${p}.vue`)
    const tela = sfc.slice(sfc.indexOf('<template>'), sfc.lastIndexOf('</template>')).replace(/<!--[\s\S]*?-->/g, '')
    assert.doesNotMatch(tela, /19,99|R\$ ?19/, `${p}: preço`)
    assert.doesNotMatch(tela, / — /, `${p}: travessão`)
    assert.doesNotMatch(tela, /Redentia/, `${p}: marca antiga`)
  }
  // a conta sem assinatura: o botão do azul abre o quiz ali mesmo
  assert.match(ler('app/components/home/HomeAzul.vue'), /quiz\.abrir\(origem\('inicio-topo'\)\)/)
})
