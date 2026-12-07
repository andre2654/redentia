/**
 * A prévia do ativo marcado na /busca (07/12/2026, quadro Y1Busca). Quatro
 * GETs leves que o site já faz na janelinha de espiar (perfil com a cotação,
 * a série de 12 meses, o overview e os proventos), com cache por ticker de
 * 5 min; a conta é a de utils/buscaPrevia.ts. Só no cliente, só para o ativo
 * marcado (com um respiro de 160 ms: as setas passam por linhas sem pedir).
 * Só o perfil é obrigatório; o resto que falhar some da prévia.
 */
import { montarPrevia, type PreviaDoAtivo } from '~/utils/buscaPrevia'

const VALIDADE_MS = 5 * 60 * 1000
const cache = new Map<string, { em: number; p: Promise<PreviaDoAtivo | null> }>()

async function carregar(ticker: string): Promise<PreviaDoAtivo | null> {
  const base = '/api/backend'
  const perfil = await acaoFetchProfile(base, ticker)
  if (!perfil?.data || isDelistedEnvelope(perfil)) return null
  const [precosR, overviewR, proventosR] = await Promise.allSettled([
    acaoFetchPrices(base, ticker, '12mo'),
    acaoFetchOverview(base, ticker),
    acaoFetchDividends(base, ticker),
  ])
  const ok = <X>(r: PromiseSettledResult<X>): X | null => (r.status === 'fulfilled' ? r.value : null)
  return montarPrevia({
    perfil: { ...perfil.data, ticker },
    precos: ok(precosR)?.data ?? null,
    overview: ok(overviewR)?.data ?? null,
    proventos: ok(proventosR)?.data ?? null,
    hoje: spISODate(),
  })
}

function doCache(ticker: string): Promise<PreviaDoAtivo | null> {
  const c = cache.get(ticker)
  if (c && Date.now() - c.em < VALIDADE_MS) return c.p
  const p = carregar(ticker)
  const entrada = { em: Date.now(), p }
  cache.set(ticker, entrada)
  p.catch(() => { if (cache.get(ticker) === entrada) cache.delete(ticker) })
  return p
}

export type PreviaEstado = 'nada' | 'carregando' | 'pronta' | 'erro'

/** `ticker` é o ativo a mostrar (null: nenhum). */
export function useBuscaPrevia(ticker: Ref<string | null>) {
  const previa = shallowRef<PreviaDoAtivo | null>(null)
  const estado = ref<PreviaEstado>('nada')
  let timer: ReturnType<typeof setTimeout> | null = null
  let seq = 0

  function pedir(t: string | null) {
    if (timer) clearTimeout(timer)
    const meu = ++seq
    if (!t || import.meta.server) { previa.value = null; estado.value = 'nada'; return }
    if (previa.value?.ticker === t && estado.value === 'pronta') return
    estado.value = 'carregando'
    timer = setTimeout(async () => {
      try {
        const v = await doCache(t)
        if (meu !== seq) return
        previa.value = v
        estado.value = v ? 'pronta' : 'erro'
      } catch {
        if (meu !== seq) return
        previa.value = null
        estado.value = 'erro'
      }
    }, 160)
  }

  watch(ticker, pedir, { immediate: true })
  onBeforeUnmount(() => { if (timer) clearTimeout(timer) })

  return { previa, estado }
}
