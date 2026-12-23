/**
 * A página do dia (/hoje): as frases e as contas, sem Nuxt.
 *
 * O que não pode acontecer: dizer "Bolsa aberta" num feriado, chamar de hoje o
 * número de ontem, dizer que ninguém paga quando a lista não chegou inteira,
 * mostrar um texto velho como se fosse o do dia e servir a página de ontem
 * depois da meia-noite.
 *
 * O calendário da B3 de 2027 entra por outro caminho (utils/pregao.ts): os casos
 * da virada do ano valem com e sem ele.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { limparCacheAgenda, lerFontesAgenda, type FontesAgenda } from '../app/utils/agendaDividendos.ts'
import {
  amanhaNaBolsa,
  dataDaPagina,
  estadoDaBolsaHoje,
  fraseDoIbovespa,
  quandoFoiOTexto,
  quandoSaiOTexto,
  relogioDaPagina,
  type PaginaDoDia,
} from '../app/utils/paginaDoDia.ts'
import { ANOS_COM_CALENDARIO } from '../app/utils/pregao.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'
import { lerTextoDoDia, montarPaginaDoDia } from '../server/utils/pagina-do-dia.ts'

;(globalThis as Record<string, unknown>).defineEventHandler = (f: unknown) => f
const { cacheDaPaginaDoDia } = await import('../server/utils/cache-da-pagina-do-dia.ts')
const { cacheControlDaRequisicao } = await import('../server/middleware/cache-sessao.ts')

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const sp = (dia: string, hora: string) => new Date(`${dia}T${hora}:00-03:00`)
const COM_2027 = ANOS_COM_CALENDARIO.has(2027)

/* ————— a entrada de cada caso ————— */

type Ibov = NonNullable<PaginaDoDia['ibov']>
const FECHOU_22: Ibov = { pontos: 165944.87, pct: -0.86, data: '2026-12-22', asOf: '2026-12-23T09:24:54-03:00' }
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

test('bolsa aberta com o número de hoje: o verbo no presente, a hora do dado e o aviso do atraso', async () => {
  const p = await pagina('2026-12-23', { ibov: { pontos: 165247.31, pct: -0.42, data: '2026-12-23', asOf: '2026-12-23T14:32:10-03:00' } })
  const agora = sp('2026-12-23', '14:40')
  assert.equal(estadoDaBolsaHoje(agora)?.texto, 'Bolsa aberta, fecha às 18h')
  assert.deepEqual(frase(p, agora), {
    texto: 'O Ibovespa cai 0,42% às 14h32, aos 165.247 pontos.',
    nota: 'Cotações da B3 com 15 min de atraso.',
    sentido: 'queda',
  })
  const alta = await pagina('2026-12-23', { ibov: { pontos: 167001, pct: 0.6, data: '2026-12-23', asOf: '2026-12-23T11:00:00-03:00' } })
  assert.equal(frase(alta, sp('2026-12-23', '11:05'))?.texto, 'O Ibovespa sobe 0,60% às 11h, aos 167.001 pontos.')
  const parado = await pagina('2026-12-23', { ibov: { pontos: 165950, pct: 0.001, data: '2026-12-23', asOf: '2026-12-23T11:00:00-03:00' } })
  assert.equal(frase(parado, sp('2026-12-23', '11:05'))?.texto, 'O Ibovespa está estável às 11h, aos 165.950 pontos.')
})

test('bolsa aberta com um número de mais de uma hora: o verbo vai para o passado', async () => {
  const p = await pagina('2026-12-23', { ibov: { pontos: 165247.31, pct: -0.42, data: '2026-12-23', asOf: '2026-12-23T12:10:00-03:00' } })
  assert.equal(frase(p, sp('2026-12-23', '14:40'))?.texto, 'O Ibovespa caía 0,42% às 12h10, aos 165.247 pontos.')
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
  const p = await pagina('2026-12-23', { ibov: { pontos: 165944.87, pct: 0, data: '2026-12-23', asOf: '2026-12-23T08:10:00-03:00' } })
  const f = frase(p, sp('2026-12-23', '08:20'))
  assert.equal(f?.texto, 'O último número do Ibovespa é de 165.944 pontos.')
  assert.equal(f?.sentido, null)
})

