/**
 * Os dados do Início novo (07/12/2026) que não moram em outro composable. A
 * conta de cada um está em utils/inicio.ts (testada sem Nuxt).
 *
 *  - useProventosDaSemana: "Quem paga esta semana", do /dividends/upcoming
 *    (público). Sai no HTML do servidor: é texto que o Google lê.
 *  - useProventosAReceber: o cartão "Proventos" de quem assina, a agenda
 *    anunciada × a quantidade de cada posição (/portfolio). Só no cliente,
 *    depois de montar: nada da carteira entra no HTML do servidor.
 */
import { spISODate } from '~/utils/format'
import { proventosAReceber, proventosDaSemana, type DiaDaAgendaApi, type ProventosAReceber, type ProventosDaSemana } from '~/utils/inicio'

function bases() {
  const config = useRuntimeConfig()
  const servidor = (config.backendDirectBase as string) || 'https://redentia-api.saraivada.com/api'
  return import.meta.server ? servidor : '/api/backend'
}

export async function useProventosDaSemana() {
  const { data } = await useAsyncData<ProventosDaSemana | null>('inicio:proventos-semana', async () => {
    try {
      // a janela vai de hoje até a sexta (no fim de semana, a semana que vem): 9 dias cobrem os dois casos
      const r = await $fetch<{ data?: DiaDaAgendaApi[] }>(`${bases()}/dividends/upcoming?days=9&limit=500`, { headers: { Accept: 'application/json' }, timeout: 12_000 })
      return proventosDaSemana(r?.data ?? null, spISODate())
    } catch {
      return null
    }
  })
  return data
}

/** 'fechado' antes de pedir; 'pronto' com resposta (o valor pode ser null: nada anunciado); 'erro' sem resposta */
export function useProventosAReceber() {
  const { token } = useAuthState()
  const estado = useState<'fechado' | 'carregando' | 'pronto' | 'erro'>('inicio:a-receber-estado', () => 'fechado')
  const valor = useState<ProventosAReceber | null>('inicio:a-receber', () => null)

  async function carregar() {
    if (!import.meta.client || !token.value || estado.value === 'carregando' || estado.value === 'pronto') return
    estado.value = 'carregando'
    const t = token.value
    try {
      const [carteira, agenda] = await Promise.all([
        $fetch<{ positions?: { ticker: string; quantity: number }[] }>('/api/backend/portfolio', { headers: { Accept: 'application/json', Authorization: `Bearer ${t}` } }),
        $fetch<{ data?: DiaDaAgendaApi[] }>('/api/backend/dividends/upcoming?days=180&limit=500', { headers: { Accept: 'application/json' } }),
      ])
      if (token.value !== t) return
      valor.value = proventosAReceber(agenda?.data ?? null, carteira?.positions ?? null, spISODate())
      estado.value = 'pronto'
    } catch {
      estado.value = 'erro'
    }
  }

  return { estado, valor, carregar }
}
