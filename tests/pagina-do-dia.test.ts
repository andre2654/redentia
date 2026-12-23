/**
 * A página do dia (/hoje): as frases e as contas, sem Nuxt.
 *
 * O que não pode acontecer: dizer "Bolsa aberta" num feriado, chamar de agora um
 * número de uma hora atrás, chamar de hoje o de ontem, dizer que ninguém paga
 * quando a lista não chegou inteira, mostrar um texto velho como se fosse o do
 * dia e servir a página de ontem depois da meia-noite.
 *
 * O calendário da B3 de 2027 entra por outro caminho (utils/pregao.ts): os casos
 * da virada do ano valem com e sem ele.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { agrupar, limparCacheAgenda, lerFontesAgenda, parseMesAgenda, pathDoMes, type FontesAgenda } from '../app/utils/agendaDividendos.ts'
import { ibovDoSnapshot, type BolsaDoDia, type SerieDaB3 } from '../app/utils/bolsaDoDia.ts'
import {
  agendaDoMes,
  amanhaNaBolsa,
  dataDaPagina,
  estadoDaBolsaHoje,
  fraseDoIbovespa,
  ibovMaisNovo,
  quandoFoiOTexto,
  quandoSaiOTexto,
  relogioDaPagina,
  type PaginaDoDia,
} from '../app/utils/paginaDoDia.ts'
import { ANOS_COM_CALENDARIO } from '../app/utils/pregao.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'
import { ibovDaB3, lerTextoDoDia, montarPaginaDoDia } from '../server/utils/pagina-do-dia.ts'

;(globalThis as Record<string, unknown>).defineEventHandler = (f: unknown) => f
const { cacheDaPaginaDoDia } = await import('../server/utils/cache-da-pagina-do-dia.ts')
const { cacheControlDaRequisicao } = await import('../server/middleware/cache-sessao.ts')

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const sp = (dia: string, hora: string) => new Date(`${dia}T${hora}:00-03:00`)
const COM_2027 = ANOS_COM_CALENDARIO.has(2027)

/* ————— a entrada de cada caso ————— */

type Ibov = NonNullable<PaginaDoDia['ibov']>
/** O número da API: `lido` é a hora em que ela leu, e ele é mais velho que essa hora. */
const daApi = (pontos: number, pct: number, data: string, lido: string): Ibov => ({ pontos, pct, data, fonte: 'api', asOf: `${lido}-03:00` })
/** Um ponto da série da B3, com o minuto dele. */
const daB3 = (pontos: number, pct: number, data: string, hora: string): Ibov => ({ pontos, pct, data, fonte: 'b3', asOf: `${data}T${hora}-03:00` })
const FECHOU_22 = daApi(165944.87, -0.86, '2026-12-22', '2026-12-23T09:24:54')
/** A resposta da B3, com os pontos [hora, valor, variação]. */
const serie = (date: string | null, pontos: [string, number | null, number | null][]): SerieDaB3 =>
  ({ TradgFlr: { date, scty: { lstQtn: pontos.map(([dtTm, closPric, prcFlcn]) => ({ dtTm, closPric, prcFlcn })) } } })
const texto22 = {
  headline: 'O juro futuro caiu e a bolsa não acompanhou. O Ibovespa perdeu 0,86%, aos 165.945 pontos.',
  date: '2026-12-22',
  sections: {
    placar: { stat: '-0,86%', title: null, blurb: 'Ibovespa a 165.945 pontos, com 64 quedas e 12 altas. Dólar a R$ 5,6534.' },
    puxou: { title: 'Petróleo e Vamos.', blurb: 'Brent subiu 3,1% e levou Prio a ganhar 1,61%.' },
    ficou: { title: 'O doméstico e a Vale.', blurb: 'Hapvida caiu 8,84% e {mark}MRV, 5,09%{/mark}.' },
    leitura: { title: 'A leitura.', blurb: 'O juro caiu por causa de nomes, e a bolsa quer ver a conta.' },
  },
}
const item = (ticker: string, dia: string, resto: Record<string, unknown> = {}) => ({
  ticker, type: 'STOCK', label: 'Dividendo', rate: '0.5', payment_date: dia, last_date_prior: '2026-12-10', name: ticker, ...resto,
})
type Item = ReturnType<typeof item>
/** O corpo dos dois feeds da agenda, na forma da API. */
function corpo(itens: Item[], extra: Record<string, unknown> = {}) {
  const dias = [...new Set(itens.map((i) => i.payment_date))].sort()
  return {
    total: itens.length,
    data: dias.map((date) => {
      const doDia = itens.filter((i) => i.payment_date === date)
      return { date, count: doDia.length, items: doDia }
    }),
    ...extra,
  }
}
/** As fontes lidas pelo mesmo caminho da agenda; `futuros: null` é o feed fora do ar. */
async function fontesDe(hoje: string, futuros: Item[] | null, mudar?: (c: ReturnType<typeof corpo>) => void): Promise<FontesAgenda> {
  limparCacheAgenda()
  return lerFontesAgenda(async (caminho) => {
    if (caminho.startsWith('/dividends/upcoming')) {
      if (!futuros) throw new Error('503')
      const c = corpo(futuros)
      mudar?.(c)
      return c
    }
    return corpo([])
  }, hoje)
}
async function pagina(hoje: string, e: { ibov?: Ibov | null; texto?: unknown; futuros?: Item[] | null } = {}): Promise<PaginaDoDia> {
  return montarPaginaDoDia({
    hoje,
    ibov: e.ibov === undefined ? FECHOU_22 : e.ibov,
    briefing: (e.texto === undefined ? texto22 : e.texto) as never,
    fontes: await fontesDe(hoje, e.futuros === undefined ? [] : e.futuros),
  })
}
const frase = (p: PaginaDoDia, agora: Date) => {
  const f = fraseDoIbovespa(p, agora)
  return f && { texto: `${f.antes}${f.variacao}${f.depois}`.replaceAll('\u00a0', ' '), nota: f.nota, sentido: f.sentido }
}

