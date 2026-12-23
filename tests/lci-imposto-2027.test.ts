/**
 * O imposto de LCI, LCA, CRI, CRA e LIG muda com a data de emissão (Lei
 * 15.588/2026, arts. 36, 38 e 40): até 31/12/2026, isentas para pessoa física;
 * a partir de 1º/01/2027, 5% na fonte sobre o rendimento.
 * Os números daqui foram feitos à parte, numa planilha, antes do código.
 */
import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineComponent, h, nextTick, ref, type Ref } from 'vue'
import { globais, montarNoCliente, renderizar, urlDe } from './montar-sfc.ts'
import {
  emissaoDoLinkRf,
  emissaoNoDiaRf,
  equivalenciaRf,
  irLciLcaRf,
  irRegressivoRf,
  simularRendaFixa,
  type EmissaoRf,
  type EntradaRf,
} from '../app/utils/rendaFixa.ts'
import { evolucaoCdi, linhasPorValorCdi, simularCdi, type EntradaCdi } from '../app/utils/cdi.ts'
import { compararRendaFixa, lciQueEmpata, type EntradaComparar } from '../app/utils/rendaFixaComparar.ts'
import { linkSimulacao, numeroSimulacao } from '../app/utils/linkSimulacao.ts'
import { completarEmissaoLci, useSimulations } from '../app/composables/useSimulations.ts'
import { CDB_LCI_LCA_GUIDE } from '../app/content/guias/cdb-lci-lca.ts'

