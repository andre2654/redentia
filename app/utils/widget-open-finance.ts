/**
 * O widget de Open Finance do agregador da conexão (16/11/2026): a Malvo
 * (as conexões novas, script hospedado `malvo.io/widget.js`) ou a Pluggy (as
 * antigas, SDK npm). O backend diz qual no connect-token (`provider`).
 */
export type Agregador = 'pluggy' | 'malvo'

export interface ItemDoWidget { id: string; status?: string }

export interface AbrirWidget {
  connectToken: string
  provider?: string | null
  /** só Pluggy: reconexão de um item */
  updateItem?: string
  /** só Pluggy: restringe a instituições */
  connectorIds?: number[]
  onSuccess: (item: ItemDoWidget) => void | Promise<void>
  onError?: (error: unknown) => void
  onClose?: () => void
}

export function agregadorDe(p: unknown): Agregador {
  return p === 'malvo' ? 'malvo' : 'pluggy'
}

export const SCRIPT_DA_MALVO = 'https://malvo.io/widget.js'

let scriptDaMalvo: Promise<void> | null = null

// Só depois de a pessoa apontar para o botão ou focá-lo. A Malvo não
// executa antes do clique e nenhum dado do link vai no endereço ou Referer.
export function prepararWidgetOpenFinance(provider: string) {
  if (typeof window === 'undefined') return
  if (provider === 'pluggy') {
    void import('pluggy-connect-sdk').catch(() => {})
    return
  }
  if (provider !== 'malvo' || (window as any).MalvoConnect || scriptDaMalvo) return
  if (document.querySelector('link[data-malvo]')) return
  const link = document.createElement('link')
  link.dataset.malvo = '1'
  link.rel = 'preload'
  link.as = 'script'
  link.referrerPolicy = 'no-referrer'
  link.href = SCRIPT_DA_MALVO
  link.onerror = () => link.remove()
  document.head.appendChild(link)
}

function carregarMalvo(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('ssr'))
  if ((window as any).MalvoConnect) return Promise.resolve()
  scriptDaMalvo ??= new Promise<void>((ok, falha) => {
    const s = document.createElement('script')
    s.referrerPolicy = 'no-referrer'
    s.src = SCRIPT_DA_MALVO
    s.async = true
    s.onload = () => ok()
    s.onerror = () => { scriptDaMalvo = null; falha(new Error('malvo_script')) }
    document.head.appendChild(s)
  })
  return scriptDaMalvo
}

export async function abrirWidgetOpenFinance(o: AbrirWidget): Promise<void> {
  const sucesso = ({ item }: { item: ItemDoWidget }) => o.onSuccess(item)
  if (agregadorDe(o.provider) === 'malvo') {
    await carregarMalvo()
    ;(window as any).MalvoConnect.init({
      connectToken: o.connectToken,
      onSuccess: sucesso,
      onError: (e: unknown) => o.onError?.(e),
      onClose: () => o.onClose?.(),
    })
    return
  }
  const mod = await import('pluggy-connect-sdk') as Record<string, any>
  const PluggyConnect = mod.PluggyConnect ?? mod.default?.PluggyConnect ?? mod.default
  if (!PluggyConnect) throw new Error('sdk_export')
  new PluggyConnect({
    connectToken: o.connectToken,
    includeSandbox: false,
    ...(o.updateItem ? { updateItem: o.updateItem } : {}),
    ...(o.connectorIds?.length ? { connectorIds: o.connectorIds } : {}),
    onSuccess: sucesso,
    onError: (e: unknown) => o.onError?.(e),
    onClose: () => o.onClose?.(),
  }).init()
}

export const FRASE_SEM_CONEXAO = 'Não conseguimos abrir a conexão segura agora. Verifique sua internet e tente de novo em instantes.'

/** O `code` que o backend manda no corpo do erro (o `data` do $fetch). */
export function codigoDoErro(err: unknown): string | null {
  const code = (err as { data?: { code?: unknown } } | null)?.data?.code
  return typeof code === 'string' ? code : null
}

/**
 * A frase para quem clicou em conectar e o widget não abriu. Quando o agregador recusou o token
 * (03/12/2026: créditos da Malvo zerados), o problema é nosso, não da internet da pessoa, e o
 * backend manda a frase certa.
 */
export function mensagemDaFalhaAoAbrir(err: unknown): string {
  if (codigoDoErro(err) === 'open_finance_indisponivel') {
    const m = (err as { data?: { message?: unknown } }).data?.message
    if (typeof m === 'string' && m.trim()) return m
    return 'A conexão com os bancos está com problema do nosso lado, não no seu. Já fomos avisados. Tente de novo mais tarde.'
  }
  return FRASE_SEM_CONEXAO
}

/**
 * A frase de uma ação que falhou em /conta (conectar, reconectar, atualizar, desconectar). Quando o
 * backend escreve para a pessoa, manda um `code` junto; sem ele a mensagem é da máquina ("[POST] …
 * 500 Internal Server Error"), e a tela mostra a frase de quem chamou (21/12/2026).
 */
export function fraseDaFalha(err: unknown, reserva: string): string {
  const m = (err as { data?: { message?: unknown } } | null)?.data?.message
  return codigoDoErro(err) && typeof m === 'string' && m.trim() ? m : reserva
}
