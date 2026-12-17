import type { PluggyConnection, PluggySyncResult } from '~/types/pluggy'

/**
 * Serviço de Open Finance / Pluggy (portado do Frontend antigo pro cliente do
 * Nu). Fala com o backend Laravel via authFetch (proxy same-origin /api/backend
 * → /api/pluggy/*, Bearer sanctum). O fluxo canônico: connect-token → widget
 * (usePluggyWidget) → registerConnection → sync. Reconectar = mesmo connect-token
 * com item_id + updateItem no widget.
 */
export function usePluggy() {
  const { authFetch } = useApi()

  function getConnectToken(itemId?: string): Promise<string> {
    return getConnectTokenDoAgregador(itemId).then(r => r.accessToken)
  }

  /** O token e o agregador (pluggy | malvo) que abre o widget. */
  function getConnectTokenDoAgregador(itemId?: string): Promise<{ accessToken: string; provider: string }> {
    const q = itemId ? `?item_id=${encodeURIComponent(itemId)}` : ''
    return authFetch<{ accessToken: string; provider?: string }>(`/pluggy/connect-token${q}`)
      .then(r => ({ accessToken: r.accessToken, provider: r.provider ?? 'pluggy' }))
  }

  function listConnections(): Promise<PluggyConnection[]> {
    return authFetch<{ data?: PluggyConnection[]; connections?: PluggyConnection[] }>('/pluggy/connections', { timeout: 12000, retry: 0 }).then((r) => {
      const lista = r?.data ?? r?.connections
      if (!Array.isArray(lista)) throw new Error('Não foi possível conferir as conexões.')
      return lista
    })
  }

  function registerConnection(itemId: string, provider?: string): Promise<{ id: number; status: string }> {
    return authFetch<{ data: { id: number; status: string } }>('/pluggy/connections', {
      method: 'POST',
      body: { item_id: itemId, ...(provider ? { provider } : {}) },
    }).then(r => r.data)
  }

  function syncConnection(id: number): Promise<PluggySyncResult> {
    return authFetch<{ data: PluggySyncResult }>(`/pluggy/connections/${id}/sync`, { method: 'POST' }).then(r => r.data)
  }

  function deleteConnection(id: number): Promise<void> {
    return authFetch(`/pluggy/connections/${id}`, { method: 'DELETE' }).then(() => undefined)
  }

  return { getConnectToken, getConnectTokenDoAgregador, listConnections, registerConnection, syncConnection, deleteConnection }
}
