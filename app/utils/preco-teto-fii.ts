/**
 * Preço-teto de FII e as três contas da planilha.
 *
 * O FII usa a mesma divisão de Bazin já publicada em app/utils/preco-teto.ts:
 * rendimentos de 12 meses por cota ÷ yield desejado. O yield é parâmetro de
 * quem preenche. O 6% só existe como exemplo do piso clássico do livro.
 *
 * A soma de 12 meses é a de app/utils/proventos.ts, a mesma de /dividendos:
 * renda com data com na janela, amortização de fora.
 */
import { MONTHS_PT } from './format.ts'
import { pareceFii } from './graficos.ts'
import { bazinPrice, grahamPrice, projectivePrice } from './preco-teto.ts'
import { parseProventos, proventos12m } from './proventos.ts'
import { symbolShape } from './tickerClass.ts'

/** Exemplo editável. O número não sai de uma régua fixa da página. */
export const YIELD_EXEMPLO_PERCENTUAL = 6

export function precoTetoBazin(rendimentos: number, yieldPercent: number): number | null {
  if (!(rendimentos > 0) || !(yieldPercent > 0)) return null
  const valor = bazinPrice(rendimentos, yieldPercent / 100)
  return valor > 0 ? valor : null
}

/** √(22,5 × LPA × VPA). O 22,5 é 15 × 1,5, da fórmula já usada no site. */
export function precoTetoGraham(lpa: number, vpa: number): number | null {
  const valor = grahamPrice(lpa, vpa)
  return valor > 0 ? valor : null
}

/**
 * DPA projetado ÷ yield desejado.
 * Na calculadora do site o DPA projetado entra como dividendo × (1 + crescimento).
 * Aqui o numerador já é o DPA projetado, então o crescimento extra é zero.
 */
export function precoTetoProjetivo(dpaProjetado: number, yieldPercent: number): number | null {
  if (!(dpaProjetado > 0) || !(yieldPercent > 0)) return null
  const valor = projectivePrice(dpaProjetado, 0, yieldPercent / 100)
  return valor > 0 ? valor : null
}

export function dataCurtaPt(iso: string): string {
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${Number(d)} ${MONTHS_PT[Number(m) - 1] ?? m} ${y}`
}

export function fonteRendimentosFii(hoje: string): string {
  return `Fonte: avisos de proventos da B3, pela data com até ${dataCurtaPt(hoje)}.`
}

export function fonteCotacaoFii(priceDate: string): string {
  return `Fonte: Brapi (B3), pregão de ${dataCurtaPt(priceDate)}.`
}

export interface LeituraFiiPrecoTeto {
  ticker: string
  nome: string
  rendimentos12m: number
  eventos: number
  amortizacao12m: number
  cotacao: number | null
  dataCotacao: string | null
  hoje: string
  fonteRendimentos: string
  fonteCotacao: string | null
}

export type MotivoSemLeituraFii = 'formato' | 'nao-fii' | 'sem-historico' | 'sem-renda'

export type ResultadoLeituraFii =
  | { ok: true, leitura: LeituraFiiPrecoTeto }
  | {
    ok: false
    motivo: MotivoSemLeituraFii
    ticker: string
    amortizacao12m: number
    hoje: string
    fonteRendimentos: string
  }

function isoDia(v: unknown): string | null {
  const s = typeof v === 'string' ? v.slice(0, 10) : ''
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null
}

function centavos(n: number): number {
  return Math.round(n * 100) / 100
}

/** REIT na base, ou, sem tipo, o mesmo recorte de nome de /fiis. */
export function perfilEhFii(ticker: string, perfil: Record<string, unknown>): boolean {
  const type = String(perfil.type ?? '').toUpperCase()
  if (type === 'REIT') return true
  if (type) return false
  return pareceFii(ticker, String(perfil.name ?? ''))
}

export function lerFiiDaBase(input: {
  ticker: string
  perfil: Record<string, unknown> | null
  proventos: unknown[] | null
  hoje: string
}): ResultadoLeituraFii {
  const ticker = input.ticker.trim().toUpperCase()
  const hoje = isoDia(input.hoje) ?? ''
  const fonteRendimentos = hoje ? fonteRendimentosFii(hoje) : ''
  const falha = (motivo: MotivoSemLeituraFii, amortizacao12m = 0): ResultadoLeituraFii => ({
    ok: false,
    motivo,
    ticker,
    amortizacao12m,
    hoje,
    fonteRendimentos,
  })

  if (symbolShape(ticker) !== 'b3' || !hoje) return falha('formato')
  if (!input.perfil) return falha('sem-historico')
  if (!perfilEhFii(ticker, input.perfil)) return falha('nao-fii')
  if (input.proventos == null) return falha('sem-historico')

  const janela = proventos12m(parseProventos(input.proventos), hoje)
  const amortizacao12m = centavos(janela.capital12)
  if (!(janela.income12 > 0)) return falha('sem-renda', amortizacao12m)

  const preco = Number(input.perfil.market_price)
  const dataCotacao = isoDia(input.perfil.price_date)
  const temCotacao = Number.isFinite(preco) && preco > 0 && !!dataCotacao

  return {
    ok: true,
    leitura: {
      ticker,
      nome: String(input.perfil.name ?? '').replace(/\s+/g, ' ').trim(),
      rendimentos12m: centavos(janela.income12),
      eventos: janela.events12,
      amortizacao12m,
      cotacao: temCotacao ? centavos(preco) : null,
      dataCotacao: temCotacao ? dataCotacao : null,
      hoje,
      fonteRendimentos,
      fonteCotacao: temCotacao && dataCotacao ? fonteCotacaoFii(dataCotacao) : null,
    },
  }
}
