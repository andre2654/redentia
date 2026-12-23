/**
 * O calendário de pregões de 2027 (B3, Ofício Circular 057/2026-VNC, de
 * 17/11/2026). Os casos travam as 12 datas sem pregão, as que mudam de dia
 * todo ano recontadas pela Páscoa, a virada do ano no topo do site e na home
 * (o que está fechado, quando abre, quanto falta), a data ex de quem tem data
 * com no fim de dezembro e a newsletter lendo a mesma lista.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { paginaDoMes, parseMesAgenda, type FontesAgenda, type ItemBruto } from '../app/utils/agendaDividendos.ts'
import { montarBolsaDoDia, textosDaBolsa } from '../app/utils/bolsaDoDia.ts'
import { diasSemExpedienteBancario } from '../app/utils/ir-acoes.ts'
import { pagadoresDeJcp } from '../app/utils/jcpPagadores.ts'
import { ANOS_COM_CALENDARIO, FERIADOS_B3, estadoDoPregao, janelaDaAbertura, pregaoAnterior, proximoPregao, semPregao } from '../app/utils/pregao.ts'
import { momentoDaBolsa } from '../app/utils/pregaoB3.ts'
import { contagemDaRegua, reguaDoRelogio } from '../app/utils/reguaDaBolsa.ts'
import { mercadoDoTopo } from '../app/utils/topo.ts'
import { ultimoDiaUtil } from '../scripts/newsletter-semana.mjs'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const sp = (iso: string) => new Date(`${iso}-03:00`)
const DIA_MS = 86_400_000
const semanaDe = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay()

/** O Quadro A do ofício, dia por dia. */
const SEM_PREGAO_2027 = [
  '2027-01-01', '2027-02-08', '2027-02-09', '2027-03-26', '2027-04-21', '2027-05-27',
  '2027-09-07', '2027-10-12', '2027-11-02', '2027-11-15', '2027-12-24', '2027-12-31',
]

test('as 12 datas do ofício, todas em dia de semana, e o ano com 249 pregões', () => {
  assert.deepEqual(Object.keys(FERIADOS_B3).filter((d) => d.startsWith('2027-')), SEM_PREGAO_2027)
  assert.equal(ANOS_COM_CALENDARIO.has(2027), true)
  for (const d of SEM_PREGAO_2027) assert.ok(semanaDe(d) % 6 !== 0, `${d} cai em fim de semana`)
  let pregoes = 0
  for (let t = Date.UTC(2027, 0, 1); t <= Date.UTC(2027, 11, 31); t += DIA_MS) {
    if (!semPregao(new Date(t).toISOString().slice(0, 10))) pregoes += 1
  }
  assert.equal(pregoes, 249)
})

test('Carnaval, Sexta-feira Santa e Corpus Christi batem com a Páscoa de 28/03/2027', () => {
  const pascoa = Date.UTC(2027, 2, 28)
  assert.equal(new Date(pascoa).getUTCDay(), 0)
  const longe = (dias: number) => new Date(pascoa + dias * DIA_MS).toISOString().slice(0, 10)
  assert.deepEqual([longe(-48), longe(-47), longe(-2), longe(60)], ['2027-02-08', '2027-02-09', '2027-03-26', '2027-05-27'])
  assert.deepEqual([longe(-48), longe(-47), longe(-2), longe(60)].map((d) => FERIADOS_B3[d]), ['Carnaval', 'Carnaval', 'Sexta-feira Santa', 'Corpus Christi'])
  // outro caminho: a conta dos feriados bancários do DARF (utils/ir-acoes.ts), que não lê esta
  // lista. Fora do fim de semana, a única diferença é 24/12: há banco, não há pregão.
  const banco = [...diasSemExpedienteBancario(2027)].filter((d) => semanaDe(d) % 6 !== 0)
  assert.deepEqual([...banco, '2027-12-24'].sort(), SEM_PREGAO_2027)
})

test('Quarta-feira de Cinzas e feriado só de São Paulo têm pregão, como em 2026', () => {
  // 10/02/2027 abre às 13h: é pregão, e fica fora da lista como a de 18/02/2026
  assert.equal(semPregao('2026-02-18'), false)
  assert.equal(semPregao('2027-02-10'), false)
  assert.equal(proximoPregao('2027-02-05'), '2027-02-10')
  // Quadro B do ofício: a B3 funciona normalmente
  assert.equal(semPregao('2027-01-25'), false)
  assert.equal(semPregao('2027-07-09'), false)
})

