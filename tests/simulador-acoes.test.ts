/**
 * Simulador de ações (/calculadora/acoes), 08/12/2026.
 *
 *  1. O tipo do provento: o /dividends/{t} devolve a chave com um espaço no
 *     fim ("label "); sem lê-la, todo JCP aparecia como "Dividendo".
 *  2. O começo da conta: o histórico guardado começa em 23/04/2021. Quem pede
 *     mais anos recebe a conta desde o primeiro pregão, e a simulação devolve
 *     o começo usado e o pedido, para a frase avisar.
 *
 *  3. (09/12/2026) A série numa base só: o simulador pede
 *     /prices?mode=full&base=cru e /dividends/{t}?base=cru (fechamento de fato
 *     e provento na base de ações de hoje) e o provento entra uma vez só, para
 *     quem tinha a ação na data-com, pelo preço do dia do pagamento. Antes a
 *     série era de retorno total até maio de 2026 e o provento entrava duas
 *     vezes (PETR4 5 anos: R$ 451 mil onde o certo é ~R$ 100 mil). Diagnóstico
 *     e plano em Claude outputs/seo-revisao-2026-12-08/7-… e 9-plano-….
 *     Fixture: recorte da produção de 09/12/2026, até 04/12/2026.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DADO_CRU_DESDE, INICIO_CONFERIDO, TOLERANCIA_EVENTO, anosDepoisDoEvento, avisoDeHistoricoCurto, avisoDeRevisao, eventosNaoConferidos, cleanChart, cleanDividends, metaDaSerie, proventosPorMes, simulateStock } from '../app/components/calculadoras/acoes/stock-math.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const fixture = JSON.parse(ler('tests/fixtures/simulador-base-cru-2026-12-09.json'))
/** a conta como a página faz: R$ 10 mil + R$ 500/mês, com o histórico da fixture */
function conta(ticker: 'PETR4' | 'ITUB4' | 'TAEE11', anos: number, reinvest: boolean) {
  const { precos: p, proventos: d } = fixture[ticker]
  return simulateStock(ticker, cleanChart(p), cleanDividends(d), 10000, 500, anos, reinvest, { historicoDesde: metaDaSerie(p).inicio, eventos: metaDaSerie(p).eventos })!
}

const precos = cleanChart({
  data: [
    { ticker: 'XPTO4', market_price: 10, price_at: '2021-04-23' },
    { ticker: 'XPTO4', market_price: 10, price_at: '2021-05-03' },
    { ticker: 'XPTO4', market_price: 10, price_at: '2021-05-20' },
    { ticker: 'XPTO4', market_price: 10, price_at: '2021-06-01' },
  ],
})
const proventos = cleanDividends({
  data: [
    { ticker: 'XPTO4', payment_date: '2021-05-20', ex_date: '2021-05-10', payment_pending: false, rate: '0.500000', 'label ': 'JCP' },
  ],
})

test('o tipo do provento sai da chave "label " (com espaço), não vira "Dividendo"', () => {
  assert.equal(proventos[0]!.type, 'JCP')
  const sim = simulateStock('XPTO4', precos, proventos, 1000, 0, 1, true)!
  assert.deepEqual(sim.dividendsHistory.map((d) => d.label), ['JCP'])
  // 100 ações × R$ 0,50 = R$ 50, que compram 5 ações a R$ 10
  assert.equal(sim.totalDividends, 50)
  assert.equal(sim.finalValue, 1050)
})

test('a simulação devolve o começo usado e o pedido; com histórico curto, o usado vem depois', () => {
  const dezAnos = simulateStock('XPTO4', precos, [], 1000, 0, 10, false)!
  assert.equal(dezAnos.inicio, '2021-04-23')
  assert.equal(dezAnos.inicioPedido, '2011-06-01')
  const umAno = simulateStock('XPTO4', precos, [], 1000, 0, 1, false)!
  assert.equal(umAno.inicio, '2021-04-23')
  assert.equal(umAno.inicioPedido, '2020-06-01')
})

