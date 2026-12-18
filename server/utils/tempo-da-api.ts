/**
 * Tempo das chamadas à API num SSR (auditoria 17/12/2026, #48): soma, máximo e
 * quantidade, no Server-Timing. Só números: nada de URL nem dado de usuário.
 */
export interface TempoDaApi { n: number; soma: number; max: number }

export function registrarChamada(ctx: { tempoDaApi?: TempoDaApi }, ms: number) {
  const t = (ctx.tempoDaApi ??= { n: 0, soma: 0, max: 0 })
  t.n++
  t.soma += ms
  if (ms > t.max) t.max = ms
}

export function serverTimingDaApi(t: TempoDaApi | undefined): string[] {
  if (!t || !t.n) return []
  return [`api;dur=${t.soma.toFixed(1)};desc="${t.n}"`, `api_max;dur=${t.max.toFixed(1)}`]
}
