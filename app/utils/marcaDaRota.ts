/**
 * A marca `aportou:rota` (auditoria 17/12/2026, #8): só nas navegações no
 * navegador. A primeira rota (a do SSR) não ganha marca: quem mede a partir dela
 * começa em `performance.timeOrigin` (0), incluindo SSR, rede e hidratação.
 */
export function marcarRota(hidratando: boolean, perf: Pick<Performance, 'clearMarks' | 'mark'> = performance) {
  if (hidratando) return
  perf.clearMarks('aportou:rota')
  perf.mark('aportou:rota')
}

/** Início da medida de uma tela: a marca da navegação interna, ou 0 (o início da navegação do documento). */
export function inicioDaRota(perf: Pick<Performance, 'getEntriesByName'> = performance): number {
  return perf.getEntriesByName('aportou:rota').at(-1)?.startTime ?? 0
}
