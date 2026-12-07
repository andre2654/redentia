/**
 * A ordem e a convivência dos convites (C1Ordem, 07/12/2026): cookies,
 * Converse, recado, resumo, convite na página, folha de conta, muro e quiz.
 * Uma janela por visita; quem chega do Google sem conta só vê a página.
 *
 * Aqui mora a regra, sem Vue nem Nuxt: a tabela de quem vê o quê, as rotas
 * onde nada abre sozinho, a visita guardada no sessionStorage e o rótulo de
 * origem para a medição. O useConvites liga isto ao login e à assinatura. Os
 * testes (tests/convites.test.ts) importam direto.
 */

export type Perfil = 'visitante' | 'conta' | 'assinante'

/** logado com assinatura de estado desconhecido conta como 'assinante' (na dúvida, não vende) */
export function perfilDe(logado: boolean, assina: boolean | null): Perfil {
  if (!logado) return 'visitante'
  return assina === false ? 'conta' : 'assinante'
}

export type Peca = 'cookies' | 'converse' | 'recado' | 'resumo' | 'na-pagina' | 'folha' | 'muro' | 'quiz'

/**
 * - 'sozinho'   abre sem a pessoa pedir (respeitando podeAbrirSozinho)
 * - 'na-pagina' mora dentro do conteúdo, sem cobrir nada
 * - 'no-clique' só quando a pessoa toca no botão
 * - 'nunca'     não aparece para esse perfil
 */
export type Modo = 'sozinho' | 'na-pagina' | 'no-clique' | 'nunca'

/** A tabela do C1Ordem: a peça × quem chegou. */
export const ORDEM: Record<Peca, Record<Perfil, Modo>> = {
  // faixa no fluxo, abaixo do topo; quem tem conta já escolheu
  'cookies': { visitante: 'sozinho', conta: 'nunca', assinante: 'nunca' },
  // uma vez na vida da conta, no Início (ou na carteira, para quem assina)
  'converse': { visitante: 'nunca', conta: 'sozinho', assinante: 'sozinho' },
  // a faixa abre o recado no toque; a janela, só para quem tem conta
  'recado': { visitante: 'no-clique', conta: 'sozinho', assinante: 'sozinho' },
  // "Receber às 7h30": nunca abre sozinho
  'resumo': { visitante: 'nunca', conta: 'no-clique', assinante: 'no-clique' },
  // sem venda para quem assina
  'na-pagina': { visitante: 'na-pagina', conta: 'na-pagina', assinante: 'nunca' },
  // a folha de conta: quem já tem conta não precisa dela
  'folha': { visitante: 'no-clique', conta: 'nunca', assinante: 'nunca' },
  // na carteira e na pergunta sobre a própria carteira
  'muro': { visitante: 'nunca', conta: 'no-clique', assinante: 'nunca' },
  // tela cheia, só pelo botão do teste (do muro ou do Início)
  'quiz': { visitante: 'nunca', conta: 'no-clique', assinante: 'nunca' },
}