/* ————— 1. o Ibovespa, a hora do dado e o estado da bolsa ————— */

test('bolsa aberta com o ponto da B3: o verbo no presente e o minuto do próprio número, sem falar em atraso', async () => {
  const agora = sp('2026-12-23', '13:10')
  assert.equal(estadoDaBolsaHoje(agora)?.texto, 'Bolsa aberta, fecha às 18h')
  const de = async (pct: number, hora = '13:09:01') => frase(await pagina('2026-12-23', { ibov: daB3(166614.41, pct, '2026-12-23', hora) }), agora)
  assert.deepEqual(await de(0.4035), { texto: 'O Ibovespa sobe 0,40% às 13h09, aos 166.614 pontos.', nota: null, sentido: 'alta' })
  assert.equal((await de(-0.42))?.texto, 'O Ibovespa cai 0,42% às 13h09, aos 166.614 pontos.')
  assert.equal((await de(0.0009))?.texto, 'O Ibovespa está estável às 13h09, aos 166.614 pontos.')
  // 20 minutos sem ponto novo e o número deixa de ser "agora"
  assert.equal((await de(0.4035, '12:50:00'))?.texto, 'O Ibovespa sobe 0,40% às 12h50, aos 166.614 pontos.')
  assert.deepEqual(await de(0.4035, '12:49:59'), { texto: 'O Ibovespa subia 0,40% às 12h49, aos 166.614 pontos.', nota: null, sentido: 'alta' })
  assert.equal((await de(0, '11:00:01'))?.texto, 'O Ibovespa estava estável às 11h, aos 166.614 pontos.')
})

test('sem a B3, o número da API é uma leitura: no presente com o aviso do atraso por 20 minutos, depois no passado e sem ele', async () => {
  const p = await pagina('2026-12-23', { ibov: daApi(165247.31, -0.42, '2026-12-23', '2026-12-23T14:32:10') })
  assert.deepEqual(frase(p, sp('2026-12-23', '14:52')), {
    texto: 'O Ibovespa cai 0,42% na leitura das 14h32, aos 165.247 pontos.',
    nota: 'Cotações da B3 com 15 min de atraso.',
    sentido: 'queda',
  })
  assert.deepEqual(frase(p, sp('2026-12-23', '14:53')), {
    texto: 'O Ibovespa caía 0,42% na leitura das 14h32, aos 165.247 pontos.', nota: null, sentido: 'queda',
  })
  // sem a hora da leitura não há como dizer que é de agora
  const semHora = await pagina('2026-12-23', { ibov: { ...p.ibov!, asOf: null } })
  assert.deepEqual(frase(semHora, sp('2026-12-23', '14:53')), { texto: 'O Ibovespa caía 0,42% hoje, aos 165.247 pontos.', nota: null, sentido: 'queda' })
})

// O que a API e a série da B3 responderam no mesmo instante, com a bolsa aberta. A API ainda entregava a leitura
// de antes, com o número de 17 minutos antes dela: a B3 já tinha virado de queda para alta.
const MEDIDO_EM_23_12 = [
  {
    visto: '11:51:40', api: { value: 165824.92, change_pct: -0.07, as_of: '11:26:13' },
    b3: [['11:51:01', 165965.11, 0.0122], ['11:51:31', 165962.83, 0.0108]],
    tela: 'O Ibovespa sobe 0,01% às 11h51, aos 165.962 pontos.', semB3: 'O Ibovespa caía 0,07% na leitura das 11h26, aos 165.824 pontos.',
  },
  {
    visto: '13:09:22', api: { value: 165923.53, change_pct: -0.01, as_of: '12:26:30' },
    b3: [['13:08:31', 166610.65, 0.4012], ['13:09:01', 166614.41, 0.4035]],
    tela: 'O Ibovespa sobe 0,40% às 13h09, aos 166.614 pontos.', semB3: 'O Ibovespa caía 0,01% na leitura das 12h26, aos 165.923 pontos.',
  },
] satisfies { visto: string; api: object; b3: [string, number, number][]; tela: string; semB3: string }[]

test('as duas medições de 23/12/2026: a tela mostra o número da B3 e, sem ela, não chama de agora o da API', () => {
  for (const m of MEDIDO_EM_23_12) {
    const agora = new Date(`2026-12-23T${m.visto}-03:00`)
    const naB3 = ibovDaB3(serie('2026-12-23', m.b3), agora)
    const { as_of, ...IBOV } = m.api
    const naApi: Ibov = { ...ibovDoSnapshot({ as_of: `2026-12-23T${as_of}-03:00`, indices_br: { IBOV: { ...IBOV, as_of_date: '2026-12-23' } } })!, fonte: 'api' }
    const tela = (ibov: Ibov | null) => frase({ hoje: '2026-12-23', ibov, texto: null } as never, agora)
    assert.deepEqual(tela(ibovMaisNovo(naB3, naApi, agora)), { texto: m.tela, nota: null, sentido: 'alta' }, m.visto)
    assert.deepEqual(tela(ibovMaisNovo(null, naApi, agora)), { texto: m.semB3, nota: null, sentido: 'queda' }, m.visto)
  }
})