test('01/01/2027: a bolsa está fechada, com o nome do feriado', () => {
  for (const hora of ['09:00', '11:00', '16:00', '20:00']) {
    const agora = sp(`2027-01-01T${hora}`)
    assert.deepEqual(estadoDoPregao(agora), { estado: 'sem-pregao', rotulo: 'Bolsa fechada · feriado' }, hora)
    assert.deepEqual(momentoDaBolsa(agora), { estado: 'fechada', rotulo: 'Bolsa fechada', numerosDeHoje: false }, hora)
  }
  const topo = mercadoDoTopo(sp('2027-01-01T11:00'), '2026-12-30')
  assert.deepEqual(topo, { estado: 'sem-pregao', rotulo: 'Feriado · Confraternização Universal', referencia: 'Fechamento de quarta, 30/12' })
  // na segunda a bolsa volta
  assert.equal(estadoDoPregao(sp('2027-01-04T09:59')).estado, 'antes')
  assert.equal(estadoDoPregao(sp('2027-01-04T10:00')).estado, 'aberta')
})

test('a contagem até a abertura atravessa o ano', () => {
  assert.equal(proximoPregao('2026-12-30'), '2027-01-04')
  assert.equal(pregaoAnterior('2027-01-04'), '2026-12-30')
  const abre = Date.parse('2027-01-04T10:00:00-03:00')
  const fechou = Date.parse('2026-12-30T18:00:00-03:00')
  const conta = (iso: string) => {
    const agora = sp(iso)
    return contagemDaRegua(janelaDaAbertura(agora)!, agora.getTime(), iso.slice(0, 10)).longo
  }
  // da noite do último pregão de 2026 até a manhã do primeiro de 2027
  for (const iso of ['2026-12-30T20:00', '2026-12-31T12:00', '2027-01-01T12:00', '2027-01-02T12:00', '2027-01-03T12:00']) {
    assert.deepEqual(janelaDaAbertura(sp(iso)), { dia: '2027-01-04', abreEm: abre, fechouEm: fechou }, iso)
  }
  assert.equal(conta('2026-12-30T20:00'), 'A bolsa abre na segunda, às 10h')
  assert.equal(conta('2027-01-01T12:00'), 'A bolsa abre na segunda, às 10h')
  assert.equal(conta('2027-01-03T12:00'), 'A bolsa abre amanhã, às 10h')
  assert.equal(conta('2027-01-04T08:30'), 'A bolsa abre em 1h30min')
  // a régua do relógio cobre os cinco dias fechados
  const noite = sp('2026-12-30T20:00')
  const regua = reguaDoRelogio(janelaDaAbertura(noite)!, noite.getTime())
  assert.deepEqual([regua.escala, regua.inicio, regua.marcas.map((m) => m.rotulo)], ['fechada', fechou, ['qui', 'sex', 'sáb', 'dom']])
})

test('os fins de semana de janeiro de 2027 contam até a segunda, inclusive a do aniversário de São Paulo', () => {
  const segundas: [string, string][] = [
    ['2027-01-02', '2027-01-04'], ['2027-01-09', '2027-01-11'], ['2027-01-16', '2027-01-18'],
    ['2027-01-23', '2027-01-25'], ['2027-01-30', '2027-02-01'],
  ]
  for (const [sabado, segunda] of segundas) {
    const domingo = new Date(Date.parse(`${sabado}T12:00:00Z`) + DIA_MS).toISOString().slice(0, 10)
    for (const [dia, frase] of [[sabado, 'A bolsa abre na segunda, às 10h'], [domingo, 'A bolsa abre amanhã, às 10h']] as const) {
      const agora = sp(`${dia}T15:00`)
      const janela = janelaDaAbertura(agora)
      assert.equal(janela?.dia, segunda, dia)
      assert.equal(contagemDaRegua(janela!, agora.getTime(), dia).longo, frase, dia)
    }
  }
})

