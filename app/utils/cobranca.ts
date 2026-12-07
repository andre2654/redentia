/**
 * A linha da cobrança escrita com datas (Q1QuizResultado, 07/12/2026): hoje
 * R$ 0,00, o aviso por e-mail na véspera e a primeira cobrança no fim do
 * teste. Sem Vue: o AssinaturaCobranca.vue só desenha. Os testes
 * (tests/cobranca.test.ts) importam direto.
 */
import { DIAS_GRATIS } from './assinatura.ts'

const DIA_MS = 86_400_000
const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const SEMANA_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** 'Quarta, 09/12' no fuso de São Paulo. */
function diaCurto(d: Date): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  ) as Record<string, string>
  return `${DIAS_DA_SEMANA[SEMANA_EN.indexOf(p.weekday!)]}, ${p.day}/${p.month}`
}

/** As datas do teste grátis, no fuso de São Paulo. Assinando numa segunda 07/12: aviso na quarta 09/12, cobrança na quinta 10/12 (teste de 3 dias; aviso na véspera da cobrança). */
export function datasDoTeste(agora: Date = new Date(), dias: number = DIAS_GRATIS): { aviso: Date; cobranca: Date; avisoTxt: string /* 'Quarta, 09/12' */; cobrancaTxt: string /* 'Quinta, 10/12' */ } {
  // São Paulo não tem horário de verão desde 2019: somar dias inteiros não pula a data
  const cobranca = new Date(agora.getTime() + dias * DIA_MS)
  const aviso = new Date(cobranca.getTime() - DIA_MS)
  return { aviso, cobranca, avisoTxt: diaCurto(aviso), cobrancaTxt: diaCurto(cobranca) }
}