test('a frase do simulador avisa quando o histórico começa depois do período pedido', () => {
  const dezAnos = simulateStock('XPTO4', precos, [], 1000, 0, 10, false)!
  assert.equal(avisoDeHistoricoCurto([dezAnos]), ' O histórico de XPTO4 começa em 23/04/2021, e a conta começa nesse dia.')
  // começo pedido num fim de semana: o primeiro pregão vem dias depois, sem aviso
  assert.equal(avisoDeHistoricoCurto([{ ticker: 'XPTO4', inicio: '2021-12-08', inicioPedido: '2021-12-05' }]), '')
  assert.equal(
    avisoDeHistoricoCurto([
      { ticker: 'AAAA3', inicio: '2021-04-23', inicioPedido: '2016-12-08' },
      { ticker: 'BBBB4', inicio: '2021-04-23', inicioPedido: '2016-12-08' },
      { ticker: 'CCCC11', inicio: '2022-01-10', inicioPedido: '2016-12-08' },
    ]),
    ' O histórico começa depois do período pedido: AAAA3 e BBBB4 em 23/04/2021; CCCC11 em 10/01/2022. A conta de cada um começa nesse dia.',
  )
  const vue = readFileSync(new URL('../app/components/calculadoras/acoes/CalcAcoesSimulator.vue', import.meta.url), 'utf8')
  assert.match(vue, /avisoDeHistoricoCurto\(c\.validos\)/)
})

test('a página não promete 10 anos que o histórico não tem', () => {
  const pagina = readFileSync(new URL('../app/pages/calculadora/acoes.vue', import.meta.url), 'utf8')
  const cenarios = pagina.slice(pagina.indexOf('popularScenarios'), pagina.indexOf('const exampleCards'))
  assert.doesNotMatch(cenarios, /years=10|10 anos/)
  assert.doesNotMatch(pagina, /ITUB4 nos últimos 10 anos/)
  const metodologia = readFileSync(new URL('../app/pages/metodologia.vue', import.meta.url), 'utf8')
  assert.doesNotMatch(metodologia, /desde 2010/)
})

test('PETR4, R$ 10 mil + R$ 500/mês, 5 anos até 04/12/2026: reinvestindo fica entre R$ 95 mil e R$ 105 mil', () => {
  const r = conta('PETR4', 5, true)
  assert.equal(r.fim, '2026-12-04')
  assert.equal(r.inicio, '2021-12-06') // primeiro pregão depois de 04/12/2021
  assert.equal(r.totalInvested, 40000) // 10 mil + 60 aportes de 500
  assert.ok(r.finalValue > 95000 && r.finalValue < 105000, `final ${r.finalValue}`)
  // a conta antiga, sobre a série mista, dava R$ 470 mil com R$ 205 mil de proventos
  assert.ok(r.totalDividends > 30000 && r.totalDividends < 45000, `proventos ${r.totalDividends}`)
  // o provento de data-com 01/12/2021 (pago em 15/12) é de quem já tinha a ação: fica fora
  assert.ok(!r.dividendsHistory.some((d) => d.payment_date === '2021-12-15'))
  assert.equal(r.historicoDesde, '2021-11-01') // o meta diz 2000, mas a fixture é um recorte
  assert.equal(avisoDeHistoricoCurto([r]), '')
})

test('PETR4 5 anos sacando os proventos: perto de R$ 50 mil em ações, e os proventos em dinheiro à parte', () => {
  const r = conta('PETR4', 5, false)
  assert.ok(r.finalValue > 47000 && r.finalValue < 55000, `final ${r.finalValue}`)
  assert.equal(r.reinvested, false)
  // sem reinvestir, recebe menos (tem menos ações), mas recebe
  assert.ok(r.totalDividends > 15000 && r.totalDividends < conta('PETR4', 5, true).totalDividends)
  // as ações compradas só com dinheiro novo: 10 mil + 500/mês, nenhuma vinda de provento
  const semProvento = simulateStock('PETR4', cleanChart(fixture.PETR4.precos), [], 10000, 500, 5, false)!
  assert.equal(r.totalShares, semProvento.totalShares)
})

