/**
 * PR10 — matemática do Planejamento Patrimonial, porte EXATO do backend da
 * página antiga (Frontend/server/utils/calculators.ts → calculatePlanning +
 * calculateSingleStockReturn, e Frontend/server/utils/market.ts → cleaners).
 * A única diferença é ONDE roda: aqui a simulação executa no client contra o
 * proxy same-origin /api/backend (mesmos endpoints Laravel que o antigo
 * getMarketData consumia: /tickers/{t}/prices?mode=full e /dividends/{t},
 * hoje com base=cru).
 * Desde 09/12/2026 a série é a base=cru e a conta de cada ativo é a do
 * simulador de ações (../acoes/stock-math.ts). O calculatePlanning antigo
 * virou duas partes (21/10/2026): analisarCarteira, que lê a B3, e
 * projetarPlanejamento, o resto da conta, sem rede.
 */

import { cleanChart, cleanDividends, metaDaSerie, simulateStock } from '../acoes/stock-math'

export type PlanningStrategy = 'rentabilidade' | 'seguranca'

export interface PlanningChartPoint {
  date: string
  value: number
  timestamp: number
}

export interface PlanningRecommendedAsset {
  ticker: string
  semProventos?: boolean
  category: string
  cagr: number
  monthlyRate: number
  periodYears: number
  totalReturn: number
  totalDividends: number
  weight: number
}

export interface PlanningResult {
  strategy: PlanningStrategy
  goalValue: number
  monthlyContribution: number
  monthsToGoal: number
  targetDateLabel: string
  totalInvestedUntilGoal: number
  estimatedFinalValue: number
  estimatedProfit: number
  monthlyReturnRate: number
  recommendedAssets: PlanningRecommendedAsset[]
  historicalFinalValue: number
  historicalInvested: number
  historicalProfit: number
  historicalYears: number
  chartData: PlanningChartPoint[]
}

const MARKET_FETCH_TIMEOUT_MS = 15_000

// --- Constants for Planning (verbatim da página antiga) ---
const planningUniverse = {
  seguranca: {
    fixedIncomeAnnualRate: 0.1,
  },
}

// --- Helpers (verbatim de calculators.ts) ---

export function computeMonthsToGoal(goal: number, monthly: number, monthlyRate: number) {
  if (monthlyRate <= 0) {
    if (monthly <= 0) return 9999
    return Math.ceil(goal / monthly)
  }
  // n = log((FV*r/PMT) + 1) / log(1+r)
  const num = (goal * monthlyRate) / monthly + 1
  if (num <= 0) return 9999
  const n = Math.log(num) / Math.log(1 + monthlyRate)
  return Math.ceil(n)
}

function computeProjectionTotals(monthly: number, months: number, monthlyRate: number) {
  let balance = 0
  let totalInvested = 0
  for (let i = 0; i < months; i++) {
    balance = balance * (1 + monthlyRate) + monthly
    totalInvested += monthly
  }
  return { finalValue: balance, totalInvested }
}

function buildProjectionChart(months: number, monthly: number, rate: number): PlanningChartPoint[] {
  const data: PlanningChartPoint[] = []
  let balance = 0
  const now = new Date()

  for (let i = 0; i <= months; i++) {
    if (i > 0) {
      balance = balance * (1 + rate) + monthly
    }

    // Sample points
    if (months > 50 && i % Math.ceil(months / 50) !== 0 && i !== months) continue

    const date = new Date(now)
    date.setMonth(date.getMonth() + i)

    data.push({
      date: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      value: balance,
      timestamp: date.getTime(),
    })
  }
  return data
}

// --- Simulação com dados reais ---
// Desde 09/12/2026 lê a série numa base só (base=cru: fechamento de fato na base
// de ações de hoje, provento na mesma base) e faz a conta do simulador de ações
// (simulateStock), com o provento entrando uma vez só. Antes a série era de
// retorno total até maio de 2026 e a conta somava o provento por cima (TAEE11
// saía 25,9% ao ano onde o certo era ~14%).

