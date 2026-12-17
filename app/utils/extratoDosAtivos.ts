import type { CarteiraMovementVM, CarteiraMovementsVM } from '~/types/carteira'
import type { CarteiraVisao } from '~/types/carteiraVisao'
import { quantidadeDaOperacao } from './impostoVisao'
import { brl2 } from './carteiraVisao'

const meses = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ']
const dia = (e: CarteiraMovementVM) => e.mes + '-' + e.d
const chave = (data: string, ticker: string, tipo: string) => [data,ticker.toUpperCase(),tipo].join('|')

// O extrato FIFO traz aberturas agregadas. Dê preferência às compras individuais
// quando a corretora informou os negócios. Nunca some as duas representações.
export function extratoDosAtivos(visao: CarteiraVisao, extrato: CarteiraMovementsVM | null, desde: string) {
  const originais = (extrato?.allEvents ?? []).filter(e => dia(e) >= desde)
  const fontes = new Set(originais.filter(e => !e.key.startsWith('open-')).map(e => chave(dia(e), e.ticker, e.badge)))
  const compras = new Set(originais.filter(e => e.badge === 'Compra' && !e.key.startsWith('open-')).map(e => e.ticker.toUpperCase()))
  const eventos: CarteiraMovementVM[] = []
  function adicionar(data: string, ticker: string, badge: CarteiraMovementVM['badge'], valor: number, sub: string) {
    if (data < desde || !Number.isFinite(valor)) return
    const id = chave(data, ticker, badge)
    if (fontes.has(id)) return
    if (badge === 'Compra') compras.add(ticker.toUpperCase())
    const sinal = badge === 'Compra' ? -1 : 1
    eventos.push({
      key: id + '|' + eventos.length, ticker, badge, sub, letter: ticker[0] ?? '', tileBg: '', tileFg: '',
      mes: data.slice(0,7), m: meses[Number(data.slice(5,7))-1] ?? '', d: data.slice(8,10),
      valRaw: sinal * valor, val: (sinal < 0 ? '−' : '+') + brl2(valor),
    })
  }
  for (const m of visao.imposto?.historico ?? []) {
    for (const o of m.operacoes) {
      adicionar(o.data, o.ticker, o.lado === 'venda' ? 'Venda' : 'Compra', o.valor, quantidadeDaOperacao(o) ?? o.nome)
    }
  }
  for (const m of visao.renda?.meses ?? []) {
    for (const p of m.pagamentos ?? []) adicionar(p.data, p.ticker, 'Provento', p.valor, 'Recebido')
  }
  for (const e of originais) {
    if (e.badge === 'Compra' && compras.has(e.ticker.toUpperCase()) && e.key.startsWith('open-')) continue
    eventos.push(e)
  }
  return eventos.sort((a,b) => dia(b).localeCompare(dia(a)))
}

export function filtrarExtrato(eventos: CarteiraMovementVM[], ticker?: string): CarteiraMovementsVM | null {
  const allEvents = ticker ? eventos.filter(e => e.ticker.toUpperCase() === ticker.toUpperCase()) : eventos
  const mes = allEvents[0]?.mes
  if (!allEvents.length) return null
  const data = mes ? new Date(mes + '-01T12:00:00Z') : null
  const rotulo = data ? data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''
  const monthEvents = allEvents.filter(e => e.mes === mes)
  const saldo = monthEvents.reduce((s,e) => s + e.valRaw,0)
  return {
    allEvents, monthEvents, monthLabel: rotulo.charAt(0).toUpperCase() + rotulo.slice(1),
    saldo: brl2(saldo), saldoDir: saldo < 0 ? 'down' : 'up',
  }
}
