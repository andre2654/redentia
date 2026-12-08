/**
 * A tela da Conversa (X1Chat, X1ChatVazio, X1ChatPainel, 07/12/2026): as
 * contas pequenas que a tela cheia e o painel fazem, sem Vue (o `node --test`
 * lê este arquivo direto).
 *
 * - quando foi uma conversa ("Hoje, 10h42", "Ontem", "Quinta", "27/11"), no
 *   relógio de São Paulo, o mesmo do pregão;
 * - o título da conversa (o da sessão, senão a primeira pergunta);
 * - as perguntas do estado vazio: "Na sua carteira" (o dia da carteira, o
 *   mesmo resumo do Início) e "No pregão de sexta" (a bolsa do dia). Só sai
 *   pergunta com número de verdade; sem o dado, a pergunta não aparece.
 *
 * Nada aqui recomenda compra ou venda: as perguntas pedem explicação.
 */
import type { BolsaDoDia } from './bolsaDoDia.ts'
import type { ResumoDoDia } from './diaDaCarteira.ts'
import { agoraEmSP } from './pregao.ts'
import { porcento, reais } from './moldura.ts'

const DIA_CURTO = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const DIA_MINUSCULO = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

/** dias corridos entre duas datas ISO (AAAA-MM-DD) */
function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000)
}

function valida(iso: string | null | undefined): Date | null {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isFinite(d.getTime()) ? d : null
}

/**
 * O rótulo curto de quando foi (os cartões do "Continue de onde parou"):
 * "Hoje", "Ontem", o dia da semana até seis dias atrás, depois "27/11".
 */
export function diaDaConversa(iso: string | null | undefined, agora = new Date()): string {
  const d = valida(iso)
  if (!d) return ''
  const dia = agoraEmSP(d)
  const hoje = agoraEmSP(agora)
  const n = diasEntre(dia.iso, hoje.iso)
  if (n <= 0) return 'Hoje'
  if (n === 1) return 'Ontem'
  if (n < 7) return DIA_CURTO[dia.semana]!
  return `${dia.iso.slice(8, 10)}/${dia.iso.slice(5, 7)}`
}

/** "10h42", "9h05": a hora do jeito do quadro. */
export function horaDaConversa(iso: string | null | undefined): string {
  const d = valida(iso)
  if (!d) return ''
  const { hora, minuto } = agoraEmSP(d)
  return `${hora}h${String(minuto).padStart(2, '0')}`
}

/** O selo do alto do fio: "Hoje, 10h42", "Ontem, 18h05", "Quinta, 9h12", "27/11, 9h12". */
export function seloDaConversa(iso: string | null | undefined, agora = new Date()): string {
  const dia = diaDaConversa(iso, agora)
  return dia ? `${dia}, ${horaDaConversa(iso)}` : ''
}

/** O subtítulo do cabeçalho: "hoje, 10h42" (minúsculo, depois do "Sobre Minha carteira ·"). */
export function quandoNoCabecalho(iso: string | null | undefined, agora = new Date()): string {
  const s = seloDaConversa(iso, agora)
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : ''
}

/** O título da conversa: o da sessão; sem ele, a primeira pergunta; sem nada, "Nova conversa". */
export function tituloDaConversa(daSessao: string | null | undefined, mensagens: Array<{ role: string; content: string }>): string {
  const t = (daSessao ?? '').trim()
  if (t) return t
  const primeira = mensagens.find((m) => m.role === 'user' && m.content.trim())
  return primeira ? primeira.content.trim().replace(/\s+/g, ' ') : 'Nova conversa'
}

/* ——— as perguntas do estado vazio ——— */

export interface PerguntaDoVazio {
  /** a pergunta que vai para a conversa */
  texto: string
  /** a linha de apoio, com o número de verdade */
  apoio?: string
  /** o ativo (a logo à esquerda) */
  ticker?: string
  /** sem ativo: o ícone */
  icone?: 'calendario' | 'mercado' | 'carteira'
}

const subiuOuCaiu = (v: number) => (v >= 0 ? 'subiu' : 'caiu')

/**
 * "Na sua carteira": o dia da carteira (o mesmo ResumoDoDia do Início). Até
 * três perguntas, uma de cada assunto que traz a pessoa de volta (07/12/2026):
 * o dia ("por que subiu/caiu"), o papel que pede atenção (a queda forte; sem
 * ela, quem mais pesou no dia) e os proventos (os que caíram hoje; sem eles,
 * os do mês, que é a pergunta que todo mundo com carteira faz). Sem o resumo
 * (carregando, sem posição), lista vazia.
 */