test('a série da B3: vale o último ponto que se lê, com o minuto dele; ponto que ainda não aconteceu não vale', () => {
  const agora = sp('2026-12-23', '13:10')
  assert.deepEqual(ibovDaB3(serie('2026-12-23', [['13:08:31', 166610.65, 0.4012], ['13:09:01', 166614.41, 0.4035], ['13:09:31', null, null]]), agora), {
    pontos: 166614.41, pct: 0.4035, data: '2026-12-23', fonte: 'b3', asOf: '2026-12-23T13:09:01-03:00',
  })
  assert.equal(ibovDaB3(serie('2026-12-22', [['18:19:01', 165944.87, -0.86]]), agora)?.data, '2026-12-22', 'antes de abrir, a de ontem com a data de ontem')
  for (const [porque, s] of [
    ['a de ontem com a data de hoje', serie('2026-12-23', [['18:19:01', 165944.87, -0.86]])],
    ['sem ponto', serie('2026-12-23', [])],
    ['sem dia', serie(null, [['13:09:01', 166614.41, 0.4]])],
    ['hora que não se lê', serie('2026-12-23', [['agora', 166614.41, 0.4]])],
    ['zero', serie('2026-12-23', [['13:09:01', 0, 0]])],
    ['número em texto', serie('2026-12-23', [['13:09:01', '166614' as never, 0.4]])],
    ['vazia', {}], ['nenhuma', null],
  ] as [string, SerieDaB3 | null][]) assert.equal(ibovDaB3(s, agora), null, porque)
})

test('de dois números, vale o mais novo: o da B3 na frente, o da API quando a série ficou para trás', () => {
  const agora = sp('2026-12-23', '19:50')
  const api = (lido: string, data = '2026-12-23') => daApi(1, 0.1, data, lido.includes('T') ? lido : `2026-12-23T${lido}`)
  const b3 = (hora: string, data = '2026-12-23') => daB3(2, 0.2, data, hora)
  for (const [porque, x, y, fonte] of [
    ['a leitura é depois do ponto, mas o número dela é de antes', b3('13:09:01'), api('13:20:00'), 'b3'],
    ['a série parou de manhã', b3('11:00:01'), api('13:20:00'), 'api'],
    ['a série ainda é a de ontem, e a bolsa já abriu', b3('18:19:01', '2026-12-22'), api('11:26:13'), 'api'],
    ['de manhã, a API carimba hoje no número de ontem', b3('18:19:01', '2026-12-22'), api('08:10:00'), 'b3'],
    ['os dois são o fechamento', b3('18:19:01'), api('19:39:00'), 'b3'],
    ['o ponto de depois do leilão já é o fechamento; a leitura das 18h39 não prova que é', b3('18:19:01'), api('18:39:50'), 'b3'],
    ['a série parou no leilão, e a API já tem o fechamento', b3('18:04:01'), api('18:41:00'), 'api'],
    ['a API sem a hora da leitura', b3('10:05:01'), { ...api('13:20:00'), asOf: null }, 'b3'],
  ] as [string, Ibov, Ibov, string][]) assert.equal(ibovMaisNovo(x, y, agora)?.fonte, fonte, porque)
  // no feriado, um ponto carimbado no dia sem pregão perde para o último fechamento
  const noFeriado = ibovMaisNovo(b3('10:05:01', '2026-12-24'), api('2026-12-24T09:20:00'), sp('2026-12-24', '11:00'))
  assert.equal(noFeriado?.data, '2026-12-23')
  assert.equal(ibovMaisNovo(null, api('13:20:00'), agora)?.fonte, 'api')
  assert.equal(ibovMaisNovo(b3('13:09:01'), null, agora)?.fonte, 'b3')
  assert.equal(ibovMaisNovo(null, null, agora), null)
})

test('bolsa aberta e o número ainda é o da véspera: diz o dia dele e que o de hoje não chegou', async () => {
  const p = await pagina('2026-12-23')
  const agora = sp('2026-12-23', '10:31')
  assert.equal(estadoDaBolsaHoje(agora)?.texto, 'Bolsa aberta, fecha às 18h')
  assert.deepEqual(frase(p, agora), {
    texto: 'O Ibovespa fechou em queda de 0,86% na terça, 22/12, aos 165.945 pontos.',
    nota: 'O número de hoje ainda não chegou.',
    sentido: 'queda',
  })
})

test('de manhã, antes de abrir: a bolsa abre às 10h e o número é o do último fechamento', async () => {
  const p = await pagina('2026-12-23')
  const agora = sp('2026-12-23', '07:30')
  assert.equal(estadoDaBolsaHoje(agora)?.texto, 'A bolsa abre hoje às 10h')
  assert.deepEqual(frase(p, agora), {
    texto: 'O Ibovespa fechou em queda de 0,86% na terça, 22/12, aos 165.945 pontos.',
    nota: null,
    sentido: 'queda',
  })
})

test('antes das 10h com a data de hoje no número: ainda não houve pregão, a variação não aparece', async () => {
  const p = await pagina('2026-12-23', { ibov: daApi(165944.87, 0, '2026-12-23', '2026-12-23T08:10:00') })
  const f = frase(p, sp('2026-12-23', '08:20'))
  assert.equal(f?.texto, 'O último número do Ibovespa é de 165.944 pontos.')
  assert.equal(f?.sentido, null)
})