test('a home na virada: dezembro fechado no dia 30 e a próxima abertura com dia', () => {
  const dia = montarBolsaDoDia({
    snapshot: { as_of: '2026-12-30T21:00:00-03:00', indices_br: { IBOV: { value: 170000, change_pct: 1.19, as_of_date: '2026-12-30' } } },
    today: null,
    serie: [
      { price_at: '2026-10-30', market_price: 160000 }, { price_at: '2026-11-30', market_price: 165000 },
      { price_at: '2026-12-29', market_price: 168000 }, { price_at: '2026-12-30', market_price: 170000 },
    ],
    briefing: null,
    teses: null,
  })
  // 30/12 é o último pregão do mês: "fechou", não "no mês"
  assert.equal(dia.mes!.ultimoPregao, true)
  assert.match(textosDaBolsa(dia, 'fechada', sp('2026-12-30T20:00'))!.apoio, /Dezembro fechou em \+3,03%/)
  const vespera = textosDaBolsa(dia, 'sem-pregao', sp('2026-12-31T12:00'))!
  assert.equal(vespera.sobrelinha, 'Último dia do ano, sem pregão · abre segunda, 4/1, às 10h')
  assert.match(vespera.apoio, /Sexta é Confraternização Universal, sem pregão\./)
  assert.equal(textosDaBolsa(dia, 'sem-pregao', sp('2027-01-01T12:00'))!.sobrelinha, 'Confraternização Universal, sem pregão · abre segunda, 4/1, às 10h')
})

/** Um JCP da Petrobras com pagamento 21 dias depois da data com, e a página do mês dele. */
function jcp(dataCom: string, pagamento: string, mes: string) {
  const aviso: ItemBruto = {
    ticker: 'PETR4', name: 'PETROBRAS   PN      N2', type: 'STOCK', label: 'JCP', rate: 0.5,
    payment_date: pagamento, last_date_prior: dataCom,
  }
  const fontes: FontesAgenda = {
    hoje: dataCom,
    recentes: { ok: true, truncado: false, desde: `${dataCom.slice(0, 8)}01`, ate: dataCom, itens: [] },
    futuros: { ok: true, truncado: false, desde: dataCom, ate: new Date(Date.parse(`${dataCom}T12:00:00Z`) + 180 * DIA_MS).toISOString().slice(0, 10), itens: [aviso] },
  }
  const pagina = paginaDoMes(fontes, parseMesAgenda(mes)!)!
  return { pagina, linha: pagina.dias[0]!.eventos[0]!, pagador: pagadoresDeJcp([aviso], dataCom)[0]! }
}

test('data com em 30/12/2026: a data ex é 4 de janeiro, na agenda e no JCP', () => {
  const { pagina, linha, pagador } = jcp('2026-12-30', '2027-01-20', 'janeiro-2027')
  assert.deepEqual([linha.dataCom, linha.dataEx, linha.dataExTexto], ['2026-12-30', '2027-01-04', '4 jan 2027'])
  assert.deepEqual([pagador.dataEx, pagador.dataExTexto], ['2027-01-04', '4 jan 2027'])
  assert.match(pagina.fonte, /Ofício Circular 057\/2026-VNC para 2027/)
})

test('sem o calendário do ano, ninguém chuta o dia', () => {
  // 31/12/2027 não tem pregão, e o calendário de 2028 a B3 ainda não publicou
  assert.equal(proximoPregao('2027-12-30'), null)
  assert.equal(janelaDaAbertura(sp('2027-12-31T12:00')), null)
  const { pagina, linha, pagador } = jcp('2027-12-30', '2028-01-20', 'janeiro-2028')
  assert.deepEqual([linha.dataEx, linha.dataExTexto], [null, 'Pregão seguinte à data com'])
  assert.deepEqual([pagador.dataEx, pagador.dataExTexto], [null, 'Pregão seguinte à data com'])
  // a nota não diz qual ano falta: "Fora de 2026" envelhecia a cada janeiro
  assert.match(pagina.fonte, /O dia só aparece quando o calendário de negociação da B3 daquele ano já está no site\.$/)
  assert.doesNotMatch(pagina.fonte, /20\d\d/)
})

test('a newsletter da semana lê a mesma lista e fecha a semana de 28/12 na quarta', () => {
  assert.equal(ultimoDiaUtil('2026-12-28'), '2026-12-30')
  assert.equal(ultimoDiaUtil('2027-01-04'), '2027-01-08')
  assert.equal(ultimoDiaUtil('2027-03-22'), '2027-03-25') // Sexta-feira Santa
  const roteiro = ler('scripts/newsletter-semana.mjs')
  assert.match(roteiro, /import \{ ANOS_COM_CALENDARIO, SEM_PREGAO_B3 \} from '\.\.\/app\/utils\/pregao\.ts'/)
  assert.doesNotMatch(roteiro, /const (SEM_PREGAO_B3|ANOS_COM_CALENDARIO)\b/)
})