export function perguntasDaCarteira(dia: Pick<ResumoDoDia, 'carteiraPct' | 'diaValor' | 'maiorPeso' | 'alerta' | 'proventoDoDia'> | null | undefined, agora: Date = new Date()): PerguntaDoVazio[] {
  if (!dia) return []
  const lista: PerguntaDoVazio[] = []
  if (typeof dia.carteiraPct === 'number' && Number.isFinite(dia.carteiraPct)) {
    const v = dia.carteiraPct
    const apoio = typeof dia.diaValor === 'number' && Number.isFinite(dia.diaValor)
      ? `${reais(dia.diaValor, true)} hoje (${porcento(v)})`
      : `${porcento(v)} hoje`
    lista.push({ texto: `Por que a minha carteira ${subiuOuCaiu(v)} hoje?`, apoio, icone: 'carteira' })
  }
  if (dia.alerta) {
    lista.push({ texto: `Por que ${dia.alerta.nome} caiu ${porcento(dia.alerta.pct, 1, false)}?`, apoio: 'A maior queda da sua carteira hoje', ticker: dia.alerta.ticker })
  } else if (dia.maiorPeso && dia.maiorPeso.fracao > 0) {
    // mais de 100% acontece quando os outros papéis andaram para o outro lado: aí a fração confunde
    const f = dia.maiorPeso.fracao
    const apoio = f <= 1 ? `${Math.round(f * 100)}% do resultado do dia` : 'Foi quem mais pesou no dia'
    lista.push({ texto: `Quanto ${dia.maiorPeso.nome} pesou na minha carteira hoje?`, apoio })
  }
  if (dia.proventoDoDia && dia.proventoDoDia.valor > 0) {
    lista.push({ texto: 'Quais proventos caíram hoje?', apoio: `${reais(dia.proventoDoDia.valor)} na conta`, icone: 'calendario' })
  } else {
    const mes = MES_SP.format(agora)
    lista.push({ texto: `Quanto vou receber de proventos em ${mes}?`, apoio: 'Os pagamentos já anunciados dos seus papéis', icone: 'calendario' })
  }
  return lista.slice(0, 3)
}

const MES_SP = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'America/Sao_Paulo' })

/** "sexta" do dia do pregão ("2026-12-04"); sem data, "" */
export function diaDoPregao(data: string | null | undefined): string {
  if (!data || !/^\d{4}-\d{2}-\d{2}/.test(data)) return ''
  return DIA_MINUSCULO[new Date(`${data.slice(0, 10)}T12:00:00Z`).getUTCDay()]!
}

const PONTOS = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/**
 * "No pregão de sexta": a bolsa do dia (server/api/bolsa-do-dia). O índice, a
 * empresa que mais mexeu nele para cada lado. Sem o dado, lista vazia.
 */
export function perguntasDoPregao(bolsa: Pick<BolsaDoDia, 'ibov' | 'pesos'> | null | undefined): PerguntaDoVazio[] {
  if (!bolsa) return []
  const lista: PerguntaDoVazio[] = []
  const ib = bolsa.ibov
  if (ib && Number.isFinite(ib.pct)) {
    lista.push({ texto: `Por que a bolsa ${subiuOuCaiu(ib.pct)} ${porcento(ib.pct, 2, false)}?`, apoio: `Ibovespa em ${PONTOS.format(ib.pontos)} pontos`, icone: 'mercado' })
  }
  const pesos = bolsa.pesos
  const mexeu = (e: { nome: string; ticker: string; pct: number | null; pontos: number } | undefined, sobe: boolean) => {
    if (!e || typeof e.pct !== 'number' || !Number.isFinite(e.pct)) return
    lista.push({
      texto: `Por que ${e.nome} ${sobe ? 'subiu' : 'caiu'} ${porcento(e.pct, 2, false)}?`,
      apoio: `${sobe ? 'Somou' : 'Tirou'} ${PONTOS.format(Math.abs(e.pontos))} pontos do Ibovespa`,
      ticker: e.ticker,
    })
  }
  if (pesos) {
    // o lado do dia primeiro: num dia de queda, quem mais tirou
    const queda = (ib?.pct ?? 0) < 0
    if (queda) { mexeu(pesos.negativas[0], false); mexeu(pesos.positivas[0], true) } else { mexeu(pesos.positivas[0], true); mexeu(pesos.negativas[0], false) }
  }
  return lista.slice(0, 3)
}