const raiz = new URL('../', import.meta.url)
const ler = (f: string) => readFileSync(new URL(f, raiz), 'utf8')
const perto = (a: number, b: number, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`)
const EMISSOES: EmissaoRf[] = [2026, 2027]

const lci: EntradaRf = { valor: 10_000, dias: 365, titulo: 'lci', emissao: 2026, indexador: 'cdi', taxa: 100, premissas: { cdiAnual: 14, ipcaAnual: 4.5 } }

/* ——— a data decide ——— */

test('a emissão vem do dia: 31/12/2026 ainda é isenta, 1º/01/2027 já paga', () => {
  assert.equal(emissaoNoDiaRf('2026-12-31'), 2026)
  assert.equal(emissaoNoDiaRf('2027-01-01'), 2027)
  assert.equal(emissaoNoDiaRf('2031-05-10'), 2027)
  // um título feito alguns dias depois
  assert.equal(emissaoNoDiaRf('2026-12-31', 1), 2027)
  assert.equal(emissaoNoDiaRf('2026-10-15', 77), 2026)
  assert.equal(emissaoNoDiaRf('2026-10-15', 78), 2027)
  assert.deepEqual(EMISSOES.map(irLciLcaRf), [0, 0.05])
})

test('o link só aceita as duas emissões; vazio ou lixo não escolhe nada', () => {
  for (const v of ['2026', 2026]) assert.equal(emissaoDoLinkRf(v), 2026)
  for (const v of ['2027', 2027]) assert.equal(emissaoDoLinkRf(v), 2027)
  for (const v of ['', undefined, null, '2025', '2028', '2027.5', 'lci', Number.NaN]) assert.equal(emissaoDoLinkRf(v), null, String(v))
})

test('a conta de LCI ou LCA guardada antes do campo ganha a emissão de 2026; a de CDB e a só de aportes, não', () => {
  const lciGuardada = { valor: 10_000, prazo: 1, taxa: 100, unidade: 'anos', titulo: 'lci' }
  const rf = { valor: 10_000, aporte: 0, prazo: 1, cdb: 100, lci: 90, unidade: 'anos' }
  for (const calculadora of ['cdb', 'cdi']) {
    assert.deepEqual(completarEmissaoLci(calculadora, lciGuardada), { ...lciGuardada, emitida: 2026 })
    // quem já disse a emissão fica com a dela
    assert.equal(completarEmissaoLci(calculadora, { ...lciGuardada, emitida: 2027 }).emitida, 2027)
    assert.equal('emitida' in completarEmissaoLci(calculadora, { ...lciGuardada, titulo: 'cdb' }), false)
  }
  assert.deepEqual(completarEmissaoLci('renda-fixa', rf), { ...rf, emitida: 2026 })
  assert.equal(completarEmissaoLci('renda-fixa', { ...rf, emitida: 2027 }).emitida, 2027)
  for (const [calculadora, conta] of [['cdi', { ...lciGuardada, valor: 0, aporte: 500 }], ['renda-fixa', { ...rf, valor: 0, aporte: 500 }], ['acoes', { valor: 100, tickers: 'ITUB4' }]] as const) {
    assert.equal(completarEmissaoLci(calculadora, conta), conta, calculadora)
  }
})

/* ——— um valor só ——— */

test('R$ 10.000 a 100% de um CDI de 14% por 1 ano: 11.400 isenta, 11.330 com os 5%, 11.155 no CDB', () => {
  const antes = simularRendaFixa(lci)!
  const depois = simularRendaFixa({ ...lci, emissao: 2027 })!
  assert.deepEqual([antes.ir, antes.iof, antes.aliquotaIr], [0, 0, 0])
  perto(antes.liquido, 11_400)
  assert.equal(depois.aliquotaIr, 0.05)
  assert.equal(depois.iof, 0)
  perto(depois.ir, 70)
  perto(depois.liquido, 11_330)
  // no CDB a emissão não muda nada
  for (const emissao of EMISSOES) perto(simularRendaFixa({ ...lci, titulo: 'cdb', emissao })!.liquido, 11_155)
})

test('LCI a 90% do CDI de 13,65%: os números feitos à mão em quatro prazos', () => {
  const e: EntradaRf = { ...lci, taxa: 90, premissas: { cdiAnual: 13.65, ipcaAnual: 4.5 } }
  const casos = [[183, 594.38, 29.72], [365, 1220.54, 61.03], [730, 2590.05, 129.5], [1095, 4126.72, 206.34]] as const
  for (const [dias, rendimento, imposto] of casos) {
    const antes = simularRendaFixa({ ...e, dias })!
    const depois = simularRendaFixa({ ...e, dias, emissao: 2027 })!
    perto(antes.rendimentoLiquido, rendimento)
    perto(depois.ir, imposto)
    // 5% em qualquer prazo, sem tabela regressiva, e só sobre o rendimento
    perto(depois.ir / depois.rendimentoBruto, 0.05, 1e-12)
    perto(depois.rendimentoLiquido, rendimento - imposto, 0.011)
  }
  // prefixada e IPCA + seguem a mesma regra
  perto(simularRendaFixa({ ...lci, indexador: 'pre', taxa: 10, emissao: 2027 })!.liquido, 10_950)
  perto(simularRendaFixa({ ...lci, indexador: 'ipca', taxa: 6, emissao: 2027 })!.liquido, 10_000 + 1_077 * 0.95)
})

test('equivalência nas quatro faixas do IR, nos dois sentidos', () => {
  // [dias, alíquota do CDB, CDB que empata com a LCI de 90% do CDI: até 2026 e de 2027 em diante]
  const faixas = [[180, 0.225, 115.1854, 109.6236], [360, 0.2, 110.9605, 105.7731], [720, 0.175, 106.6733, 101.9822], [1080, 0.15, 103.0741, 98.7891]] as const
  for (const [dias, ir, em2026, em2027] of faixas) {
    assert.equal(irRegressivoRf(dias), ir)
    for (const [emissao, esperado, fica] of [[2026, em2026, 1], [2027, em2027, 0.95]] as const) {
      const e: EntradaRf = { ...lci, dias, taxa: 90, emissao }
      const taxa = equivalenciaRf(e, 'cdb')!
      perto(taxa, esperado, 0.0001)
      const cdb = simularRendaFixa({ ...e, titulo: 'cdb', taxa })!
      const letra = simularRendaFixa(e)!
      perto(cdb.liquido, letra.liquido, 1e-6)
      // no rendimento do período a regra é exata: LCI × o que fica ÷ (1 − IR do CDB)
      perto(cdb.rendimentoBruto / letra.rendimentoBruto, fica / (1 - ir), 1e-9)
      // o caminho de volta devolve a taxa de partida
      perto(equivalenciaRf({ ...e, titulo: 'cdb', taxa }, 'lci')!, 90, 1e-6)
    }
  }
  // o empate com o CDB de 100% de um CDI de 14% em 1 ano
  const cdb: EntradaRf = { ...lci, titulo: 'cdb' }
  perto(equivalenciaRf(cdb, 'lci')!, 83.4156, 0.0001)
  perto(equivalenciaRf({ ...cdb, emissao: 2027 }, 'lci')!, 87.5641, 0.0001)
})

/* ——— aporte mensal: cada aporte é um título novo ——— */

const dinheiro = { inicial: 10_000, mensal: 500, meses: 24, percentual: 100, cdiAnual: 14 }
const naLci = (emissao: EmissaoRf, inicio = '2026-12-23'): EntradaCdi => ({ ...dinheiro, titulo: 'lci', emissao, inicio })

test('aporte que atravessa a virada: só o feito em 2027 paga', () => {
  // começa em 15/10/2026; os aportes caem em 14/11, 15/12, 14/01/2027 e no dia do resgate
  const e: EntradaCdi = { inicial: 1_000, mensal: 1_000, meses: 4, percentual: 100, cdiAnual: 14, titulo: 'lci', emissao: 2026, inicio: '2026-10-15' }
  const c = simularCdi(e)!
  const rendimentoDeJaneiro = 1_000 * 1.14 ** ((122 - 91) / 365) - 1_000
  perto(c.ir, rendimentoDeJaneiro * 0.05, 1e-9)
  perto(c.ir, 0.5595, 0.0001)
  assert.equal(c.iof, 0)
  // a mesma conta começada um mês antes fica inteira em 2026, e um ano antes também
  assert.equal(simularCdi({ ...e, meses: 2 })!.ir, 0)
  assert.equal(simularCdi({ ...e, inicio: '2025-10-15' })!.ir, 0)
  // emitida em 2027, tudo paga: 5% do rendimento inteiro
  const depois = simularCdi({ ...e, emissao: 2027 })!
  perto(depois.ir, 111.676632 * 0.05, 1e-5)
})

test('valor inicial isento e aportes com 5%: R$ 10.000 mais R$ 500 por mês, 2 anos', () => {
  const antes = simularCdi(naLci(2026))!
  const depois = simularCdi(naLci(2027))!
  const cdb = simularCdi({ ...dinheiro, titulo: 'cdb' })!
  perto(antes.ir, 82.21)
  perto(antes.liquido, 26_558.01)
  perto(depois.ir, 232.01)
  perto(depois.liquido, 26_408.21)
  perto(cdb.liquido, 25_891.6)
  // só aportes daqui para a frente: a emissão do valor inicial não muda nada
  const so = (emissao: EmissaoRf) => simularCdi({ ...naLci(emissao), inicial: 0, mensal: 1_000, meses: 60 })!.liquido
  perto(so(2026), 83_075)
  assert.equal(so(2026), so(2027))
  // sem aporte, é a conta de um valor só
  perto(simularCdi({ ...naLci(2027), mensal: 0, meses: 12 })!.liquido, 11_330)
})

test('a evolução e a tabela de valores usam a mesma regra', () => {
  const linhas = evolucaoCdi(naLci(2026))
  perto(linhas.at(-1)!.imposto, 82.21)
  assert.equal(linhas[0]!.imposto, 0, 'no primeiro resgate o aporte ainda não rendeu')
  assert.deepEqual(evolucaoCdi({ ...naLci(2026), mensal: 0 }).map((l) => l.imposto), Array(24).fill(0))
  const dezMil = linhasPorValorCdi(14).find((l) => l.valor === 10_000)!
  perto(dezMil.liquido1a, 1_155)
  perto(dezMil.lci2026, 1_400)
  perto(dezMil.lci2027, 1_330)
})

test('sem dizer o título, a conta cobra o imposto do CDB: nunca isenta por engano', () => {
  const semTitulo = { ...dinheiro, mensal: 0, meses: 12 } as EntradaCdi
  perto(simularCdi(semTitulo)!.liquido, 11_155)
})

/* ——— os quatro lado a lado ——— */

const comparar: EntradaComparar = { inicial: 10_000, mensal: 0, meses: 12, cdbPct: 100, lciPct: 90, emissao: 2026, inicio: '2026-12-23', cdiAnual: 14, selicAnual: 14, poupancaMensal: 0.6 }

test('o simulador de renda fixa desconta os 5% da LCI e acha o empate de cada emissão', () => {
  const linha = (e: EntradaComparar) => compararRendaFixa(e)!.find((l) => l.produto === 'lci')!
  assert.equal(linha(comparar).descontos, 0)
  const depois = linha({ ...comparar, emissao: 2027 })
  perto(depois.descontos, depois.bruto * 0.05 - 500, 1e-9)
  for (const [meses, em2026, em2027] of [[5, 77.9665, 81.9804], [12, 83.4156, 87.5641], [24, 86.5678, 90.6235], [36, 87.2816, 91.1417], [60, 88.5761, 92.0735]] as const) {
    perto(lciQueEmpata({ ...comparar, meses })!, em2026, 0.0001)
    const pct = lciQueEmpata({ ...comparar, meses, emissao: 2027 })!
    perto(pct, em2027, 0.0001)
    const linhas = compararRendaFixa({ ...comparar, meses, emissao: 2027, lciPct: pct })!
    perto(linhas.find((l) => l.produto === 'lci')!.liquido, linhas.find((l) => l.produto === 'cdb')!.liquido, 1e-6)
  }
  // com aporte mensal, a isenta deixa de ser inteira isenta e o empate sobe
  const mensal = { ...comparar, mensal: 500, meses: 24 }
  perto(lciQueEmpata(mensal)!, 86.746, 0.0001)
  perto(lciQueEmpata({ ...mensal, emissao: 2027 })!, 89.4041, 0.0001)
})

/* ——— as três calculadoras montadas ——— */

type Props = Record<string, any>
/** o que cada peça do cartão recebeu, em ordem: as peças viram cascas que só desenham os slots */
let recebeu: { peca: string; props: Props }[] = []
const casca = (peca: string) => defineComponent({
  inheritAttrs: false,
  setup: (_p, { attrs, slots }) => () => {
    const props: Props = { ...attrs }
    recebeu.push({ peca, props })
    const escolhida = props.opcoes?.find((o: Props) => o.value === props.modelValue)
    return h('div', [escolhida?.label, ...Object.values(slots).map((s) => s?.({ controles: {} }))])
  },
})
const PECAS = Object.fromEntries([
  'CalcConta', 'CalcCompartilhar', 'CalcSimSaves', 'CalcFrase', 'CalcFraseCampo', 'CalcFraseOpcao', 'CalcNumero',
  'CalcBarras', 'CalcPremissas', 'CalcSliderField', 'CalcTableCard', 'CalcCurva', 'NuxtLink',
].map((n) => [n, casca(n)]))
const todas = (peca: string, campo?: string) => recebeu
  .filter((r) => r.peca === peca && (!campo || r.props.rotulo === campo || r.props.variant === campo))
  .map((r) => r.props)
const peca = (nome: string, campo?: string) => todas(nome, campo).at(-1)!
const emitida = () => peca('CalcFraseOpcao', 'Emitida')?.modelValue as EmissaoRf | undefined
const linkDaTela = () => peca('CalcCompartilhar').link as string

const TAXAS = { cdiAnual: 14, cdiData: '2026-12-22', cdiSerie: 4389, selicMeta: 14.25, selicMetaData: '2026-12-22', selicAnual: 14, selicData: '2026-12-22', poupancaMensal: 0.6, poupancaInicio: '2026-12-22' }
/** o que o servidor manda no HTML e o navegador lê ao hidratar */
let payload = new Map<string, Ref<unknown>>()
let query: Record<string, string> = {}

const SECOES = {
  cdb: 'app/components/calculadoras/cdb/CalcCdbSection.vue',
  cdi: 'app/components/calculadoras/cdi/CalcCdiSection.vue',
  'renda-fixa': 'app/components/calculadoras/renda-fixa/CalcRendaFixaSection.vue',
} as const
type Conta = keyof typeof SECOES
/** a ajuda do campo "Emitida": a lei pede as duas datas, a da emissão e a do pagamento (art. 38) */
const AJUDA = 'LCI e LCA emitidas e pagas até 31/12/2026: isentas para pessoa física. A partir de 1º/01/2027: 5% de imposto na fonte (Lei 15.588/2026).'
const DO_APORTE = /Cada aporte é um título novo: os feitos a partir de 2027 pagam os 5%\./
/** no CDB e no CDI o campo só aparece quando o título é a LCI ou LCA */
const LINK_ANTIGO: Record<Conta, string> = {
  cdb: '/calculadora/cdb?valor=10.000&prazo=1&unidade=anos&titulo=lci&tipo=cdi&taxa=100&cdi=14',
  cdi: '/calculadora/cdi?valor=10.000&aporte=500&prazo=2&unidade=anos&taxa=100&titulo=lci&cdi=14',
  'renda-fixa': '/calculadora/renda-fixa?valor=10000&aporte=0&prazo=1&cdb=100&lci=100&unidade=anos',
}

async function secao(conta: Conta) {
  globais(await import(urlDe('app/composables/useEmissaoLci.ts')), {
    linkSimulacao, numeroSimulacao,
    useRoute: () => ({ query }),
    useState: (chave: string, inicial: () => unknown) => {
      if (!payload.has(chave)) payload.set(chave, ref(inicial()))
      return payload.get(chave)
    },
    useAsyncData: async (chave: string) => ({ data: ref(chave === 'quanto-rende-taxas' ? TAXAS : null) }),
  })
  return (await import(urlDe(SECOES[conta]))).default
}
const abrir = (link: string) => { query = Object.fromEntries(new URL(link, 'https://aportou.com.br').searchParams) }
/** o HTML do servidor num instante, sem nada guardado de antes */
async function noServidor(t: TestContext, conta: Conta, agora: string, link = LINK_ANTIGO[conta]) {
  t.mock.timers.reset()
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(agora) })
  payload = new Map()
  recebeu = []
  abrir(link)
  return renderizar(await secao(conta), {}, PECAS)
}
/** o navegador com o payload que o servidor deixou */
async function noNavegador(t: TestContext, conta: Conta, agora: string) {
  t.mock.timers.setTime(Date.parse(agora))
  recebeu = []
  const tela = await montarNoCliente(await secao(conta), PECAS)
  await nextTick()
  assert.equal(tela.erro(), null)
  return tela
}

/** a lista de contas guardadas, com uma API que devolve o que tem e, ao salvar, o que recebeu */
async function contasGuardadas(conta: Conta, guardadas: Props[]) {
  const daApi = (params: Props, i: number) => ({ id: i, calculator: conta, label: 'guardada', params, result: null, created_at: null })
  globais({
    useSimulations,
    useApi: () => ({ authFetch: async (_rota: string, pedido: Props) => (pedido.body ? { simulation: daApi(pedido.body.params, 99) } : { simulations: guardadas.map(daApi) }) }),
    useAuthState: () => ({ isAuthenticated: ref(true) }),
    useCadastroFolha: () => ({}), useGestoDaPagina: () => ({}), useModalA11y: () => {},
  })
  payload = new Map()
  const sims = useSimulations(conta)
  await sims.hydrate()
  return sims
}
/** "Simulação salva" ou "Salvar simulação": a estrela de verdade, com a conta da tela e a lista acima */
async function estrela() {
  const { default: CalcSimSaves } = await import(urlDe('app/components/calc/CalcSimSaves.vue'))
  const nada = { render: () => null }
  const html = await renderizar(CalcSimSaves, { ...peca('CalcSimSaves', 'save') }, { CadastroNaPagina: nada, MarcaCorte: nada })
  return /aria-label="([^"]+)"/.exec(html)![1]
}
/** o toque numa linha de "Salvas": os números e os textos vão em dois avisos (applyAndClose, em CalcSimSaves) */
async function reabrir(params: Props) {
  const historico = peca('CalcSimSaves', 'history')
  const so = (tipo: string) => Object.fromEntries(Object.entries(params).filter(([, v]) => typeof v === tipo))
  historico.onApply(so('number'))
  historico.onApplyTextos(so('string'))
  await nextTick()
}

for (const conta of Object.keys(SECOES) as Conta[]) {
  test(`${conta}: o padrão segue o dia de São Paulo, igual no servidor e no navegador`, async (t) => {
    // 23h59 de 31/12 em São Paulo já é 2027 em Londres
    const antes = await noServidor(t, conta, '2026-12-31T23:59:59-03:00')
    assert.equal(emitida(), 2026)
    assert.match(antes, /até 31\/12\/2026/)

    // o HTML guardado na borda passa da meia-noite: o navegador nasce igual ao servidor e só depois corrige
    const tela = await noNavegador(t, conta, '2027-01-01T00:00:01-03:00')
    const vistas = todas('CalcFraseOpcao', 'Emitida').map((p) => p.modelValue)
    assert.deepEqual([vistas[0], vistas.at(-1)], [2026, 2027])
    // quem comprou o título em 2026 escolhe a emissão, e o dia de hoje não desfaz a escolha
    peca('CalcFraseOpcao', 'Emitida')['onUpdate:modelValue'](2026)
    await nextTick()
    assert.equal(emitida(), 2026)
    assert.match(linkDaTela(), /[?&]emitida=2026(&|$)/)
    tela.desmontar()

    await noServidor(t, conta, '2027-01-01T00:00:00-03:00')
    assert.equal(emitida(), 2027)
  })

  test(`${conta}: a emissão vai no link e volta dele; link antigo ou estragado abre com o padrão do dia`, async (t) => {
    for (const emissao of EMISSOES) {
      await noServidor(t, conta, '2026-12-23T12:00:00-03:00', `${LINK_ANTIGO[conta]}&emitida=${emissao}`)
      assert.equal(emitida(), emissao)
      const { link, valor } = { link: linkDaTela(), valor: peca('CalcNumero').valor }
      await noServidor(t, conta, '2026-12-23T12:00:00-03:00', link)
      assert.deepEqual([emitida(), peca('CalcNumero').valor, linkDaTela()], [emissao, valor, link])
      // aberto do outro lado da virada, o link continua falando do mesmo título
      await noServidor(t, conta, '2027-03-10T12:00:00-03:00', link)
      assert.equal(emitida(), emissao)
    }
    for (const lixo of ['', '&emitida=', '&emitida=2030', '&emitida=ontem']) {
      await noServidor(t, conta, '2026-12-23T12:00:00-03:00', LINK_ANTIGO[conta] + lixo)
      assert.equal(emitida(), 2026, lixo)
      await noServidor(t, conta, '2027-03-10T12:00:00-03:00', LINK_ANTIGO[conta] + lixo)
      assert.equal(emitida(), 2027, lixo)
    }
  })

  test(`${conta}: a conta guardada leva a emissão como número e reabre com ela`, async (t) => {
    await noServidor(t, conta, '2026-12-23T12:00:00-03:00')
    const tela = await noNavegador(t, conta, '2026-12-23T12:00:00-03:00')
    const guardada = peca('CalcSimSaves', 'save')
    // a API só aceita texto nos campos que já conhece: um campo novo vai como número
    for (const [chave, v] of Object.entries(guardada.params)) assert.equal(typeof v, 'number', chave)
    assert.equal(guardada.params.emitida, 2026)
    assert.deepEqual(peca('CalcSimSaves', 'convite').params, guardada.params)

    await reabrir({ ...guardada.params, ...guardada.textos, emitida: 2027 })
    assert.equal(emitida(), 2027)
    tela.desmontar()
  })

  test(`${conta}: a conta guardada antes do campo reabre com o mesmo número e a estrela acesa, dos dois lados da virada`, async (t) => {
    await noServidor(t, conta, '2026-12-23T12:00:00-03:00')
    const { params, textos } = peca('CalcSimSaves', 'save')
    const { emitida: _sem, ...antiga } = { ...params, ...textos }
    const numero = peca('CalcNumero').valor
    for (const [dia, padrao] of [['2026-12-23T12:00:00-03:00', 2026], ['2027-01-05T12:00:00-03:00', 2027]] as const) {
      await noServidor(t, conta, dia)
      const tela = await noNavegador(t, conta, dia)
      assert.equal(emitida(), padrao)
      const { items, save } = await contasGuardadas(conta, [antiga])
      // antes de reabrir, em janeiro, a tela mostra uma LCI de 2027: não é a conta guardada
      assert.equal(await estrela(), padrao === 2026 ? 'Simulação salva' : 'Salvar simulação')
      await reabrir(items.value[0]!.params)
      assert.deepEqual([emitida(), peca('CalcNumero').valor], [2026, numero], dia)
      assert.equal(await estrela(), 'Simulação salva', dia)
      tela.desmontar()
      // a que esperava no navegador desde antes do campo e só agora foi salva
      await save({ label: 'guardada', params: antiga })
      assert.deepEqual(items.value.map((s) => s.params.emitida), [2026, 2026])
    }
    if (conta === 'renda-fixa') return
    // a conta de CDB não guarda emissão: a estrela dela segue como estava
    await noServidor(t, conta, '2027-01-05T12:00:00-03:00', LINK_ANTIGO[conta].replace('titulo=lci', 'titulo=cdb'))
    const doCdb = peca('CalcSimSaves', 'save')
    assert.equal('emitida' in doCdb.params, false)
    await contasGuardadas(conta, [{ ...doCdb.params, ...doCdb.textos }])
    assert.equal(await estrela(), 'Simulação salva')
  })
}

test('o link com tudo preenchido abre a LCI de 2027 com o imposto, e a tela devolve a mesma conta', async (t) => {
  const link = '/calculadora/cdb?valor=10000&prazo=1&unidade=anos&titulo=lci&emitida=2027&tipo=cdi&taxa=90&cdi=13.65'
  const naTela = () => [emitida(), ...[peca('CalcNumero').valor, ...peca('CalcNumero').comparar.map((c: Props) => c.valor)].map((v: string) => v.replace(/\s/g, ' '))]
  for (const dia of ['2026-12-23T12:00:00-03:00', '2027-03-10T12:00:00-03:00']) {
    await noServidor(t, 'cdb', dia, link)
    // resgate, ganho e imposto: 5% de R$ 1.220,54
    assert.deepEqual(naTela(), [2027, 'R$ 11.159,51', 'R$ 1.159,51', 'R$ 61,03'])
    await noServidor(t, 'cdb', dia, linkDaTela())
    assert.deepEqual(naTela(), [2027, 'R$ 11.159,51', 'R$ 1.159,51', 'R$ 61,03'])
  }
})

test('as três telas mostram os números feitos à mão, nas duas emissões', async (t) => {
  const hoje = '2026-12-23T12:00:00-03:00'
  const reais = (v: string) => v.replace(/\s/g, ' ')
  const total = () => reais(peca('CalcNumero').valor)
  const linhas = () => (peca('CalcTableCard').rows as string[][]).map((l) => l.map(reais))

  const cdb = '/calculadora/cdb?valor=10.000&prazo=1&unidade=anos&tipo=cdi&taxa=100&cdi=14&titulo='
  const dasDuas = [
    ['CDB a 100% do CDI', 'R$ 245,00', 'R$ 11.155,00', '11,55%'],
    ['LCI ou LCA a 100% do CDI, emitida até 31/12/2026', 'Isenta', 'R$ 11.400,00', '14,00%'],
    ['LCI ou LCA a 100% do CDI, emitida a partir de 2027', 'R$ 70,00', 'R$ 11.330,00', '13,30%'],
  ]
  for (const [titulo, esperado] of [['lci&emitida=2026', 'R$ 11.400,00'], ['lci&emitida=2027', 'R$ 11.330,00'], ['cdb', 'R$ 11.155,00']] as const) {
    const html = await noServidor(t, 'cdb', hoje, cdb + titulo)
    assert.equal(total(), esperado, titulo)
    assert.deepEqual(linhas().slice(0, 3), dasDuas, titulo)
    if (titulo !== 'cdb') continue
    // no CDB não há emissão para escolher, e o empate sai para as duas
    assert.equal(emitida(), undefined)
    assert.doesNotMatch(linkDaTela(), /emitida/)
    assert.match(html, /83,42% do CDI<\/strong> emitida até 31\/12\/2026 ou de <strong>87,56% do CDI<\/strong> emitida a partir de 2027/)
  }

  const cdi = '/calculadora/cdi?valor=10.000&aporte=500&prazo=2&unidade=anos&taxa=100&cdi=14&titulo='
  for (const [titulo, esperado] of [['lci&emitida=2026', 'R$ 26.558,01'], ['lci&emitida=2027', 'R$ 26.408,21'], ['cdb', 'R$ 25.891,60']] as const) {
    const html = await noServidor(t, 'cdi', hoje, cdi + titulo)
    assert.equal(total(), esperado, titulo)
    if (titulo === 'cdb') assert.match(reais(html), /R\$ 26\.558,01<\/strong> se emitida até 31\/12\/2026 e <strong>R\$ 26\.408,21<\/strong> se emitida a partir de 2027/)
    else assert.match(html, DO_APORTE)
  }
  // sem aporte não há o que explicar, e a emitida até 31/12/2026 aparece isenta
  const parado = await noServidor(t, 'cdi', hoje, cdi.replace('aporte=500', 'aporte=0') + 'lci&emitida=2026')
  assert.doesNotMatch(parado, DO_APORTE)
  assert.deepEqual(peca('CalcNumero').comparar.at(-1), { nome: 'Imposto', valor: 'Isento' })

  const html = await noServidor(t, 'renda-fixa', hoje, '/calculadora/renda-fixa?valor=10000&aporte=500&prazo=2&cdb=100&lci=90&unidade=anos')
  assert.match(peca('CalcNumero').explica, /empata com o CDB a 100% do CDI se pagar 86,75% do CDI \(emitida até 31\/12\/2026\) ou 89,4% \(emitida a partir de 2027\)\.$/)
  assert.match(html, DO_APORTE)
  // só com aportes, as duas emissões dão a mesma taxa: a tela diz uma só
  await noServidor(t, 'renda-fixa', hoje, '/calculadora/renda-fixa?valor=0&aporte=500&prazo=5&cdb=100&lci=90&unidade=anos')
  assert.match(peca('CalcNumero').explica, /se pagar [\d,]+% do CDI\.$/)
})

test('renda fixa: cada emissão tem o próprio nome no resultado, nas barras, na tabela e na conta guardada', async (t) => {
  const link = '/calculadora/renda-fixa?valor=10000&aporte=500&prazo=2&unidade=anos&cdb=100&lci=95&emitida='
  for (const [emissao, rotulo, saldo] of [[2026, 'até 31/12/2026', 'R$ 26.304,20'], [2027, 'a partir de 2027', 'R$ 26.162,86']] as const) {
    await noServidor(t, 'renda-fixa', '2026-12-23T12:00:00-03:00', link + emissao)
    const nome = `LCI ou LCA a 95% do CDI, emitida ${rotulo}`
    const guardada = peca('CalcSimSaves', 'save')
    assert.equal(peca('CalcNumero').valor.replace(/\s/g, ' '), saldo)
    assert.deepEqual([peca('CalcNumero').selo, peca('CalcBarras').itens[0].rotulo, peca('CalcTableCard').rows[0][0], guardada.folha.selo], [nome, nome, nome, nome])
    assert.match(guardada.label, new RegExp(`por 2 anos: CDB, LCI ${rotulo}, Tesouro Selic e poupança$`))
  }
  // o maior nome que a tela aceita chega inteiro: a API guarda até 120 letras
  await noServidor(t, 'renda-fixa', '2026-12-23T12:00:00-03:00', '/calculadora/renda-fixa?valor=1000000&aporte=20000&prazo=359&unidade=meses&cdb=100&lci=95')
  const { label } = peca('CalcSimSaves', 'save')
  assert.match(label, /LCI até 31\/12\/2026, Tesouro Selic e poupança$/)
  assert.ok(label.length <= 120, `${label.length} letras`)
})

test('só com aportes não há emissão para escolher: some da frase, do link, do nome e da conta guardada', async (t) => {
  const casos = {
    cdi: ['/calculadora/cdi?valor=0&aporte=500&prazo=1&unidade=anos&taxa=100&titulo=lci&cdi=14', 'R$ 6.357,01'],
    'renda-fixa': ['/calculadora/renda-fixa?valor=0&aporte=500&prazo=1&unidade=anos&cdb=100&lci=100', 'R$ 6.357,01'],
  } as const
  for (const [conta, [link, saldo]] of Object.entries(casos) as [Conta, readonly [string, string]][]) {
    for (const emissao of EMISSOES) {
      const html = await noServidor(t, conta, '2026-12-23T12:00:00-03:00', `${link}&emitida=${emissao}`)
      const guardada = peca('CalcSimSaves', 'save')
      assert.equal(emitida(), undefined, conta)
      assert.doesNotMatch(linkDaTela(), /emitida/)
      assert.equal('emitida' in guardada.params, false)
      assert.doesNotMatch(guardada.label, /emitida|2026|2027/)
      // os aportes são os mesmos nas duas, e a tela ainda diz o imposto deles
      assert.equal(peca('CalcNumero').valor.replace(/\s/g, ' '), saldo)
      assert.ok(html.includes(AJUDA))
      assert.match(html, DO_APORTE)
    }
  }
  assert.doesNotMatch(peca('CalcNumero').selo, /emitida/)
})

/* ——— o que o site escreve ——— */

test('a ajuda do campo, a pergunta principal e o guia dizem "emitidas e pagas": reservar em dezembro e pagar em janeiro já entra nos 5%', async (t) => {
  for (const conta of Object.keys(SECOES) as Conta[]) {
    assert.ok((await noServidor(t, conta, '2026-12-23T12:00:00-03:00')).includes(AJUDA), conta)
    if (conta !== 'renda-fixa') assert.ok(!(await noServidor(t, conta, '2026-12-23T12:00:00-03:00', LINK_ANTIGO[conta].replace('titulo=lci', 'titulo=cdb'))).includes(AJUDA), `${conta} no CDB`)
  }
  const DUAS_DATAS = /emitidas e pagas até 31\/12\/2026/i
  const VIRADA = /a partir de 1º\/01\/2027[,:] (pagam )?5%/i
  const resposta = (arquivo: string, pergunta: string) => {
    const s = ler(arquivo)
    return /a: '([^']+)'/.exec(s.slice(s.indexOf(`'${pergunta}'`)))![1]!
  }
  const guia = JSON.stringify(CDB_LCI_LCA_GUIDE)
  const onde = {
    'a pergunta da calculadora de CDB': resposta('app/pages/calculadora/cdb/index.vue', 'LCI e LCA pagam imposto de renda?'),
    'a pergunta do simulador de renda fixa': resposta('app/pages/calculadora/renda-fixa/index.vue', 'Como o imposto de renda entra na conta?'),
    'o guia': guia,
    'o glossário': ler('app/content/glossario/grupo-3.ts'),
  }
  for (const [nome, texto] of Object.entries(onde)) {
    assert.match(texto, DUAS_DATAS, nome)
    assert.match(texto, VIRADA, nome)
  }
  // no guia, as três respostas que falam do imposto
  assert.equal(guia.match(new RegExp(DUAS_DATAS, 'gi'))!.length, 3)
  for (const texto of [onde['a pergunta da calculadora de CDB'], guia]) assert.match(texto, /reservado em dezembro e pago em janeiro já entra nos 5%/)
})

test('o pacote baixável diz a mesma regra, na fonte e dentro do zip', () => {
  const REGRA = /LCI e LCA emitidas e pagas até 31\/12\/2026 e debênture incentivada levam `isento: true`\. LCI e LCA de 2027 em diante pagam 5% na fonte/
  assert.match(ler('skills-pack/redentia-cenarios/SKILL.md'), REGRA)
  const zip = fileURLToPath(new URL('public/downloads/skills/redentia-cenarios.zip', raiz))
  assert.match(execFileSync('unzip', ['-p', zip, 'SKILL.md'], { encoding: 'utf8' }), REGRA)
})

test('no simulador de cenários, só a LCI e a LCA dizem até quando a isenção vale', async () => {
  const { adaptResult } = await import(urlDe('app/components/sim/simAdapter.ts'))
  const { ASSET_CATALOG } = await import(urlDe('app/components/sim/simMock.ts'))
  const linha = (ticker: string, tax: string) => ({ ticker, name: ticker, tax })
  const { result } = adaptResult({ series: {}, positions_impact: [linha('LCI92', 'isento'), linha('LCA 95% do CDI', 'isento'), linha('DEBI32', 'isento'), linha('HGLG11', 'isento'), linha('CDB105', 'ir15')] })
  assert.deepEqual(result.positions.map((p: Props) => p.taxLabel), ['isenta de IR, emitida até 2026', 'isenta de IR, emitida até 2026', 'isento de IR', 'isento de IR', 'IR 15%'])
  assert.equal(ASSET_CATALOG.find((a: Props) => a.ticker === 'LCI92').name, 'LCI emitida até 2026, 92% do CDI')
})

test('nenhum texto chama LCI, LCA, CRI, CRA ou LIG de isenta sem dizer até quando', () => {
  // falam de outra regra (a base do imposto mínimo e o dividend yield) ou não são texto de tela
  const FORA = new Set([
    'app/content/guias/imposto-sobre-dividendos.ts',
    'app/pages/calculadora/dividend-yield.vue',
    'app/utils/buscaPaginas.ts', // as palavras da busca
    'server/data/sitemap-semente.ts', // o XML guardado
  ])
  const SIGLA = /\b(LCI|LCA|CRI|CRA|LIG)s?\b/
  const ISENTA = /\bisen[tç]|\b(sem|livres? de) (IR|imposto)\b|não pagam? (IR|imposto)/i
  const soltas: string[] = []
  for (const pasta of ['app', 'server', 'skills-pack']) {
    for (const nome of readdirSync(new URL(pasta, raiz), { recursive: true }) as string[]) {
      const arquivo = `${pasta}/${nome}`
      if (!/\.(vue|ts|md)$/.test(arquivo) || FORA.has(arquivo)) continue
      ler(arquivo).split('\n').forEach((linha, i) => {
        for (const frase of linha.split(/(?<=[.;?!])\s|<\//)) {
          // a pergunta não afirma nada: quem responde é a frase seguinte
          if (SIGLA.test(frase) && ISENTA.test(frase) && !/202[67]/.test(frase) && !/\?['"]?,?$/.test(frase.trim())) soltas.push(`${arquivo}:${i + 1}: ${frase.trim().slice(0, 160)}`)
        }
      })
    }
  }
  assert.deepEqual(soltas, [])
})