async function calculateSingleStockReturn(
  base: string,
  ticker: string,
  initialInvestment: number,
  monthlyInvestment: number,
  periodYears: number,
  reinvestDividends: boolean,
) {
  try {
    const opcoes = { headers: { Accept: 'application/json' }, timeout: MARKET_FETCH_TIMEOUT_MS }
    const [priceRaw, divRaw] = await Promise.all([
      $fetch(`${base}/tickers/${ticker}/prices?mode=full&base=cru`, opcoes),
      // sem proventos, a conta segue só com o preço
      $fetch(`${base}/dividends/${ticker}?base=cru`, opcoes).catch(() => {
        console.warn('Failed to fetch dividends for', ticker)
        return null
      }),
    ])
    const meta = metaDaSerie(priceRaw)
    // resposta sem base=cru (backend antigo): a série é mista e o provento entraria duas vezes
    if (meta.base !== 'cru') return null
    const sim = simulateStock(
      ticker,
      cleanChart(priceRaw),
      divRaw ? cleanDividends(divRaw) : [],
      initialInvestment,
      monthlyInvestment,
      periodYears,
      reinvestDividends,
      { historicoDesde: meta.inicio, eventos: meta.eventos },
    )
    if (!sim) return null
    // evento societário antes de DADO_CRU_DESDE: a série desse papel está errada, ele fica fora (como sem dado)
    if (sim.emRevisao) return null
    // anos que a conta cobriu de fato (o histórico pode ser mais curto que o pedido)
    const anosCobertos = (Date.parse(sim.fim) - Date.parse(sim.inicio)) / (365.25 * 24 * 3600 * 1000)
    return {
      ticker,
      semProventos: divRaw == null,
      totalInvested: sim.totalInvested,
      finalValue: sim.finalValue,
      totalDividends: sim.totalDividends,
      periodYears,
      anosCobertos,
    }
  } catch (error) {
    console.error('Error calculating single stock return:', error)
    return null
  }
}

// Helper for Planning (verbatim: 1000 de base, sem aporte, 5 anos, reinveste)
async function simulateAssetPerformance(
  base: string,
  ticker: string,
  options: { reinvestDividends: boolean; categoryLabel: string },
) {
  try {
    const result = await calculateSingleStockReturn(
      base,
      ticker,
      1000, // Base investment for simulation
      0, // No monthly contribution for pure asset performance check
      5, // 5 years
      options.reinvestDividends,
    )

    if (!result || result.totalInvested <= 0) return null

    const finalValue = result.finalValue
    const initialValue = result.totalInvested

    // CAGR: r = (FV/PV)^(1/n) - 1, com n = os anos que o histórico cobriu (5, ou menos
    // num papel mais novo; abaixo de 1 ano a taxa anualizada não diz nada)
    if (!(result.anosCobertos >= 1)) return null
    const years = Math.min(5, result.anosCobertos)
    const cagr = Math.pow(finalValue / initialValue, 1 / years) - 1
    const monthlyRate = Math.pow(1 + cagr, 1 / 12) - 1

    return {
      ticker,
      semProventos: result.semProventos,
      category: options.categoryLabel,
      cagr,
      monthlyRate,
      periodYears: years,
      totalReturn: (finalValue - initialValue) / initialValue,
      totalDividends: result.totalDividends,
    }
  } catch (e) {
    console.error(`Simulation failed for ${ticker}:`, e)
    return null
  }
}

// --- Calculadora principal (verbatim de calculatePlanning, em duas partes) ---
// Desde 21/10/2026 a conta reage à frase, sem o botão "Calcular": a parte que
// lê a B3 (a carteira da estratégia e o retorno médio dela) roda uma vez por
// estratégia, e o resto, sem rede, a cada mudança na meta ou no aporte.

/** A carteira da estratégia e o retorno mensal médio dela, com os preços e os dividendos da B3. */
export interface PlanningCarteira {
  strategy: PlanningStrategy
  recommendedAssets: PlanningRecommendedAsset[]
  monthlyReturnRate: number
}

