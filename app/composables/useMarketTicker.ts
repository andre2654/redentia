/**
 * Faixa "Mercado agora" (presente em todas as telas dos designs).
 * Começa VAZIA (skeleton), hidrata com dado real no client e, se nada real
 * chegar, a faixa simplesmente não é desenhada.
 *
 * O padrão anterior (herdado do Atlas) trazia um SEED com as cotações do
 * design — IBOV 131.480, dólar R$ 5,42, CDI 10,75% a.a. — e degradava pra ele
 * em qualquer falha. Como o `finally` zerava o loading SEMPRE, API fora do ar
 * significava a faixa exibindo esses números em todas as páginas do site, com
 * o rodapé afirmando "B3 · dados com atraso de 15 min". Não é mock de
 * protótipo: é número errado com carimbo de fonte, degradando em silêncio.
 * Regra da casa: sem dado, sem número — a faixa some (2026-08-29).
 *
 * Fontes: GET /market/snapshot (IBOV/IFIX/macro) · GET /tickers/PETR4 (Laravel,
 * MESMA rota das páginas de ativo — o snapshot do chat ficava stale) ·
 * GET /crypto/btc (Bitcoin).
 */
export interface TickerItem {
  n: string          // nome curto (IBOV, Dólar…)
  v: string          // valor formatado pt-BR
  pct: string | null // variação formatada ('+0,45%') — null = sem variação (CDI)
  dir: 'up' | 'down' | 'flat'
}

const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function pctFmt(x: unknown): { pct: string | null; dir: TickerItem['dir'] } {
  const n = Number(x)
  if (!Number.isFinite(n)) return { pct: null, dir: 'flat' }
  const sign = n > 0 ? '+' : ''
  return { pct: `${sign}${nf2.format(n)}%`, dir: n > 0 ? 'up' : n < 0 ? 'down' : 'flat' }
}

let emCurso: Promise<void> | null = null

export function useMarketTicker(ativo?: Readonly<Ref<boolean>>) {
  const items = useState<TickerItem[]>('nu:ticker', () => [])
  const loaded = useState<boolean>('nu:ticker-loaded', () => false)
  // loading = ainda não tentou hidratar (SSR + antes do fetch). A faixa mostra
  // skeleton nesse intervalo; vira false no fim do hydrate, com dado ou sem.
  const loading = useState<boolean>('nu:ticker-loading', () => true)
  // a data do IBOV que a API devolveu (as_of_date): o topo diz "Fechamento de
  // sexta, 30/10" com ela, e nunca chuta a data quando ela não vem
  const asOf = useState<string | null>('nu:ticker-asof', () => null)
  const { publicFetch } = useApi()

  async function hydrate() {
    if (loaded.value) { loading.value = false; return }
    // o header (menu) e a régua usam o mesmo estado: uma busca só por carga
    if (emCurso) return emCurso
    emCurso = buscar().finally(() => { emCurso = null })
    return emCurso
  }

  async function buscar() {
    try {
      const [snap, petrQ, btc] = await Promise.all([
        publicFetch<any>('/market/snapshot?scope=ibov').catch(() => null),
        publicFetch<any>('/tickers/PETR4').catch(() => null),
        publicFetch<any>('/crypto/btc').catch(() => null),
      ])

      const next: TickerItem[] = []
      const ibov = snap?.indices_br?.IBOV
      const ifix = snap?.indices_br?.IFIX
      asOf.value = typeof ibov?.as_of_date === 'string' ? ibov.as_of_date : null
      // pontos truncados, como a IA escreve (167.921,8 → 167.921), e não arredondados
      if (ibov?.value != null) next.push({ n: 'IBOV', v: nf0.format(Math.trunc(ibov.value)), ...pctFmt(ibov.change_pct) })
      if (ifix?.value != null) next.push({ n: 'IFIX', v: nf0.format(ifix.value), ...pctFmt(ifix.change_pct) })
      const usd = snap?.macro?.usd_brl
      // o macro do snapshot traz a variação do dólar como delta_pct (PTAX contra
      // a PTAX anterior), não change_pct: sem o fallback a faixa nunca a mostrava
      if (usd?.value != null) next.push({ n: 'Dólar', v: `R$ ${nf2.format(usd.value)}`, ...pctFmt(usd.change_pct ?? usd.delta_pct) })
      const petr = petrQ?.data
      if (petr?.market_price != null) next.push({ n: 'PETR4', v: `R$ ${nf2.format(petr.market_price)}`, ...pctFmt(petr.change_percent) })
      const btcData = btc?.data ?? btc
      if (btcData?.price_brl != null) next.push({ n: 'Bitcoin', v: `R$ ${nf0.format(btcData.price_brl)}`, ...pctFmt(btcData.change_24h_pct ?? btcData.change_24h) })
      // GOTCHA (verificado em prod 2026-07-11, PR7): macro.cdi vem em % AO DIA
      // (label '% a.d.') — sem anualizar, a faixa mostrava 'CDI 0,05% a.a.'.
      const cdiA = cdiAnnualPct(snap?.macro?.cdi)
      if (cdiA != null) next.push({ n: 'CDI', v: `${nf2.format(cdiA)}% a.a.`, pct: null, dir: 'flat' })

      // Sem gate de quantidade: entra o que veio REAL. Duas cotações
      // verdadeiras valem mais que seis inventadas, e nenhuma cotação é um
      // estado legítimo — o componente esconde a faixa quando items fica
      // vazio. `loaded` só trava o retry quando algo de fato chegou.
      items.value = next
      loaded.value = next.length > 0
    } catch {
      // a faixa continua sem quebrar a página: ela some, não mente
      items.value = []
    }
    finally {
      loading.value = false
    }
  }

  onMounted(() => {
    if (ativo) watch(ativo, aberto => { if (aberto) void hydrate() }, { immediate: true })
    else void hydrate()
  })

  return { items, loaded, loading, asOf }
}