test('bolsa fechada: "fechou" só com o número de depois do leilão; antes dele, a hora do ponto e que falta o fechamento', async () => {
  const agora = sp('2026-12-23', '18:50')
  assert.equal(estadoDaBolsaHoje(agora)?.texto, 'A bolsa fechou às 18h')
  const de = async (ibov: Ibov) => frase(await pagina('2026-12-23', { ibov }), agora)
  assert.deepEqual(await de(daB3(165247.31, 0.42, '2026-12-23', '18:19:01')), {
    texto: 'O Ibovespa fechou em alta de 0,42% hoje, aos 165.247 pontos.', nota: 'Dado das 18h19.', sentido: 'alta',
  })
  assert.equal((await de(daB3(165247.31, 0, '2026-12-23', '18:19:01')))?.texto, 'O Ibovespa fechou estável hoje, aos 165.247 pontos.')
  for (const [hora, escrita] of [['17:59:31', '17h59'], ['18:04:01', '18h04'], ['18:14:31', '18h14']] as const) {
    assert.deepEqual(await de(daB3(165247.31, -0.42, '2026-12-23', hora)), {
      texto: `O Ibovespa caía 0,42% às ${escrita}, aos 165.247 pontos.`, nota: 'O número do fechamento ainda não chegou.', sentido: 'queda',
    }, hora)
  }
  // sem a B3: a leitura da API só prova o fechamento 40 minutos depois dele
  assert.deepEqual(await de(daApi(165247.31, 0.42, '2026-12-23', '2026-12-23T18:41:00')), {
    texto: 'O Ibovespa fechou em alta de 0,42% hoje, aos 165.247 pontos.', nota: 'Dado das 18h41.', sentido: 'alta',
  })
  for (const lido of ['17:32', '18:20', '18:39']) {
    assert.deepEqual(await de(daApi(165247.31, -0.42, '2026-12-23', `2026-12-23T${lido}:00`)), {
      texto: `O Ibovespa caía 0,42% na leitura das ${lido.replace(':', 'h')}, aos 165.247 pontos.`, nota: 'O número do fechamento ainda não chegou.', sentido: 'queda',
    }, lido)
  }
  assert.equal((await de(FECHOU_22))?.nota, 'O número de hoje ainda não chegou.')
})

test('o pregão real de 12/11/2026: nenhum ponto da série vira "fechou" antes de ser o número oficial', () => {
  const dia = JSON.parse(ler('tests/fixtures/bolsa-do-dia-2026-11-12.json')) as BolsaDoDia
  const { pontos, anterior } = dia.intradia!
  const depoisDas18 = pontos.filter(([minuto]) => minuto >= 480)
  assert.ok(depoisDas18.some(([, valor]) => valor !== dia.ibov!.pontos), 'com o leilão o número ainda mudou')
  let ultima = ''
  for (const [minuto, valor] of depoisDas18) {
    const hora = `18:${String(minuto - 480).padStart(2, '0')}`
    ultima = frase({ ibov: daB3(valor, (valor / anterior - 1) * 100, dia.ibov!.data, `${hora}:01`), texto: null } as never, sp(dia.ibov!.data, hora))!.texto
    if (ultima.includes('fechou')) assert.equal(valor, dia.ibov!.pontos, hora)
  }
  assert.equal(ultima, 'O Ibovespa fechou em queda de 0,43% hoje, aos 171.324 pontos.')
})

test('o fechamento acompanha o horário da B3: 17h enquanto os Estados Unidos estão no horário de verão', async () => {
  assert.equal(estadoDaBolsaHoje(sp('2026-10-15', '16:30'))?.texto, 'Bolsa aberta, fecha às 17h')
  assert.equal(estadoDaBolsaHoje(sp('2026-10-15', '17:45'))?.texto, 'A bolsa fechou às 17h')
  for (const ibov of [daB3(200000, 1, '2026-10-15', '17:19:01'), daApi(200000, 1, '2026-10-15', '2026-10-15T17:40:00')]) {
    const p = await pagina('2026-10-15', { ibov, texto: null })
    assert.equal(frase(p, sp('2026-10-15', '17:45'))?.texto, 'O Ibovespa fechou em alta de 1,00% hoje, aos 200.000 pontos.', ibov.fonte)
  }
})

test('24 e 25 de dezembro: diz o feriado e mostra o último fechamento com a data', async () => {
  const daVespera = [daB3(166100.2, 0.0936, '2026-12-23', '18:19:01'), daApi(166100.2, 0.09, '2026-12-23', '2026-12-24T09:20:00')]
  for (const [dia, nome] of [['2026-12-24', 'véspera de Natal'], ['2026-12-25', 'Natal']] as const) {
    for (const [hora, ibov] of ['07:30', '11:00', '19:00'].flatMap((h) => daVespera.map((x) => [h, x] as const))) {
      const p = await pagina(dia, { ibov })
      const agora = sp(dia, hora)
      assert.equal(estadoDaBolsaHoje(agora)?.texto, `Hoje não tem pregão: ${nome}`, `${dia} ${hora}`)
      assert.deepEqual(frase(p, agora), {
        texto: 'O Ibovespa fechou em alta de 0,09% na quarta, 23/12, aos 166.100 pontos.', nota: null, sentido: 'alta',
      }, `${dia} ${hora}`)
    }
  }
})

test('número carimbado num dia sem pregão ou no futuro: só o nível, sem variação nem data', async () => {
  for (const data of ['2026-12-24', '2026-12-28']) {
    const p = await pagina('2026-12-24', { ibov: daApi(166100.2, 0, data, '2026-12-24T11:00:00') })
    assert.equal(frase(p, sp('2026-12-24', '11:30'))?.texto, 'O último número do Ibovespa é de 166.100 pontos.', data)
  }
})

test('fim de semana: diz o dia, com o fechamento do último pregão', async () => {
  const p = await pagina('2026-12-26', { ibov: daB3(166100.2, 0.09, '2026-12-23', '18:19:01') })
  assert.equal(estadoDaBolsaHoje(sp('2026-12-26', '12:00'))?.texto, 'Hoje é sábado e não tem pregão')
  assert.equal(estadoDaBolsaHoje(sp('2026-12-27', '12:00'))?.texto, 'Hoje é domingo e não tem pregão')
  assert.match(frase(p, sp('2026-12-26', '12:00'))!.texto, /na quarta, 23\/12/)
})