test('ITUB4 2 anos (o cenário que abre a página), com a bonificação de 3% de 12/2025: sem degrau e sem reajuste no front', () => {
  const { precos: p, proventos: d } = fixture.ITUB4
  assert.deepEqual(metaDaSerie(p), { base: 'cru', inicio: '2000-12-21', eventos: [{ data_com: '2011-10-31', fator: 0.01 }, { data_com: '2018-11-19', fator: 1.5 }, { data_com: '2025-12-23', fator: 1.03 }] })
  // a série já vem na base de ações de hoje: nada de salto de 3% na data-com da bonificação
  const preco = (dia: string) => p.data.find((x: { price_at: string }) => x.price_at === dia).market_price
  assert.ok(Math.abs(preco('2025-12-23') / preco('2025-12-22') - 1) < 0.025)
  // o provento também: o JCP mensal de R$ 0,01765 da época vem dividido por 1,03
  const jcp = cleanDividends(d).find((x) => x.date === '2025-12-01')!
  assert.equal(Number(jcp.value).toFixed(5), (0.01765 / 1.03).toFixed(5))
  const r = conta('ITUB4', 2, true)
  assert.equal(r.totalInvested, 22000)
  // a conta antiga dava R$ 34.221; o diagnóstico de 08/12 estimou ~R$ 28,7 mil (fim em 08/12)
  assert.ok(r.finalValue > 28000 && r.finalValue < 33000, `final ${r.finalValue}`)
  assert.ok(r.dividendsHistory.some((x) => x.label === 'JCP') && r.dividendsHistory.some((x) => x.label === 'Dividendo'))
})

test('TAEE11 5 anos: reinvestindo perto de R$ 55 mil (a conta antiga dava R$ 74,6 mil)', () => {
  const r = conta('TAEE11', 5, true)
  assert.ok(r.finalValue > 50000 && r.finalValue < 60000, `final ${r.finalValue}`)
  const s = conta('TAEE11', 5, false)
  assert.ok(s.finalValue < r.finalValue && s.totalDividends > 0)
})

test('robustez: sem meta, provento pendente, pagamento sem pregão no dia, buraco na série', () => {
  // resposta antiga, sem meta: base null (a página volta o aviso de conta em revisão)
  assert.deepEqual(metaDaSerie({ data: [] }), { base: null, inicio: null, eventos: [] })
  assert.deepEqual(metaDaSerie([{ price_at: '2026-01-02', market_price: 1 }]), { base: null, inicio: null, eventos: [] })
  assert.equal(simulateStock('X', [], [], 1000, 0, 1, true), null)
  assert.equal(simulateStock('X', cleanChart({ data: [{ price_at: '2026-01-02', market_price: 0 }] }), [], 1000, 0, 1, true), null)

  const serie = cleanChart({
    data: [
      { price_at: '2026-01-02', market_price: 10 },
      { price_at: '2026-01-09', market_price: 10 }, // sexta; pagamento no sábado 10/01 entra por este preço
      { price_at: '2026-01-12', market_price: 20 },
      // buraco: fevereiro e março sem pregão na série
      { price_at: '2026-04-01', market_price: 20 },
    ],
  })
  const provs = cleanDividends({
    data: [
      { payment_date: '2026-01-10', ex_date: '2026-01-05', payment_pending: false, rate: '1', 'label ': 'Dividendo' },
      { payment_date: '2026-01-12', ex_date: '2026-01-06', payment_pending: true, rate: '5', label: 'JCP' },
      { payment_date: '2026-06-01', ex_date: '2026-03-20', payment_pending: false, rate: '9', type: 'JCP' }, // paga depois do último pregão
    ],
  })
  const r = simulateStock('X', serie, provs, 1000, 100, 1, true)!
  // 100 ações; o dividendo de R$ 1 (R$ 100) compra 10 ações a R$ 10 (preço de sexta), não 5 a R$ 20
  assert.deepEqual(r.dividendsHistory.map((d) => [d.payment_date, d.totalReceived, d.sharesAtTime]), [['2026-01-10', 100, 100]])
  // abril recebe os aportes de fevereiro, março e abril (o buraco não some com dinheiro)
  assert.equal(r.totalInvested, 1000 + 3 * 100)
  assert.equal(r.totalShares, 100 + 10 + 300 / 20)
})