/** O caminho sem query, hash e barra final, em minúsculas. */
function caminhoLimpo(caminho: string): string {
  const sem = (caminho || '/').split(/[?#]/)[0]!.toLowerCase()
  return sem.length > 1 ? sem.replace(/\/+$/, '') || '/' : '/'
}

/** Prefixos onde nada abre sozinho: quem veio ler a conta, o ranking ou o guia, lê em paz. */
const PREFIXOS_SEM_JANELA = ['/calculadora', '/ranking', '/dividendos', '/asset/', '/guias', '/setor', '/tesouro']

/** rotas onde NADA abre sozinho: /calculadora*, /calculadoras, /ranking*, /rankings, /dividendos*, /asset/*, /guias*, /setor*, /setores*, /tesouro*, /assinar */
export function rotaSemJanela(caminho: string): boolean {
  const c = caminhoLimpo(caminho)
  if (c === '/assinar' || c.startsWith('/assinar/')) return true
  return PREFIXOS_SEM_JANELA.some((p) => c.startsWith(p))
}

/* ————— a visita (sessionStorage: dura a aba) ————— */

export interface Visita { janela: Peca | null; contaNasceu: boolean }

export const CHAVE_VISITA = 'nu:visita-convites' // sessionStorage: dura a visita (a aba)

const PECAS = Object.keys(ORDEM) as Peca[]
const VISITA_VAZIA: Visita = { janela: null, contaNasceu: false }

export function lerVisita(s: Pick<Storage, 'getItem'> | null): Visita {
  if (!s) return { ...VISITA_VAZIA }
  try {
    const cru = s.getItem(CHAVE_VISITA)
    if (!cru) return { ...VISITA_VAZIA }
    const v = JSON.parse(cru) as Partial<Visita> | null
    return {
      janela: v && PECAS.includes(v.janela as Peca) ? (v.janela as Peca) : null,
      contaNasceu: v?.contaNasceu === true,
    }
  }
  catch {
    // sem storage (modo privado) ou JSON estragado: visita nova
    return { ...VISITA_VAZIA }
  }
}

function gravarVisita(s: Pick<Storage, 'getItem' | 'setItem'> | null, v: Visita): void {
  if (!s) return
  try { s.setItem(CHAVE_VISITA, JSON.stringify(v)) }
  catch { /* storage cheio ou bloqueado: a regra vale só na memória desta página */ }
}

export function marcarJanela(s: Pick<Storage, 'getItem' | 'setItem'> | null, peca: Peca): void {
  gravarVisita(s, { ...lerVisita(s), janela: peca })
}

export function marcarContaNasceu(s: Pick<Storage, 'getItem' | 'setItem'> | null): void {
  gravarVisita(s, { ...lerVisita(s), contaNasceu: true })
}

/* ————— quem abre sozinho ————— */

/** O Converse só abre sozinho no Início e na carteira. */
const ROTAS_DO_CONVERSE = ['/', '/carteira']

/**
 * Regras: visitante nunca; no máximo uma janela por visita; nunca em rotaSemJanela; o Converse só em '/' e '/carteira', nunca na visita em que a conta nasceu, e nunca se há recado no ar (o recado passa na frente); `forcado` (ex.: ?converse=1) abre sempre.
 *
 * A visita em que a conta nasceu também segura o recado (C1Ordem, "Nunca":
 * Converse ou recado na visita em que a conta nasceu). `jaViu` é a marca
 * permanente da peça (localStorage de quem chama): uma vez só.
 */
export function podeAbrirSozinho(
  peca: 'converse' | 'recado',
  c: { perfil: Perfil; caminho: string; visita: Visita; jaViu: boolean; recadoNoAr: boolean; forcado?: boolean },
): boolean {
  if (c.forcado) return true
  if (c.perfil === 'visitante') return false
  if (ORDEM[peca][c.perfil] !== 'sozinho') return false
  if (c.jaViu) return false
  if (c.visita.janela !== null) return false
  if (c.visita.contaNasceu) return false
  const caminho = caminhoLimpo(c.caminho)
  if (rotaSemJanela(caminho)) return false
  if (peca === 'recado') return c.recadoNoAr
  if (c.recadoNoAr) return false
  return ROTAS_DO_CONVERSE.includes(caminho)
}

/* ————— medição ————— */

const MAX_ORIGEM = 24

/** rótulo de origem para medição, no máximo 24 caracteres, que separa visitante de quem tem conta (ex.: 'home' vs 'home-conta', 'muro') */
export function origemDoConvite(lugar: string, perfil: Perfil): string {
  const base = (lugar || 'site')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'site'
  const sufixo = perfil === 'visitante' ? '' : '-conta'
  return base.slice(0, MAX_ORIGEM - sufixo.length).replace(/-+$/, '') + sufixo
}