test('1º de janeiro: nunca diz que a bolsa abriu, com ou sem o calendário do ano novo', async () => {
  const ibov = daApi(167000, 0.3, '2026-12-30', '2026-12-30T18:45:00')
  const p = await pagina('2027-01-01', { ibov, texto: null })
  for (const hora of ['08:00', '11:00', '19:00']) {
    const estado = estadoDaBolsaHoje(sp('2027-01-01', hora))
    if (COM_2027) assert.match(estado!.texto, /^Hoje não tem pregão: /, hora)
    else assert.equal(estado, null, hora)
    const f = frase(p, sp('2027-01-01', hora))
    assert.equal(f?.texto, 'O Ibovespa fechou em alta de 0,30% na quarta, 30/12, aos 167.000 pontos.', hora)
    assert.equal(f?.nota, null, hora)
  }
})

test('sem o Ibovespa: a frase some, o estado da bolsa fica', async () => {
  const p = await pagina('2026-12-23', { ibov: null })
  assert.equal(fraseDoIbovespa(p, sp('2026-12-23', '11:00')), null)
  assert.equal(estadoDaBolsaHoje(sp('2026-12-23', '11:00'))?.texto, 'Bolsa aberta, fecha às 18h')
  assert.equal(p.parcial, true)
})

test('o mesmo fechamento não aparece com dois números: vale o que o texto do dia escreveu', async () => {
  const p = await pagina('2026-12-23')
  assert.match(frase(p, sp('2026-12-23', '07:30'))!.texto, /aos 165\.945 pontos/)
  const semTexto = await pagina('2026-12-23', { texto: null })
  assert.match(frase(semTexto, sp('2026-12-23', '07:30'))!.texto, /aos 165\.944 pontos/)
  const deOutroDia = await pagina('2026-12-23', { ibov: { ...FECHOU_22, data: '2026-12-21' } })
  assert.match(frase(deOutroDia, sp('2026-12-23', '07:30'))!.texto, /aos 165\.944 pontos/)
})

test('a aba aberta na virada do dia fala do dia que leu até a leitura nova chegar', async () => {
  const p = await pagina('2026-12-23')
  const depois = relogioDaPagina(p.hoje, sp('2026-12-24', '08:00').getTime())
  assert.equal(estadoDaBolsaHoje(depois)?.texto, 'A bolsa fechou às 18h')
  const mesmoDia = sp('2026-12-23', '15:00')
  assert.equal(relogioDaPagina(p.hoje, mesmoDia.getTime()).getTime(), mesmoDia.getTime())
  assert.equal(estadoDaBolsaHoje(relogioDaPagina(p.hoje, sp('2026-12-21', '15:00').getTime()))?.texto, 'A bolsa abre hoje às 10h')
})

/* ————— 2. "O que mexeu" ————— */

test('o texto do dia: a manchete e as quatro partes, com a data à vista e sem marcação', async () => {
  const t = lerTextoDoDia(texto22 as never, '2026-12-23')!
  assert.equal(t.data, '2026-12-22')
  assert.match(t.manchete, /^O juro futuro caiu/)
  assert.deepEqual(t.partes.map((x) => x.rotulo), ['O placar', 'Petróleo e Vamos', 'O doméstico e a Vale', 'A leitura'])
  assert.equal(t.partes[2]!.texto, 'Hapvida caiu 8,84% e MRV, 5,09%.')
  assert.match(t.partes[0]!.texto, /R\$\u00a05,6534/, 'o cifrão não se separa do número')
  assert.equal(quandoFoiOTexto(t.data, '2026-12-23'), 'Pregão de terça, 22/12')
  assert.equal(quandoFoiOTexto(t.data, '2026-12-22'), 'Pregão de hoje, 22/12')
})

test('o texto some com mais de 5 dias, com data de amanhã, sem data ou sem manchete', () => {
  assert.ok(lerTextoDoDia(texto22 as never, '2026-12-27'), '5 dias ainda vale')
  assert.equal(lerTextoDoDia(texto22 as never, '2026-12-28'), null)
  assert.equal(lerTextoDoDia(texto22 as never, '2026-12-21'), null)
  assert.equal(lerTextoDoDia({ ...texto22, date: null } as never, '2026-12-23'), null)
  assert.equal(lerTextoDoDia({ ...texto22, date: 'ontem' } as never, '2026-12-23'), null)
  assert.equal(lerTextoDoDia({ ...texto22, headline: ' ' } as never, '2026-12-23'), null)
  assert.equal(lerTextoDoDia(null, '2026-12-23'), null)
})

test('parte sem frase some; título que não veio ganha o rótulo da casa', () => {
  const t = lerTextoDoDia({
    headline: 'A bolsa subiu.', date: '2026-12-22',
    sections: { placar: { blurb: '' }, puxou: { blurb: 'Itaú subiu 2,03%.' }, ficou: { title: '', blurb: 'Natura caiu 2,36%.' }, leitura: null },
  } as never, '2026-12-23')!
  assert.deepEqual(t.partes, [
    { rotulo: 'O que puxou', texto: 'Itaú subiu 2,03%.' },
    { rotulo: 'Na outra ponta', texto: 'Natura caiu 2,36%.' },
  ])
  assert.deepEqual(lerTextoDoDia({ headline: 'A bolsa subiu.', date: '2026-12-22' } as never, '2026-12-23')!.partes, [])
})