test('bolsa fechada: com o fechamento, com o número de antes do fechamento e com o da véspera', async () => {
  const agora = sp('2026-12-23', '18:50')
  const fechou = await pagina('2026-12-23', { ibov: { pontos: 165247.31, pct: 0.42, data: '2026-12-23', asOf: '2026-12-23T18:41:00-03:00' } })
  assert.equal(estadoDaBolsaHoje(agora)?.texto, 'A bolsa fechou às 18h')
  assert.deepEqual(frase(fechou, agora), {
    texto: 'O Ibovespa fechou em alta de 0,42% hoje, aos 165.247 pontos.',
    nota: 'Dado das 18h41.',
    sentido: 'alta',
  })
  const antes = await pagina('2026-12-23', { ibov: { pontos: 165247.31, pct: -0.42, data: '2026-12-23', asOf: '2026-12-23T17:32:00-03:00' } })
  assert.deepEqual(frase(antes, sp('2026-12-23', '18:05')), {
    texto: 'O Ibovespa caía 0,42% às 17h32, aos 165.247 pontos.',
    nota: 'O número do fechamento ainda não chegou.',
    sentido: 'queda',
  })
  // o número oficial sai depois do leilão: às 18h20 a fonte ainda tem o de antes dele
  const noLeilao = await pagina('2026-12-23', { ibov: { pontos: 165247.31, pct: -0.42, data: '2026-12-23', asOf: '2026-12-23T18:20:00-03:00' } })
  assert.deepEqual(frase(noLeilao, sp('2026-12-23', '18:25')), {
    texto: 'O Ibovespa caía 0,42% às 18h20, aos 165.247 pontos.',
    nota: 'O número do fechamento ainda não chegou.',
    sentido: 'queda',
  })
  const vespera = await pagina('2026-12-23')
  assert.equal(frase(vespera, agora)?.nota, 'O número de hoje ainda não chegou.')
  const estavel = await pagina('2026-12-23', { ibov: { pontos: 165247, pct: 0, data: '2026-12-23', asOf: '2026-12-23T18:41:00-03:00' } })
  assert.equal(frase(estavel, agora)?.texto, 'O Ibovespa fechou estável hoje, aos 165.247 pontos.')
})

test('o fechamento acompanha o horário da B3: 17h enquanto os Estados Unidos estão no horário de verão', async () => {
  const p = await pagina('2026-10-15', { ibov: { pontos: 200000, pct: 1, data: '2026-10-15', asOf: '2026-10-15T17:40:00-03:00' }, texto: null })
  assert.equal(estadoDaBolsaHoje(sp('2026-10-15', '16:30'))?.texto, 'Bolsa aberta, fecha às 17h')
  assert.equal(estadoDaBolsaHoje(sp('2026-10-15', '17:45'))?.texto, 'A bolsa fechou às 17h')
  assert.equal(frase(p, sp('2026-10-15', '17:45'))?.texto, 'O Ibovespa fechou em alta de 1,00% hoje, aos 200.000 pontos.')
})

