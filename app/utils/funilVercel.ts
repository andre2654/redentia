/**
 * O funil também na Vercel (11/12/2026). O GA4 só conta quem aceitou o aviso
 * de cookies (uns 6% das visitas em 10/12), então o caminho até o checkout
 * ficava quase invisível. A Vercel Web Analytics já roda em toda visita, sem
 * cookie e sem identificar ninguém (plugins/vercel-analytics.client.ts, LGPD
 * art. 7º, IX): os mesmos eventos do funil vão para lá também, pelo
 * `window.va('event', …)` do script dela.
 *
 * Regras:
 *  - só os eventos da lista abaixo (o caminho até o checkout), para não
 *    encher a conta de eventos que ninguém lê;
 *  - no plano Pro cada evento leva no máximo 2 propriedades: vão a origem e
 *    mais uma, na ordem de CHAVES, e só valores simples;
 *  - nada de pessoa: e-mail, CPF, celular, respostas e valores nunca entram
 *    (a lista de chaves é fechada);
 *  - a medição nunca quebra a tela.
 */

export const EVENTOS_DO_FUNIL: ReadonlySet<string> = new Set([
  // o convite dos 2.000 cenários e o da preço teto
  'whatsapp_convite_visto',
  'whatsapp_contato_direto',
  'whatsapp_exemplo',
  'whatsapp_abrir',
  'carteira_perguntar_site',
  'cenarios_convite_view',
  'cenarios_convite_click',
  'preco_teto_convite_view',
  'preco_teto_convite_submit',
  // a conta
  'cadastro_folha_aberta',
  'cadastro_folha_conta',
  'sign_up',
  'login',
  // o quiz da assinatura
  'quiz_aberto',
  'quiz_passo',
  'quiz_resultado',
  'quiz_conta_codigo',
  'quiz_conta_feita',
  'quiz_oferta',
  'quiz_dados_aberto',
  'quiz_dados_sem_aceite',
  'quiz_dados_enviados',
  'quiz_checkout_recusado',
  // o muro e o checkout
  'muro_visto',
  'begin_checkout',
  'assinatura_iniciada',
])

/** As chaves que podem ir, na ordem de preferência para a segunda propriedade. */
const CHAVES = ['nome', 'gesto', 'perfil', 'ticker', 'method', 'situacao', 'canal', 'passo', 'teste', 'nova', 'via'] as const

type Valor = string | number | boolean

function simples(v: unknown): v is Valor {
  return typeof v === 'string' ? v.length > 0 : typeof v === 'number' ? Number.isFinite(v) : typeof v === 'boolean'
}

/** A origem e mais uma propriedade, no máximo; textos cortados em 80 letras. */
export function dadosParaVercel(params: Record<string, unknown> = {}): Record<string, Valor> {
  const dados: Record<string, Valor> = {}
  const corta = (v: Valor): Valor => (typeof v === 'string' ? v.slice(0, 80) : v)
  if (simples(params.origem)) dados.origem = corta(params.origem)
  for (const chave of CHAVES) {
    if (Object.keys(dados).length >= 2) break
    const v = params[chave]
    if (simples(v)) dados[chave] = corta(v)
  }
  return dados
}

type ComVa = { va?: (...p: unknown[]) => void }

/** Manda um evento do funil para a Vercel. Devolve se mandou. */
export function medirNaVercel(nome: string, params: Record<string, unknown> = {}, alvo?: ComVa): boolean {
  if (!EVENTOS_DO_FUNIL.has(nome)) return false
  const w = alvo ?? (typeof window === 'undefined' ? undefined : (window as unknown as ComVa))
  if (typeof w?.va !== 'function') return false
  try {
    const data = dadosParaVercel(params)
    w.va('event', Object.keys(data).length ? { name: nome, data } : { name: nome })
    return true
  }
  catch {
    return false
  }
}