test('parte que chega sem ser texto some sozinha: o resto do texto, o índice e os pagamentos ficam', async () => {
  const torto = {
    ...texto22,
    sections: { ...texto22.sections, placar: { blurb: 165945 }, puxou: { title: ['Petróleo'], blurb: 'Brent subiu 3,1%.' }, ficou: { title: 'A Vale.', blurb: { texto: 'caiu' } } },
  }
  const p = await pagina('2026-12-23', { texto: torto, futuros: [item('PETR4', '2026-12-23')] })
  assert.deepEqual(p.texto?.partes, [
    { rotulo: 'O que puxou', texto: 'Brent subiu 3,1%.' },
    { rotulo: 'A leitura', texto: 'O juro caiu por causa de nomes, e a bolsa quer ver a conta.' },
  ])
  assert.equal(p.ibov?.pontos, FECHOU_22.pontos)
  assert.deepEqual(p.pagamentos.hoje.map((x) => x.ticker), ['PETR4'])
  // sem manchete que se leia não há texto, e a página continua
  for (const headline of [5, ['a'], {}, true]) assert.equal(lerTextoDoDia({ ...texto22, headline } as never, '2026-12-23'), null)
})

/* ————— 3. "Quem paga hoje" ————— */

test('quem paga hoje: até cinco nomes, com o valor e o tipo, sem as datas dos outros dias', async () => {
  const futuros = [
    item('BBAS3', '2026-12-23', { label: 'JCP', rate: '0.0977', name: 'BRASIL ON NM' }),
    item('MXRF11', '2026-12-23', { type: 'REIT', label: 'Rendimento', rate: '0.1' }),
    item('AAPL34', '2026-12-23', { type: 'BDR', rate: '0.05' }),
    ...['ITUB4', 'VALE3', 'WEGE3', 'EGIE3'].map((t) => item(t, '2026-12-23')),
    item('PETR4', '2026-12-28'),
  ]
  const { hoje } = (await pagina('2026-12-23', { futuros })).pagamentos
  assert.equal(hoje.length, 5)
  assert.ok(!hoje.some((x) => x.ticker === 'PETR4'))
  const bb = hoje.find((x) => x.ticker === 'BBAS3')!
  assert.equal(bb.valor.replace(/ /g, ' '), 'R$ 0,0977')
  assert.equal(bb.detalhe, 'JCP por ação')
  assert.equal(bb.antesDoImposto, true)
  assert.equal(bb.href, '/dividendos/BBAS3')
  const fii = hoje.find((x) => x.ticker === 'MXRF11')!
  assert.equal(fii.detalhe, 'rendimento por cota')
  assert.equal(fii.antesDoImposto, false)
})

test('o nome é o que a agenda escreve, sem outra versão aqui; o tipo composto sai em minúsculas', async () => {
  const avisos = [
    item('XPML11', '2026-12-23', { type: 'REIT', label: 'Rendimento', name: 'FII XP MALLSCI  ES' }),
    item('PETR4', '2026-12-23', { name: 'PETROBRAS   PN      N2' }),
    item('AAPL34', '2026-12-23', { type: 'BDR', name: 'APPLE       DRN' }),
  ]
  const { hoje } = (await pagina('2026-12-23', { futuros: avisos })).pagamentos
  const naAgenda = agrupar((await fontesDe('2026-12-23', avisos)).futuros.itens).flatMap((d) => d.eventos)
  assert.equal(hoje.length, 3)
  for (const x of hoje) assert.equal(x.nome, naAgenda.find((e) => e.ticker === x.ticker)!.nome, x.ticker)
  const composto = (await pagina('2026-12-23', { futuros: [item('ABEV3', '2026-12-23', { label: 'JCP + Dividendo' })] })).pagamentos.hoje[0]!
  assert.equal(composto.detalhe, 'JCP + dividendo por ação')
})

test('dia só de BDR e dia só de papel sem página: os nomes aparecem, nunca "ninguém paga"', async () => {
  const bdr = (await pagina('2026-12-23', { futuros: [item('AAPL34', '2026-12-23', { type: 'BDR' })] })).pagamentos
  assert.deepEqual(bdr.hoje.map((x) => [x.ticker, x.detalhe]), [['AAPL34', 'dividendo por BDR']])
  const outro = (await pagina('2026-12-23', { futuros: [item('XPTO', '2026-12-23', { type: 'ETF' })] })).pagamentos
  assert.deepEqual(outro.hoje.map((x) => [x.ticker, x.href]), [['XPTO', null]])
})

test('sem pagamento hoje: lista vazia, inteira, e a próxima data', async () => {
  const p = (await pagina('2026-12-24', { futuros: [item('PETR4', '2026-12-28'), item('VALE3', '2026-12-30')] })).pagamentos
  assert.deepEqual([p.hoje, p.inteira, p.proximaData], [[], true, '2026-12-28'])
  const nenhum = (await pagina('2026-12-24', { futuros: [] })).pagamentos
  assert.deepEqual(nenhum, { hoje: [], inteira: true, proximaData: null, depois: null })
})

test('31 de dezembro é o carimbo da B3 para "data a confirmar": ninguém paga nesse dia, e ele não é a próxima data', async () => {
  const aConfirmar = [item('ABEV3', '2026-12-31'), item('PETR4', '2026-12-31', { label: 'JCP' })]
  const de = async (hoje: string, outros: Item[]) => (await pagina(hoje, { futuros: [...outros, ...aConfirmar] })).pagamentos
  const dia23 = await de('2026-12-23', [])
  assert.deepEqual(dia23, { hoje: [], inteira: true, proximaData: null, depois: null }, 'não promete pagamento no dia 31')
  const dia30 = await de('2026-12-30', [item('VALE3', '2026-12-30'), item('ITUB4', '2027-01-04')])
  assert.deepEqual([dia30.hoje.map((x) => x.ticker), dia30.proximaData, dia30.depois?.data], [['VALE3'], '2027-01-04', '2027-01-04'])
  const dia31 = await de('2026-12-31', [item('ITUB4', '2027-01-04')])
  assert.deepEqual([dia31.hoje, dia31.inteira, dia31.proximaData], [[], true, '2027-01-04'])
})