test('o simulador e o planejamento pedem a série e os proventos com base=cru', () => {
  for (const p of ['app/components/calculadoras/acoes/CalcAcoesSimulator.vue', 'app/components/calculadoras/planejamento/planning-math.ts']) {
    const src = ler(p)
    assert.match(src, /\/prices\?mode=full&base=cru/, p)
    assert.match(src, /\/dividends\/\$\{ticker\}\?base=cru/, p)
    assert.doesNotMatch(src, /prices\?mode=full[`'"]/, p)
  }
  // o aviso de conta em revisão só volta com a série antiga (sem meta.base = 'cru')
  assert.match(ler('app/components/calculadoras/acoes/CalcAcoesSimulator.vue'), /c\.serieMista \? AVISO_CONTA_EM_REVISAO : ''/)
})

test('o aviso do histórico curto usa o maior entre meta.inicio e INICIO_CONFERIDO', () => {
  assert.equal(INICIO_CONFERIDO, '2021-04-23')
  const precos = cleanChart({ data: ['2007-11-13', '2016-12-05', '2021-12-06', '2026-12-04'].map((price_at, i) => ({ price_at, market_price: 4 + i })) })
  // 30 anos de TAEE11 (meta.inicio 2007): o trecho antes de 23/04/2021 não foi conferido, a conta começa depois
  const longo = simulateStock('TAEE11', precos, [], 1000, 0, 30, true, { historicoDesde: '2007-11-13' })!
  assert.equal(longo.inicio, '2021-12-06')
  // papel novo (meta.inicio depois da data conferida): vale o meta.inicio
  const novo = simulateStock('NOVO11', cleanChart({ data: [{ price_at: '2023-03-01', market_price: 10 }, { price_at: '2026-12-04', market_price: 12 }] }), [], 1000, 0, 10, true, { historicoDesde: '2023-03-01' })!
  assert.equal(avisoDeHistoricoCurto([novo]), ' O histórico de NOVO11 começa em 01/03/2023, e a conta começa nesse dia.')
  assert.doesNotMatch(ler('app/components/calculadoras/acoes/stock-math.ts').replace(/INICIO_CONFERIDO = '2021-04-23'/, ''), /23\/04\/2021'|abril de 2021/)
})

test('10 anos começam em 23/04/2021 (ou no primeiro pregão depois), avisam, e nenhum provento de data-com anterior entra', () => {
  const datas = ['2016-12-05', '2019-06-03', '2021-04-22', '2021-04-23', '2021-05-03', '2026-12-04']
  const precos = cleanChart({ data: datas.map((price_at) => ({ price_at, market_price: 10 })) })
  const provs = cleanDividends({ data: [
    { payment_date: '2019-07-01', ex_date: '2019-06-20', rate: '1', 'label ': 'Dividendo' }, // tudo antes
    { payment_date: '2021-05-10', ex_date: '2021-04-20', rate: '1', 'label ': 'JCP' }, // data-com antes, pago depois
    { payment_date: '2021-05-10', ex_date: '2021-04-26', rate: '0.5', 'label ': 'JCP' }, // entra
  ] })
  const r = simulateStock('ITUB4', precos, provs, 1000, 0, 10, true, { historicoDesde: '2000-12-21' })!
  assert.equal(r.inicio, '2021-04-23')
  assert.equal(r.historicoDesde, '2021-04-23')
  assert.equal(r.inicioPedido, '2016-12-04')
  assert.deepEqual(r.dividendsHistory.map((d) => [d.payment_date, d.rate]), [['2021-05-10', 0.5]])
  assert.equal(avisoDeHistoricoCurto([r]), ' O histórico de ITUB4 começa em 23/04/2021, e a conta começa nesse dia.')
  // com a série real da fixture (PETR4 recortada desde 11/2021) e no ar: o aviso sai ao pedir 10 anos
  const { precos: p, proventos: d } = fixture.PETR4
  const dez = simulateStock('PETR4', cleanChart(p), cleanDividends(d), 10000, 500, 10, true, { historicoDesde: metaDaSerie(p).inicio })!
  assert.match(avisoDeHistoricoCurto([dez]), /O histórico de PETR4 começa em/)
})

// Trava de eventos (09/12/2026): antes de DADO_CRU_DESDE o market_prices já vinha ajustado por
// desdobramento/bonificação e a rota base=cru divide de novo; papel com evento na janela trava.
const serieSemanal = cleanChart({
  data: Array.from({ length: 300 }, (_, i) => {
    const d = new Date(Date.UTC(2021, 11, 6 + i * 7))
    return { price_at: d.toISOString().slice(0, 10), market_price: 10 }
  }).filter((p) => p.price_at <= '2026-12-04').concat([{ price_at: '2026-12-04', market_price: 10 }]),
})
const simCom = (ticker: string, eventos: { data_com: string; fator: number }[], anos = 5) =>
  simulateStock(ticker, serieSemanal, [], 10000, 500, anos, true, { historicoDesde: '2000-01-03', eventos })!

test('trava de eventos: constantes e a conta dos fatores', () => {
  assert.equal(DADO_CRU_DESDE, '2026-05-08')
  assert.equal(TOLERANCIA_EVENTO, 0.04)
  const r = eventosNaoConferidos([{ data_com: '2024-04-15', fator: 2 }, { data_com: '2004-01-23', fator: 0.001 }, { data_com: '2026-06-01', fator: 2 }], '2021-12-06')
  assert.deepEqual(r, { eventos: [{ data_com: '2024-04-15', fator: 2 }], produto: 2, trava: true, ultimo: '2024-04-15' })
  // desdobramento e grupamento que se anulam no produto travam do mesmo jeito (o trecho do meio está errado)
  assert.equal(eventosNaoConferidos([{ data_com: '2022-01-10', fator: 2 }, { data_com: '2023-01-10', fator: 0.5 }], '2021-12-06').trava, true)
  // meta.eventos lido da resposta; resposta sem meta → sem eventos
  assert.deepEqual(metaDaSerie({ data: [], meta: { base: 'cru', inicio: '2000-01-03', eventos: [{ data_com: '2024-04-15', fator: 2 }] } }).eventos, [{ data_com: '2024-04-15', fator: 2 }])
  assert.deepEqual(metaDaSerie({ data: [] }).eventos, [])
})

test('BBAS3-like (×2 em 15/04/2024, dentro da janela de 5 anos) trava, com a data do evento', () => {
  const r = simCom('BBAS3', [{ data_com: '2004-01-23', fator: 0.001 }, { data_com: '2024-04-15', fator: 2 }])
  assert.equal(r.emRevisao, true)
  assert.equal(r.revisaoDesde, '2024-04-15')
  assert.deepEqual(avisoDeRevisao([r]), ['A conta de BBAS3 está em revisão: o papel teve desdobramento, grupamento ou bonificação em 15/04/2024 e o histórico antes dessa data está sendo corrigido. Um período que comece depois dessa data sai certo.'])
  assert.doesNotMatch(avisoDeRevisao([r])[0]!, /—|–/)
  // 2 anos (desde 12/2024) começam depois do evento: a conta sai, e o botão oferece 2 anos
  assert.equal(simCom('BBAS3', [{ data_com: '2024-04-15', fator: 2 }], 2).emRevisao, false)
  assert.equal(anosDepoisDoEvento('2026-12-04', '2024-04-15'), 2)
  // MGLU3-like ×1,05 em 29/12/2025: nem 1 ano cabe depois, sem botão
  assert.equal(simCom('MGLU3', [{ data_com: '2025-12-29', fator: 1.05 }], 1).emRevisao, true)
  assert.equal(anosDepoisDoEvento('2026-12-04', '2025-12-29'), 0)
})

test('ITUB4-like (×1,03), evento antes do início e evento depois de 08/05/2026 não travam', () => {
  assert.equal(simCom('ITUB4', [{ data_com: '2025-12-23', fator: 1.03 }], 2).emRevisao, false)
  assert.equal(simCom('ITUB4', [{ data_com: '2018-11-19', fator: 1.5 }]).emRevisao, false)
  assert.equal(simCom('XPTO3', [{ data_com: '2026-06-15', fator: 2 }]).emRevisao, false)
  assert.equal(simCom('XPTO3', [{ data_com: DADO_CRU_DESDE, fator: 2 }]).emRevisao, false)
  // sem eventos (PETR4 e TAEE11 na janela): conta normal; a fixture real também
  assert.equal(conta('PETR4', 5, true).emRevisao, false)
  assert.equal(conta('ITUB4', 2, true).emRevisao, false)
})

test('carteira de dois papéis com um em revisão: o resultado inteiro vira o aviso', () => {
  const ok = simCom('PETR4', [])
  const trava = simCom('BBAS3', [{ data_com: '2024-04-15', fator: 2 }])
  assert.equal(avisoDeRevisao([ok, trava]).length, 1)
  assert.deepEqual(avisoDeRevisao([ok]), [])
  const vue = ler('app/components/calculadoras/acoes/CalcAcoesSimulator.vue')
  assert.match(vue, /const revisao = avisoDeRevisao\(validos\)/)
  assert.match(vue, /if \(conta\.revisao\.length\) \{[\s\S]*?estado: 'revisao' as const/)
  assert.match(vue, /calculo\.estado === 'revisao'/)
  assert.match(vue, /eventos: h\.meta\.eventos/)
  // o planejamento deixa o papel em revisão de fora, como sem dado
  assert.match(ler('app/components/calculadoras/planejamento/planning-math.ts'), /if \(sim\.emRevisao\) return null/)
})

// 4. (10/12/2026) "Quanto essas ações pagaram por mês": a média mensal de
// proventos sai da própria conta (dividendsHistory, inicio e fim), sem projeção.
test('média mensal de proventos: período e últimos 12 meses, a partir da própria conta', () => {
  const r = conta('PETR4', 5, true)
  const m = proventosPorMes([r])!
  assert.equal(m.inicio, r.inicio)
  assert.equal(m.fim, r.fim)
  assert.equal(m.totalPeriodo, r.totalDividends)
  assert.ok(m.meses > 59.5 && m.meses < 60.5, `meses ${m.meses}`)
  assert.equal(m.mediaPeriodo, r.totalDividends / m.meses)
  // os 12 meses: só pagamentos depois de 04/12/2025, divididos por 12
  const doze = r.dividendsHistory.filter((d) => d.payment_date > '2025-12-04').reduce((a, d) => a + d.totalReceived, 0)
  assert.ok(doze > 0)
  assert.equal(m.total12m, doze)
  assert.equal(m.media12m, doze / 12)
})

test('média mensal: um ano só não repete a conta; carteira soma os papéis; vazio é null', () => {
  const umAno = proventosPorMes([conta('PETR4', 1, true)])!
  assert.equal(umAno.total12m, null)
  assert.equal(umAno.media12m, null)
  assert.ok(umAno.meses > 11 && umAno.meses < 12.5)
  const a = conta('PETR4', 2, false)
  const b = conta('TAEE11', 2, false)
  const junto = proventosPorMes([a, b])!
  assert.ok(Math.abs(junto.totalPeriodo - (a.totalDividends + b.totalDividends)) < 1e-6)
  // sacando, o dinheiro recebido conta do mesmo jeito
  assert.ok(junto.mediaPeriodo > 0 && junto.media12m! > 0)
  assert.equal(proventosPorMes([]), null)
  // período curtíssimo não divide por menos de um mês
  assert.equal(proventosPorMes([{ inicio: '2026-12-01', fim: '2026-12-04', dividendsHistory: [] }])!.meses, 1)
})

test('a média mensal exige uma conta pronta e proventos disponíveis para todos os ativos válidos', () => {
  const vue = ler('app/components/calculadoras/acoes/CalcAcoesSimulator.vue')
  assert.match(vue, /const pronto = computed\(\(\) => \(calculo\.value\.estado === 'pronto' \? calculo\.value : null\)\)/)
  assert.match(vue, /const semProventos = conta\.validos\.filter\(a => lidos\.value\[a\.ticker\]\?\.semProventos\)/)
  assert.match(vue, /const porMes = computed\(\(\) => \(pronto\.value && !pronto\.value\.semProventos\.length \? proventosPorMes\(pronto\.value\.validos\) : null\)\)/)
  // No HTML inicial o título e a explicação ficam acessíveis durante a leitura.
  const bloco = /<section v-if="porMes \|\| calculo\.estado === 'lendo'"[^>]*>([\s\S]*?)<\/section>/.exec(vue)?.[1] ?? ''
  assert.match(bloco, /Quanto essas ações pagaram por mês<\/h2>/)
  assert.match(bloco, /porMesTabela\?\.apoio \?\? PORMES_ESPERA/)
  assert.match(bloco, /<CalcTableCard\s+v-if="porMesTabela"[^>]*:rows="porMesTabela\.linhas"/)
  assert.match(bloco, /É a média do passado, não uma previsão\./)
})
