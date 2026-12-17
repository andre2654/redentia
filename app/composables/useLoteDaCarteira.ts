import { statusHttpDoErro } from '~/utils/assinatura'

// Sempre no cliente e com o token da visita. Uma lista de ações pode revelar
// a carteira da pessoa, mesmo que as cotações de cada ação sejam públicas.
export function useLoteDaCarteira() {
  const { token } = useAuthState()
  return async function lote<T>(grupo: 'pl' | 'mundo' | 'cadeia', tickers: string[], avulsos?: { paises: string[]; fundos: string[] }): Promise<T | null> {
    const sessao = token.value
    if (!sessao || import.meta.server) return null
    try {
      const res = await $fetch<{ data: T }>('/api/backend/me/carteira/ativos', {
        method: 'POST', headers: { Authorization: `Bearer ${sessao}`, Accept: 'application/json' },
        body: { grupo, tickers, ...avulsos }, retry: 0,
      })
      if (token.value !== sessao) throw new Error('Sessão alterada')
      return res?.data ?? null
    } catch (e) {
      // Compatibilidade com o deploy anterior. Não repetir dezenas de
      // requisições em uma falha de rede, indisponibilidade ou falta de acesso.
      if ([404, 405].includes(statusHttpDoErro(e) ?? 0) && token.value === sessao) return null
      throw e
    }
  }
}