export async function analisarCarteira(base: string, strategy: PlanningStrategy): Promise<PlanningCarteira | null> {
  try {
    let recommendedAssets: PlanningRecommendedAsset[] = []
    let monthlyReturnRate = 0

    if (strategy === 'rentabilidade') {
      // Rule: Use fixed high-performance assets for consistency
      // 3 setores distintos: Oil (PRIO3), Mining (VALE3), Industry (WEGE3)
      const selectedTickers = ['PRIO3', 'VALE3', 'WEGE3']

      const performances = await Promise.all(
        selectedTickers.map((t) =>
          simulateAssetPerformance(base, t, { reinvestDividends: true, categoryLabel: 'Ação' }),
        ),
      )

      const valid = performances.filter((p) => p !== null)
      if (valid.length === 0) throw new Error('No data available for selected assets')

      const avgMonthlyRate = valid.reduce((sum, p) => sum + (p?.monthlyRate || 0), 0) / valid.length
      monthlyReturnRate = avgMonthlyRate

      recommendedAssets = valid.map((p) => ({
        ...p!,
        weight: 1 / valid.length,
      }))
    } else {
      // Strategy: Seguranca
      // 1 Energy (TAEE11), 1 Bank (ITUB4), 2 FIIs (HGLG11, VISC11) + Fixed Income
      const selectedStocks = ['TAEE11', 'ITUB4']
      const selectedFiis = ['HGLG11', 'VISC11']

      // Fixed Income (Synthetic)
      const fixedIncomeRate = planningUniverse.seguranca.fixedIncomeAnnualRate
      const fixedIncomeMonthly = Math.pow(1 + fixedIncomeRate, 1 / 12) - 1
      const fixedIncomeAsset: PlanningRecommendedAsset = {
        ticker: 'Renda Fixa',
        category: 'Renda Fixa',
        cagr: fixedIncomeRate,
        monthlyRate: fixedIncomeMonthly,
        periodYears: 5,
        totalReturn: Math.pow(1 + fixedIncomeRate, 5) - 1,
        totalDividends: 0,
        weight: 0.2,
      }

      const stockPerformances = await Promise.all(
        selectedStocks.map((t) =>
          simulateAssetPerformance(base, t, { reinvestDividends: true, categoryLabel: 'Ação Segura' }),
        ),
      )
      const fiiPerformances = await Promise.all(
        selectedFiis.map((t) =>
          simulateAssetPerformance(base, t, { reinvestDividends: true, categoryLabel: 'FII' }),
        ),
      )

      const validStocks = stockPerformances.filter((p) => p !== null)
      const validFiis = fiiPerformances.filter((p) => p !== null)

      const allAssets = [...validStocks, ...validFiis]
      // sem nenhum ativo lido, a "carteira" seria só a renda fixa sintética: melhor dizer que falhou
      if (allAssets.length === 0) throw new Error('No data available for selected assets')

      // Average rate including Fixed Income
      const totalParts = allAssets.length + 1

      let sumRates = fixedIncomeMonthly
      allAssets.forEach((a) => (sumRates += a?.monthlyRate || 0))

      monthlyReturnRate = sumRates / totalParts

      recommendedAssets = [
        fixedIncomeAsset,
        ...allAssets.map((a) => ({ ...a!, weight: 1 / totalParts })),
      ]

      // Adjust RF weight in the list
      recommendedAssets[0]!.weight = 1 / totalParts
    }

    return { strategy, recommendedAssets, monthlyReturnRate }
  } catch (error) {
    console.error('Planning calculation error:', error)
    return null
  }
}

/** O resto da conta, sem rede: o tempo até a meta, os totais, os últimos 5 anos e o gráfico. */
export function projetarPlanejamento(goalValue: number, monthlyContribution: number, carteira: PlanningCarteira): PlanningResult {
  const { strategy, recommendedAssets, monthlyReturnRate } = carteira
  const analysisYears = 5
  const monthsToGoal = computeMonthsToGoal(goalValue, monthlyContribution, monthlyReturnRate)
  const totals = computeProjectionTotals(monthlyContribution, monthsToGoal, monthlyReturnRate)

  const periodMonths = Math.max(Math.round(analysisYears * 12), 1)
  const historicalTotals = computeProjectionTotals(monthlyContribution, periodMonths, monthlyReturnRate)

  const targetDate = new Date()
  targetDate.setMonth(targetDate.getMonth() + monthsToGoal)

  return {
    strategy,
    goalValue,
    monthlyContribution,
    monthsToGoal,
    targetDateLabel: targetDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
    totalInvestedUntilGoal: totals.totalInvested,
    estimatedFinalValue: totals.finalValue,
    estimatedProfit: totals.finalValue - totals.totalInvested,
    monthlyReturnRate,
    recommendedAssets,
    historicalFinalValue: historicalTotals.finalValue,
    historicalInvested: historicalTotals.totalInvested,
    historicalProfit: historicalTotals.finalValue - historicalTotals.totalInvested,
    historicalYears: analysisYears,
    chartData: buildProjectionChart(monthsToGoal, monthlyContribution, monthlyReturnRate),
  }
}

/** '18 anos e 3 meses' — porte exato do formatTimeLabel do Planning.vue antigo. */
export function formatTimeLabel(months: number) {
  if (months <= 0) return 'menos de 1 mês'
  const years = Math.floor(months / 12)
  const remainingMonths = months % 12
  const parts: string[] = []
  if (years > 0) {
    parts.push(`${years} ${years === 1 ? 'ano' : 'anos'}`)
  }
  if (remainingMonths > 0) {
    parts.push(`${remainingMonths} ${remainingMonths === 1 ? 'mês' : 'meses'}`)
  }
  return parts.join(' e ')
}
