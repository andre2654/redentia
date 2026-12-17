/**
 * Folhas de estilo que a hidratação espera (auditoria 17/12/2026, N2; revisão da
 * leva 1, R-M3): SÓ as que o servidor marcou com `data-espera` (as que trazem
 * regras podadas do CSS embutido desta resposta), e só enquanto ainda estão
 * chegando. Estado lido do próprio elemento, sem Resource Timing (que não grava
 * erro de rede e tem buffer limitado): `css-sem-bloquear` põe `media="print"`,
 * troca para `all` no `onload` e marca `data-falhou` no `onerror`.
 */
export interface FolhaMarcada {
  media: string
  dataset: DOMStringMap
  addEventListener: HTMLLinkElement['addEventListener']
}

/** As folhas marcadas que ainda não carregaram nem falharam. */
export function folhasPendentes(doc: Pick<Document, 'querySelectorAll'>): HTMLLinkElement[] {
  return [...doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][data-espera]')]
    .filter(l => l.media === 'print' && l.dataset.falhou == null)
}

/** Teto padrão da espera (ms). Configurável: runtimeConfig.public.cssEsperaMs (NUXT_PUBLIC_CSS_ESPERA_MS). */
export const TETO_DA_ESPERA_MS = 3_000

/** Resolve quando todas carregaram ou falharam (falha não segura ninguém), ou no teto. */
export function esperarFolhas(links: FolhaMarcada[], tetoMs = TETO_DA_ESPERA_MS): Promise<void> {
  const todas = Promise.all(links.map(l => new Promise<void>((pronto) => {
    if (l.media !== 'print' || l.dataset.falhou != null) return pronto()
    l.addEventListener('load', () => pronto(), { once: true })
    l.addEventListener('error', () => pronto(), { once: true })
  })))
  let teto: ReturnType<typeof setTimeout> | undefined
  return Promise.race([todas, new Promise<void>((pronto) => { teto = setTimeout(pronto, tetoMs) })])
    .then(() => { clearTimeout(teto) })
}