test('lista que não chegou, com buraco ou cortada antes do fim do dia: nunca passa por inteira', async () => {
  const SEM_LISTA = { hoje: [], inteira: false, proximaData: null, depois: null }
  const com = (hoje: string, fontes: FontesAgenda | null) => montarPaginaDoDia({ hoje, ibov: FECHOU_22, briefing: texto22 as never, fontes })
  const fora = await pagina('2026-12-24', { futuros: null })
  assert.deepEqual(fora.pagamentos, SEM_LISTA)
  assert.equal(fora.parcial, true)
  const semFontes = com('2026-12-24', null)
  assert.deepEqual(semFontes.pagamentos, SEM_LISTA)
  assert.equal(semFontes.parcial, true)

  // um dia que diz ter três pagamentos e trouxe um: falta gente na lista
  const buraco = (c: ReturnType<typeof corpo>) => { c.data[0]!.count = 3 }
  assert.deepEqual(com('2026-12-24', await fontesDe('2026-12-24', [item('PETR4', '2026-12-28')], buraco)).pagamentos, SEM_LISTA)
  const comNome = com('2026-12-23', await fontesDe('2026-12-23', [item('PETR4', '2026-12-23'), item('VALE3', '2026-12-28')], buraco)).pagamentos
  assert.deepEqual([comNome.hoje.map((x) => x.ticker), comNome.inteira, comNome.proximaData, comNome.depois], [['PETR4'], false, null, null])

  // o servidor cortou a lista dentro do próprio dia: o que vale vai até a véspera, e não sobra ninguém de hoje
  const inteira = await fontesDe('2026-12-28', [])
  const cortada = com('2026-12-28', { ...inteira, futuros: { ...inteira.futuros, ate: '2026-12-27' } })
  assert.deepEqual(cortada.pagamentos, SEM_LISTA)
  // cortada depois de hoje: hoje vale, e o que passa do corte não se promete
  const ateHoje = await fontesDe('2026-12-28', [item('PETR4', '2026-12-28'), item('VALE3', '2026-12-29')])
  const parte = com('2026-12-28', { ...ateHoje, futuros: { ...ateHoje.futuros, ate: '2026-12-28' } }).pagamentos
  assert.deepEqual([parte.hoje.map((x) => x.ticker), parte.inteira, parte.proximaData, parte.depois], [['PETR4'], true, null, null])
})

test('a agenda do mês, para onde a página manda quando a lista não veio, existe nos doze meses', () => {
  assert.deepEqual(agendaDoMes('2026-12-23'), { to: '/dividendos/agenda/dezembro-2026', rotulo: 'Ver a agenda de dezembro' })
  assert.deepEqual(agendaDoMes('2027-03-01'), { to: '/dividendos/agenda/marco-2027', rotulo: 'Ver a agenda de março' })
  for (let mes = 1; mes <= 12; mes++) {
    const { to } = agendaDoMes(`2027-${String(mes).padStart(2, '0')}-15`)
    const alvo = parseMesAgenda(to.split('/').at(-1)!)
    assert.deepEqual([alvo?.mes, alvo?.ano, alvo && pathDoMes(alvo.slug)], [mes, 2027, to])
  }
})

/* ————— 4. "Amanhã" ————— */

test('amanhã: abre, não abre no feriado e no fim de semana, e quando volta', () => {
  assert.equal(amanhaNaBolsa('2026-12-28'), 'A bolsa abre na terça, 29 de dezembro, às 10h.')
  assert.equal(amanhaNaBolsa('2026-12-23'), 'Não tem pregão: véspera de Natal. A bolsa volta na segunda, 28 de dezembro, às 10h.')
  assert.equal(amanhaNaBolsa('2026-12-24'), 'Não tem pregão: Natal. A bolsa volta na segunda, 28 de dezembro, às 10h.')
  assert.equal(amanhaNaBolsa('2026-12-25'), 'É sábado e não tem pregão. A bolsa volta na segunda, 28 de dezembro, às 10h.')
  assert.equal(amanhaNaBolsa('2026-12-27'), 'A bolsa abre na segunda, 28 de dezembro, às 10h.')
})

test('amanhã na virada do ano: só promete a volta com o calendário da B3 na mão', () => {
  const volta = COM_2027 ? ' A bolsa volta na segunda, 4 de janeiro, às 10h.' : ''
  assert.equal(amanhaNaBolsa('2026-12-30'), `Não tem pregão: último dia do ano.${volta}`)
  const dia31 = amanhaNaBolsa('2026-12-31')
  if (COM_2027) assert.match(dia31!, /^Não tem pregão: .+\. A bolsa volta na segunda, 4 de janeiro, às 10h\.$/)
  else assert.equal(dia31, null)
})

test('o texto seguinte: hoje à noite em dia de pregão; no feriado, no fim de semana e com o de hoje já na tela, na noite do próximo pregão', () => {
  const lido = (data: string) => lerTextoDoDia({ ...texto22, date: data } as never, data)
  assert.equal(quandoSaiOTexto('2026-12-23', lerTextoDoDia(texto22 as never, '2026-12-23')), 'O texto novo sai à noite, depois do fechamento.')
  assert.equal(quandoSaiOTexto('2026-12-23', null), 'O texto novo sai à noite, depois do fechamento.')
  assert.equal(quandoSaiOTexto('2026-12-23', lido('2026-12-23')), 'O texto novo sai na segunda à noite, depois do fechamento.')
  for (const dia of ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']) {
    assert.equal(quandoSaiOTexto(dia, null), 'O texto novo sai na segunda à noite, depois do fechamento.', dia)
  }
})

