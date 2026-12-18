/**
 * Primeira abertura dos componentes preguiçosos (auditoria 17/12/2026, #17):
 * cadastro, quiz da assinatura, painel do chat e a janelinha de espiar viraram
 * `Lazy*` e a 1ª abertura ficou +220–280 ms mais lenta (o chunk só começava a
 * baixar no clique). Aqui, a regra pura de QUAL chunk um gesto de intenção
 * (ponteiro em cima, toque começando, foco) sobre um elemento anuncia. O
 * download é o mesmo do clique, só adiantado; nada abre sem o clique.
 */
export type PecaPreguicosa = 'espiar' | 'quiz' | 'chat' | 'cadastro'

/** o mínimo de Element que a regra usa (teste sem DOM) */
export interface ElementoDaIntencao {
  closest(seletor: string): ElementoDaIntencao | null
  getAttribute(nome: string): string | null
  textContent: string | null
}

/** Botões e links que abrem a folha de cadastro para quem não entrou (texto do próprio gatilho). */
const TEXTO_DO_CADASTRO = /^\s*(seguir|salvar|criar conta|ligar o resumo|conectar carteira)\b/i

export function pecasDaIntencao(alvo: ElementoDaIntencao | null, ctx: { logado: boolean }): PecaPreguicosa[] {
  if (!alvo) return []
  const pecas = new Set<PecaPreguicosa>()
  const marcado = alvo.closest('[data-intencao]')?.getAttribute('data-intencao') ?? ''
  for (const p of marcado.split(/\s+/)) if (p === 'espiar' || p === 'quiz' || p === 'chat' || p === 'cadastro') pecas.add(p)
  const link = alvo.closest('a[href]')
  const href = link?.getAttribute('href') ?? ''
  // a janelinha de espiar (link /asset/X) fica de fora: medido, adiantar o chunk
  // não encurtou a 1ª abertura (o tempo é a leitura do ativo e a montagem) e
  // piorou ~40 ms (registro da leva 2e, item 4). Só com data-intencao="espiar".
  // o quiz da assinatura: os links ?quiz=1 e o "Conectar" da faixa do mercado
  if (/[?&]quiz=1\b/.test(href) || alvo.closest('.nut__conectar')) pecas.add('quiz')
  // a barra do chat abre o painel; para quem não entrou, a pergunta abre o cadastro
  if (alvo.closest('.cba')) {
    pecas.add('chat')
    if (!ctx.logado) pecas.add('cadastro')
  }
  if (!ctx.logado) {
    const gatilho = alvo.closest('button, [role="button"], a[href]')
    if (gatilho && TEXTO_DO_CADASTRO.test(gatilho.textContent ?? '')) pecas.add('cadastro')
  }
  return [...pecas]
}

/** O mínimo de `navigator` que a regra lê (teste sem navegador). */
export interface NavegadorDaConexao {
  connection?: { saveData?: boolean; effectiveType?: string } | null
}

/**
 * Quem pediu para economizar dados (Save-Data) ou está numa conexão lenta não baixa
 * nada adiantado em ocioso (revisão final do front, B1): o chunk desce no gesto ou no
 * clique, como antes do #17.
 */
export function conexaoPedeEconomia(nav: NavegadorDaConexao | undefined): boolean {
  const c = nav?.connection
  if (!c) return false
  return c.saveData === true || /^(slow-2g|2g|3g)$/.test(c.effectiveType ?? '')
}
