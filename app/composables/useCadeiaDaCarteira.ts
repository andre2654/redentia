import { useLoteDaCarteira } from './useLoteDaCarteira'
// A carteira agrupa por empresa e limita a análise às doze maiores.
// Em servidor anterior, ainda há a consulta individual com cache por ativo.
import type { SupplyChainApi } from '~/types/acao'
import { cadeiaDaCarteira, tickersDaCadeia, type PosicaoDaCadeia } from '~/utils/cadeiaDaCarteira'

const VALIDADE_MS = 5 * 60 * 1000
const cache = new Map<string, { em: number; p: Promise<SupplyChainApi | null> }>()

function statusDe(e: unknown): number | null {
  const err = e as { statusCode?: number; status?: number; response?: { status?: number } } | null
  return err?.statusCode ?? err?.status ?? err?.response?.status ?? null
}

function doCache(ticker: string): Promise<SupplyChainApi | null> {
  const c = cache.get(ticker)
  if (c && Date.now() - c.em < VALIDADE_MS) return c.p
  const entrada = { em: Date.now(), p: Promise.resolve<SupplyChainApi | null>(null) }
  entrada.p = acaoFetchSupplyChain('/api/backend', ticker).catch((e) => {
    if (statusDe(e) !== 404 && cache.get(ticker) === entrada) cache.delete(ticker)
    return null
  })
  cache.set(ticker, entrada)
  return entrada.p
}

export function useCadeiaDaCarteira(posicoes: MaybeRefOrGetter<PosicaoDaCadeia[]>) {
  const lote = useLoteDaCarteira()
  const respostas = shallowRef<Record<string, SupplyChainApi | null>>({})
  /** até a primeira resposta completa: o esqueleto */
  const pendente = ref(true)
  let seq = 0

  async function carregar() {
    const meu = ++seq
    const tickers = tickersDaCadeia(toValue(posicoes) ?? [])
    if (!tickers.length) { respostas.value = {}; pendente.value = false; return }
    pendente.value = true
    const grupo = await lote<Record<string, SupplyChainApi | null>>('cadeia', tickers).catch(() => ({} as Record<string, SupplyChainApi | null>))
    if (meu !== seq) return
    const r = grupo ? tickers.map(t => grupo[t]) : await Promise.all(tickers.map(doCache))
    if (meu !== seq) return
    respostas.value = Object.fromEntries(tickers.map((t, i) => [t, r[i] ?? null]))
    pendente.value = false
  }

  const vm = computed(() => cadeiaDaCarteira(toValue(posicoes) ?? [], respostas.value))

  onMounted(() => {
    void carregar()
    watch(() => tickersDaCadeia(toValue(posicoes) ?? []).join('|'), () => void carregar())
  })

  return { vm, pendente, carregar }
}