test('o texto seguinte na virada do ano: sem o calendário da B3 não há frase, porque hoje não sai texto', () => {
  const lido = (data: string) => lerTextoDoDia({ ...texto22, date: data } as never, data)
  assert.equal(quandoSaiOTexto('2026-12-30', null), 'O texto novo sai à noite, depois do fechamento.')
  const segunda = COM_2027 ? 'O texto novo sai na segunda à noite, depois do fechamento.' : null
  assert.equal(quandoSaiOTexto('2026-12-30', lido('2026-12-30')), segunda, 'o de hoje já está na tela')
  for (const dia of ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']) assert.equal(quandoSaiOTexto(dia, null), segunda, dia)
  assert.equal(quandoSaiOTexto('2027-01-04', null), COM_2027 ? 'O texto novo sai à noite, depois do fechamento.' : null)
})

test('quem paga depois: no próximo pregão; sem o calendário, no próximo dia com pagamento', async () => {
  const futuros = [item('BBAS3', '2026-12-23'), item('PETR4', '2026-12-28'), item('VALE3', '2026-12-30'), item('ITUB4', '2027-01-04')]
  const de = async (hoje: string) => (await pagina(hoje, { futuros: futuros.filter((i) => i.payment_date >= hoje) })).pagamentos.depois
  assert.deepEqual((await de('2026-12-23'))?.pagadores.map((x) => x.ticker), ['PETR4'])
  assert.equal((await de('2026-12-23'))?.data, '2026-12-28')
  assert.equal((await de('2026-12-30'))?.data, '2027-01-04')
  // 29/12 é o próximo pregão e ninguém paga nele: não vira o dia 30
  assert.equal(await de('2026-12-28'), null)
})

/* ————— o que falhou não vai para a borda; o que está inteiro vai ————— */

test('parcial só quando uma leitura falhou: página sem texto do dia está inteira', async () => {
  assert.equal((await pagina('2026-12-23')).parcial, undefined)
  assert.equal((await pagina('2026-12-23', { texto: null })).parcial, undefined, 'sem texto do dia não é falha')
  const semBriefing = montarPaginaDoDia({ hoje: '2026-12-23', ibov: FECHOU_22, briefing: undefined, fontes: await fontesDe('2026-12-23', []) })
  assert.equal(semBriefing.texto, null)
  assert.equal(semBriefing.parcial, true, 'a leitura do texto falhou')
})

test('cache público de até 5 minutos que nunca atravessa a meia-noite de São Paulo', () => {
  assert.equal(cacheDaPaginaDoDia(sp('2026-12-23', '14:00')), 'public, max-age=0, s-maxage=120, stale-while-revalidate=180')
  for (let s = 0; s < 600; s += 7) {
    const agora = new Date(sp('2026-12-24', '00:00').getTime() - s * 1000)
    const valor = cacheDaPaginaDoDia(agora)
    if (valor === 'private, no-store') { assert.ok(s <= 20, `${s} s antes da meia-noite`); continue }
    const [, borda, reserva] = valor.match(/^public, max-age=0, s-maxage=(\d+), stale-while-revalidate=(\d+)$/)!
    assert.ok(Number(borda) + Number(reserva) <= 300)
    if (s > 0) assert.ok(Number(borda) + Number(reserva) < s, `${s} s antes: ${valor}`)
  }
  assert.equal(cacheDaPaginaDoDia(sp('2026-12-24', '00:00')), 'public, max-age=0, s-maxage=120, stale-while-revalidate=180')
})

test('a rota sai com esse cache para o visitante e private, no-store para quem tem sessão', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: sp('2026-12-23', '14:00').getTime() })
  for (const caminho of ['/hoje', '/hoje?utm_source=x']) {
    assert.equal(cacheControlDaRequisicao(caminho, {}), 'public, max-age=0, s-maxage=120, stale-while-revalidate=180', caminho)
  }
  assert.equal(cacheControlDaRequisicao('/hoje', { 'nu:token': 'x' }), 'private, no-store')
  assert.equal(cacheControlDaRequisicao('/hoje', { 'nu:name': 'x' }), 'private, no-store')
})

/* ————— onde a página entra ————— */

test('sitemap, busca, llms.txt e rodapé levam à página; o menu do topo não muda', async () => {
  assert.match(ler('server/utils/site-pages.ts'), /\{ path: '\/hoje', title: '/)
  assert.match(ler('server/utils/site-pages.ts'), /'\/hoje': marketDate/)
  assert.match(ler('server/routes/llms.txt.ts'), /\$\{o\}\/hoje\)/)
  assert.match(ler('app/components/nu/NuFooter.vue'), /to: '\/hoje'/)
  const { indiceDePaginas, paginasQueCasam } = await import('../app/utils/buscaPaginas.ts')
  const indice = indiceDePaginas()
  for (const q of ['bolsa hoje', 'ibovespa hoje', 'mercado hoje', 'resumo', 'fechamento']) {
    assert.ok(paginasQueCasam(q, indice).some((x) => x.href === '/hoje'), q)
  }
  assert.doesNotMatch(ler('app/utils/topo.ts'), /'\/hoje'/)
})

test('título e descrição cabem no resultado de busca', () => {
  const pg = ler('app/pages/hoje.vue')
  const titulo = pg.match(/title: '([^']+)'/)![1]!
  const descricao = pg.match(/description: '([^']+)'/)![1]!
  assert.ok((titulo + SUFIXO_MARCA).length <= TETO_TITULO, `${titulo.length}`)
  assert.ok(descricao.length <= TETO_DESCRICAO, `${descricao.length}`)
})
