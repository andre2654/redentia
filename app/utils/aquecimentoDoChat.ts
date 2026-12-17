/**
 * Uma chamada de aquecimento por abertura do painel, no primeiro texto digitado
 * (auditoria 17/12/2026, #124). A sessão é conferida por quem aquece (useNuChat).
 */
export function criarAquecimento(aquecer: () => void) {
  let feito = false
  return {
    aoAbrir() { feito = false },
    aoDigitar(texto: string) {
      if (feito || !texto) return
      feito = true
      aquecer()
    },
  }
}
