/**
 * Folhas de estilo do documento que ainda não chegaram (auditoria 17/12/2026, N2, risco R7):
 * a hidratação espera por elas (plugins/00.css-antes-da-hidratacao.client.ts).
 */
type Terminou = (href: string) => boolean

/** O navegador já terminou de buscar o arquivo (veio, ou falhou com resposta HTTP). */
const pelaMedicao: Terminou = href =>
  typeof performance !== 'undefined' && performance.getEntriesByName(href).some(e => (e as PerformanceResourceTiming).responseEnd > 0)

/** As folhas sem `sheet` cuja busca ainda não terminou. */
export function folhasPendentes(doc: Pick<Document, 'querySelectorAll'>, terminou: Terminou = pelaMedicao): HTMLLinkElement[] {
  return [...doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].filter(l => !l.sheet && !terminou(l.href))
}

/**
 * Resolve quando todas carregaram ou falharam (falha não segura ninguém), ou no
 * teto: um erro de rede que já passou sem evento não pode prender a página.
 */
export function esperarFolhas(links: HTMLLinkElement[], tetoMs = 10_000): Promise<void> {
  const todas = Promise.all(links.map(l => new Promise<void>((pronto) => {
    if (l.sheet) return pronto()
    l.addEventListener('load', () => pronto(), { once: true })
    l.addEventListener('error', () => pronto(), { once: true })
  })))
  let teto: ReturnType<typeof setTimeout> | undefined
  return Promise.race([todas, new Promise<void>((pronto) => { teto = setTimeout(pronto, tetoMs) })])
    .then(() => { clearTimeout(teto) })
}