test('24 e 25 de dezembro: diz o feriado e mostra o último fechamento com a data', async () => {
  const ibov = { pontos: 166100.2, pct: 0.09, data: '2026-12-23', asOf: '2026-12-24T09:20:00-03:00' }
  for (const [dia, nome] of [['2026-12-24', 'véspera de Natal'], ['2026-12-25', 'Natal']] as const) {
    for (const hora of ['07:30', '11:00', '19:00']) {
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
    const p = await pagina('2026-12-24', { ibov: { pontos: 166100.2, pct: 0, data, asOf: '2026-12-24T11:00:00-03:00' } })
    assert.equal(frase(p, sp('2026-12-24', '11:30'))?.texto, 'O último número do Ibovespa é de 166.100 pontos.', data)
  }
})

test('fim de semana: diz o dia, com o fechamento do último pregão', async () => {
  const p = await pagina('2026-12-26', { ibov: { pontos: 166100.2, pct: 0.09, data: '2026-12-23', asOf: '2026-12-23T18:45:00-03:00' } })
  assert.equal(estadoDaBolsaHoje(sp('2026-12-26', '12:00'))?.texto, 'Hoje é sábado e não tem pregão')
  assert.equal(estadoDaBolsaHoje(sp('2026-12-27', '12:00'))?.texto, 'Hoje é domingo e não tem pregão')
  assert.match(frase(p, sp('2026-12-26', '12:00'))!.texto, /na quarta, 23\/12/)
})

test('1º de janeiro: nunca diz que a bolsa abriu, com ou sem o calendário do ano novo', async () => {
  const ibov = { pontos: 167000, pct: 0.3, data: '2026-12-30', asOf: '2026-12-30T18:45:00-03:00' }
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
  assert.equal(hoje?.length, 5)
  assert.ok(!hoje!.some((x) => x.ticker === 'PETR4'))
  const bb = hoje!.find((x) => x.ticker === 'BBAS3')!
  assert.equal(bb.valor.replace(/ /g, ' '), 'R$ 0,0977')
  assert.equal(bb.detalhe, 'JCP por ação')
  assert.equal(bb.antesDoImposto, true)
  assert.equal(bb.href, '/dividendos/BBAS3')
  const fii = hoje!.find((x) => x.ticker === 'MXRF11')!
  assert.equal(fii.detalhe, 'rendimento por cota')
  assert.equal(fii.antesDoImposto, false)
})

test('o nome do fundo sai sem a sobra da abreviação da B3 e não repete o código; o tipo composto sai em minúsculas', async () => {
  const de = async (it: Item) => (await pagina('2026-12-23', { futuros: [it] })).pagamentos.hoje![0]!
  const fii = (ticker: string, name: string) => de(item(ticker, '2026-12-23', { type: 'REIT', label: 'Rendimento', name }))
  assert.equal((await fii('XPML11', 'FII XP MALLSCI  ES')).nome, 'XP Malls')
  assert.equal((await fii('ALZR11', 'FII ALIANZA CI')).nome, 'Alianza')
  assert.equal((await fii('BTLG11', 'FII BTLG    CI')).nome, 'BTLG11')
  assert.equal((await fii('BVAR11', 'Brasil Varejo')).nome, 'Brasil Varejo')
  assert.equal((await de(item('PETR4', '2026-12-23', { name: 'PETROBRAS   PN      N2' }))).nome, 'Petrobras')
  assert.equal((await de(item('ABEV3', '2026-12-23', { label: 'JCP + Dividendo' }))).detalhe, 'JCP + dividendo por ação')
})

test('dia só de BDR e dia só de papel sem página: os nomes aparecem, nunca "ninguém paga"', async () => {
  const bdr = (await pagina('2026-12-23', { futuros: [item('AAPL34', '2026-12-23', { type: 'BDR' })] })).pagamentos
  assert.deepEqual(bdr.hoje?.map((x) => [x.ticker, x.detalhe]), [['AAPL34', 'dividendo por BDR']])
  const outro = (await pagina('2026-12-23', { futuros: [item('XPTO', '2026-12-23', { type: 'ETF' })] })).pagamentos
  assert.deepEqual(outro.hoje?.map((x) => [x.ticker, x.href]), [['XPTO', null]])
})

test('sem pagamento hoje: lista vazia e a próxima data', async () => {
  const { hoje, proximaData } = (await pagina('2026-12-24', { futuros: [item('PETR4', '2026-12-28'), item('VALE3', '2026-12-30')] })).pagamentos
  assert.deepEqual(hoje, [])
  assert.equal(proximaData, '2026-12-28')
  const nenhum = (await pagina('2026-12-24', { futuros: [] })).pagamentos
  assert.deepEqual(nenhum.hoje, [])
  assert.equal(nenhum.proximaData, null)
})

test('lista fora do ar ou com buraco: a página não afirma que ninguém paga', async () => {
  const fora = await pagina('2026-12-24', { futuros: null })
  assert.deepEqual(fora.pagamentos, { hoje: null, proximaData: null, depois: null })
  assert.equal(fora.parcial, true)
  // um dia que diz ter três pagamentos e trouxe um: falta gente na lista
  const comBuraco = montarPaginaDoDia({
    hoje: '2026-12-24', ibov: FECHOU_22, briefing: texto22 as never,
    fontes: await fontesDe('2026-12-24', [item('PETR4', '2026-12-28')], (c) => { c.data[0]!.count = 3 }),
  })
  assert.equal(comBuraco.pagamentos.hoje, null)
  assert.equal(comBuraco.pagamentos.proximaData, null)
  const semFontes = montarPaginaDoDia({ hoje: '2026-12-24', ibov: FECHOU_22, briefing: texto22 as never, fontes: null })
  assert.deepEqual(semFontes.pagamentos, { hoje: null, proximaData: null, depois: null })
  assert.equal(semFontes.parcial, true)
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
  // a virada do ano só diz o dia com o calendário da B3 na mão
  assert.equal(quandoSaiOTexto('2026-12-31', null), `O texto novo sai ${COM_2027 ? 'na segunda ' : ''}à noite, depois do fechamento.`)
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
