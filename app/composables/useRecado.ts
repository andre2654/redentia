/**
 * O recado do André (26/10/2026, o dia vermelho depois do 2º turno): o que a
 * janela (NuRecado) e a faixa (NuRecadoFaixa) dividem. A janela abre sozinha
 * uma vez para quem está logado; a faixa fica no topo do site para todo mundo
 * e abre a mesma janela no clique. Os dois somem sozinhos depois de `ate`.
 */
export const RECADO = {
  id: 'dia-vermelho-2026-10-26',
  ate: Date.parse('2026-10-28T23:59:59-03:00'),
  escritoEm: 'Escrito na segunda, 26 de outubro',
}

export function recadoNoAr(agora = Date.now()): boolean {
  return agora <= RECADO.ate
}

/** A marca de "já vi este recado" (localStorage): fechou, não volta. */
export const RECADO_VISTO = `nu:recado:${RECADO.id}`

/**
 * Há recado no ar que a pessoa ainda não viu? É o que segura o Converse
 * (C1Ordem, 07/12/2026: o recado passa na frente). Quem já viu o recado libera
 * o Converse na visita seguinte. No servidor, ou sem localStorage, vale só a data.
 */
export function recadoEsperando(agora = Date.now()): boolean {
  if (!recadoNoAr(agora)) return false
  if (import.meta.server) return true
  try { return !localStorage.getItem(RECADO_VISTO) }
  catch { return true }
}

/** Evento no GA4, com o recado de parâmetro. */
export function eventoRecado(nome: string, params: Record<string, string> = {}) {
  if (import.meta.server) return
  ;(window as any).gtag?.('event', nome, { recado: RECADO.id, ...params })
}

export function useRecado() {
  const aberto = useState<boolean>('nu:recado-aberto', () => false)
  return { aberto }
}
