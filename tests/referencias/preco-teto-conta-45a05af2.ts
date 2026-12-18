/**
 * REFERÊNCIA SÓ DE TESTE: a conta da Preço Teto geral publicada (45a05af2,
 * `app/pages/calculadora/preco-teto/index.vue`, `seedFromBackend` + `round2`),
 * copiada literalmente e tirada da página só no que era estado (refs, ids de
 * requisição, sliders): as mesmas expressões, na mesma ordem. Não é usada pelo
 * produto. `sectorPE` é o que `fetchSectorPE` devolvia (falha → null).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const round2 = (n: number) => Math.round(n * 100) / 100

export function contaPublicada(overview: any, quote: any, dividends: any, sectorPE: number | null, agora: number) {
  const tela = { price: 0, lpa: 0, vpa: 0, dividend: 0, sectorPL: 0, sectorPlConta: false, estimado: false, data: null as string | null,
    max: { price: 150, lpa: 20, vpa: 60, dividend: 10, pl: 30 } }
  const expandMax = (k: keyof typeof tela.max, value: number) => {
    if (value > tela.max[k] * 0.8) tela.max[k] = Math.ceil((value * 1.5) / 10) * 10
  }
  const stats = overview?.data?.key_statistics ?? {}
  const valuation = overview?.data?.scrape_extras?.valuation ?? {}

  const px = Number(quote?.data?.market_price) || Number(valuation.price) || 0
  const eps = Number(stats.trailing_eps) || Number(valuation.earnings_per_share) || 0
  const bvps = Number(stats.book_value) || Number(valuation.book_value_per_share) || 0
  const dyPct = Number(stats.dividend_yield) || Number(valuation.dividend_yield) || 0

  let annualDividend = 0
  const divList = Array.isArray(dividends?.data) ? dividends.data : []
  const oneYearMs = 365 * 24 * 60 * 60 * 1000
  for (const d of divList) {
    const pd = d?.payment_date ? new Date(d.payment_date).getTime() : NaN
    if (Number.isFinite(pd) && pd <= agora && agora - pd <= oneYearMs) annualDividend += parseFloat(d?.rate) || 0
  }
  const porYield = !annualDividend && dyPct > 0 && px > 0
  if (porYield) annualDividend = (dyPct / 100) * px

  if (!(px > 0 && Number.isFinite(px))) return null // throw new Error('Sem cotação') → indisponível
  const dia = String(quote?.data?.price_date ?? '').slice(0, 10)
  tela.data = Number(quote?.data?.market_price) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : null
  tela.estimado = porYield
  if (px > 0) { expandMax('price', px); tela.price = round2(px) }
  if (eps > 0) { expandMax('lpa', eps); tela.lpa = round2(eps) }
  if (bvps > 0) { expandMax('vpa', bvps); tela.vpa = round2(bvps) }
  if (annualDividend > 0) { expandMax('dividend', annualDividend); tela.dividend = round2(annualDividend) }
  if (sectorPE != null && sectorPE > 0) {
    expandMax('pl', sectorPE)
    tela.sectorPL = round2(sectorPE)
    tela.sectorPlConta = true
  }
  return tela
}
