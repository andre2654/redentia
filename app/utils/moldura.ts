/**
 * A moldura nova do site da Aportou (07/12/2026): a lateral creme no
 * computador, o topo fino e a barra de baixo no celular, o bloco azul e a
 * caixa de conversa. O dono aprovou o redesenho do site inteiro no canvas
 * (site-inteiro, "A regra do formato") e mandou levar a tudo.
 *
 * Aqui mora só a regra, sem Vue nem Nuxt (os testes importam direto, com
 * node --test): o menu de cada perfil, quando um item está aceso, o Explorar do
 * celular, a barra por classe do cartão do Patrimônio, a linha do pregão do
 * topo azul e o estado do botão de enviar. O contrato para quem monta página
 * está em docs/aportou/moldura-nova.md.
 */
import { NAV_DO_TOPO } from './topo.ts'
import { agoraEmSP, estadoDoPregao, horaDoFechamento } from './pregao.ts'

/* ——— quem está vendo ——— */

/**
 * - visitante: sem sessão;
 * - carregando: com sessão, e o snapshot da assinatura ainda não chegou (ele
 *   nunca entra no HTML do servidor: a borda cacheia as páginas). A lateral
 *   mostra o esqueleto neutro, sem número nem convite;
 * - conta: entrou e não assina. Nada de carteira aparece, nem de exemplo (veto
 *   do dono, 07/12/2026): vê o convite, como o visitante;
 * - assinante: o cartão do Patrimônio, as conversas e as contas.
 */
export type PerfilDaMoldura = 'visitante' | 'carregando' | 'conta' | 'assinante'

export function perfilDaMoldura(logado: boolean, carregado: boolean, assinante: boolean): PerfilDaMoldura {
  if (!logado) return 'visitante'
  if (!carregado) return 'carregando'
  return assinante ? 'assinante' : 'conta'
}

/* ——— o menu curto ——— */

export type IconeDaMoldura =
  | 'inicio' | 'carteira' | 'teses' | 'calculadoras' | 'rankings' | 'mercado' | 'guias' | 'explorar' | 'whatsapp'

export interface ItemDaMoldura {
  rotulo: string
  to: string
  icone: IconeDaMoldura
  /** os começos de caminho que acendem o item além do próprio `to` */
  tambem?: string[]
}

const INICIO: ItemDaMoldura = { rotulo: 'Início', to: '/', icone: 'inicio' }
// A /avisos é a escolha de por onde os avisos chegam (as mesmas preferências da
// /conta#notificacoes): é da pessoa, não da carteira, e não acende item (como a
// /conta). Antes ela acendia a Carteira até para quem não tem carteira.
const CARTEIRA: ItemDaMoldura = { rotulo: 'Carteira', to: '/carteira', icone: 'carteira', tambem: ['/simulacao'] }
const TESES: ItemDaMoldura = { rotulo: 'Teses', to: '/teses', icone: 'teses', tambem: ['/tese/'] }
const CALCULADORAS: ItemDaMoldura = {
  rotulo: 'Calculadoras', to: '/calculadoras', icone: 'calculadoras',
  tambem: ['/calculadora/', '/quanto-rende', '/planilha', '/imposto-de-renda'],
}
const RANKINGS: ItemDaMoldura = { rotulo: 'Rankings', to: '/rankings', icone: 'rankings', tambem: ['/rankings/', '/ranking/', '/acoes-que-pagam-dividendos', '/acoes-que-pagam-dividendos-mensais'] }
/**
 * "Mercado" não tem página própria (o /mercado saiu em 07/2026). O item leva ao
 * mapa da bolsa por setor e acende em tudo o que é dado de mercado: a página do
 * dia, o ativo, os setores, os proventos, o Tesouro, os fundos e as notícias (no
 * A1Ativo o item aceso na página do ativo é este).
 */
const MERCADO: ItemDaMoldura = {
  rotulo: 'Mercado', to: '/setor', icone: 'mercado',
  tambem: ['/hoje', '/setor/', '/setores', '/asset/', '/dividendos', '/jcp', '/tesouro', '/fiis', '/noticias', '/graficos'],
}
const GUIAS: ItemDaMoldura = { rotulo: 'Guias', to: '/guias', icone: 'guias', tambem: ['/guias/', '/glossario', '/metodologia'] }

/**
 * O menu da lateral. Com sessão: Início, Carteira, Teses, Calculadoras,
 * Rankings, Mercado (ZHomeLogada). Sem sessão: sai a Carteira e entram os Guias
 * no fim (ZHomeVisitante). A decisão é só pela sessão, que o servidor sabe pelo
 * cookie: o snapshot da assinatura não muda o menu (a /carteira de quem não
 * assina é o muro fechado, sem dado).
 */
export function menuDaLateral(logado: boolean): ItemDaMoldura[] {
  return logado
    ? [INICIO, CARTEIRA, TESES, CALCULADORAS, RANKINGS, MERCADO]
    : [INICIO, TESES, CALCULADORAS, RANKINGS, MERCADO, GUIAS]
}

/** O item está aceso nesta rota? O Início só na raiz. */
export function itemAceso(path: string, item: ItemDaMoldura): boolean {
  const p = path.replace(/\/+$/, '') || '/'
  if (item.to === '/') return p === '/'
  if (p === item.to) return true
  return (item.tambem ?? []).some((c) => (c.endsWith('/') ? p.startsWith(c) : p === c || p.startsWith(`${c}/`)))
}

/**
 * O lançador da conversa no canto (ChatCanto, 08/12/2026). O dono: "nessas
 * telas que não são a carteira nem o início o chat fique sempre no canto
 * inferior direito". A regra:
 *  - o Início (`/`) e a Carteira têm a caixa encaixada no azul: sem lançador
 *    (a /dev/carteira-k1 é a carteira de mentira, a mesma regra);
 *  - a /conversa é a conversa em tela cheia e a /busca já é a pergunta;
 *  - onde a pessoa está fazendo outra coisa, nada boia por cima: entrar,
 *    assinar, as preferências da conta (/conta, /avisos) e os textos legais
 *    (termos, privacidade, cookies);
 *  - no resto (rankings, ativo, calculadoras, guias, teses, mercado...), sim.
 * O quiz aberto e a folha de conta aberta também tiram o lançador (isso é
 * estado, não rota: quem olha é o ChatCanto).
 */
export function temLancadorDaConversa(path: string): boolean {
  const p = path.replace(/\/+$/, '') || '/'
  if (p === '/' || p === '/carteira' || p.startsWith('/carteira/') || p === '/dev/carteira-k1') return false
  if (p === '/conversa' || p === '/dev/conversa' || p === '/busca') return false
  if (p === '/login' || p === '/assinar' || p.startsWith('/assinar/')) return false
  if (p === '/conta' || p.startsWith('/conta/') || p === '/avisos') return false
  // o link de conexão do WhatsApp: uma ação só (a página nem usa o layout; isto é a guarda da regra)
  if (p.startsWith('/conectar/') || p === '/dev/conectar') return false
  return !/^\/institucional\/(terms|privacy|cookies)$/.test(p)
}

/* ——— o celular ——— */

export const ROTA_DO_EXPLORAR = '#explorar'

/**
 * A barra de baixo (ZHomeLogada_cel): Início, Carteira, Explorar, WhatsApp.
 * Sem sessão não há Carteira: entram as Calculadoras, a porta que mais traz
 * gente (73% dos cliques do Google ficam em duas calculadoras). O WhatsApp é um
 * link externo; o Explorar abre a folha (não é rota).
 */
export function barraDoCelular(logado: boolean): ItemDaMoldura[] {
  const explorar: ItemDaMoldura = { rotulo: 'Explorar', to: ROTA_DO_EXPLORAR, icone: 'explorar' }
  const whatsapp: ItemDaMoldura = { rotulo: 'WhatsApp', to: 'whatsapp', icone: 'whatsapp' }
  return logado ? [INICIO, CARTEIRA, explorar, whatsapp] : [INICIO, CALCULADORAS, explorar, whatsapp]
}

export interface GrupoDoExplorar {
  titulo: string
  itens: { rotulo: string; to: string; desc?: string; tag?: string }[]
}

/**
 * A folha do Explorar no celular: o menu curto que a barra não mostra e, em
 * seguida, o que morava nos menus Ferramentas (14 itens) e Informações (6) do
 * header antigo. Nenhuma página fica sem caminho: os grupos saem da mesma lista
 * do topo (utils/topo.ts), filtrada por sessão como antes.
 */
export function gruposDoExplorar(logado: boolean): GrupoDoExplorar[] {
  const naBarra = new Set(barraDoCelular(logado).map((i) => i.to))
  const principal = menuDaLateral(logado).filter((i) => !naBarra.has(i.to))
  if (!principal.some((i) => i.to === GUIAS.to)) principal.push(GUIAS)
  const grupos: GrupoDoExplorar[] = [{ titulo: 'Na Aportou', itens: principal.map((i) => ({ rotulo: i.rotulo, to: i.to })) }]
  for (const g of NAV_DO_TOPO) {
    if (!g.children) continue
    grupos.push({
      titulo: g.label,
      itens: g.children.filter((c) => !c.authOnly || logado).map((c) => ({ rotulo: c.label, to: c.to, desc: c.desc, tag: c.tag })),
    })
  }
  return grupos
}

/* ——— o cartão do Patrimônio ——— */

/** A classe de cada `asset_class` do /portfolio/today, na ordem e nas cores da carteira (utils/portfolio.ts). */
const CLASSE_DO_ATIVO: Record<string, string> = {
  STOCK: 'Ações', BDR: 'Ações', ETF: 'Ações', REIT: 'FIIs', TREASURY: 'Renda Fixa', FIXED_INCOME: 'Renda Fixa', CRYPTO: 'Cripto',
}
const ORDEM_DAS_CLASSES = ['Ações', 'FIIs', 'Renda Fixa', 'Cripto', 'Outros']
const COR_DA_CLASSE: Record<string, string> = {
  'Ações': 'var(--nu-alloc-stock)', 'FIIs': 'var(--nu-alloc-fii)', 'Renda Fixa': 'var(--nu-alloc-fixed)',
  'Cripto': 'var(--nu-alloc-crypto)', 'Outros': 'var(--nu-alloc-cash)',
}

export interface FatiaDaClasse { classe: string; fracao: number; cor: string }

/**
 * A barra fina do cartão do Patrimônio: quanto cada classe pesa, pelo valor de
 * hoje das posições. Só entra o que tem valor; sem valor nenhum, a barra some
 * (lista vazia), nunca vira uma barra cheia de mentira.
 */
export function barraPorClasse(posicoes: { asset_class?: string | null; value_now?: number | null }[]): FatiaDaClasse[] {
  const soma = new Map<string, number>()
  for (const p of posicoes) {
    const v = typeof p.value_now === 'number' && Number.isFinite(p.value_now) && p.value_now > 0 ? p.value_now : 0
    if (!v) continue
    const c = CLASSE_DO_ATIVO[String(p.asset_class ?? '').toUpperCase()] ?? 'Outros'
    soma.set(c, (soma.get(c) ?? 0) + v)
  }
  const total = [...soma.values()].reduce((a, b) => a + b, 0)
  if (!total) return []
  return ORDEM_DAS_CLASSES.filter((c) => soma.has(c)).map((c) => ({ classe: c, fracao: soma.get(c)! / total, cor: COR_DA_CLASSE[c]! }))
}

const BRL = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "R$ 279.435,59"; com sinal: "+R$ 437,17" / "−R$ 323,40" (o menos tipográfico). */
export function reais(v: number, comSinal = false): string {
  const s = `R$ ${BRL.format(Math.abs(v))}`
  if (!comSinal) return v < 0 ? `−${s}` : s
  return v > 0 ? `+${s}` : v < 0 ? `−${s}` : s
}

/**
 * "+0,16%" / "−0,24%"; o número já vem em porcentagem (0,16 = 0,16%). Sem
 * sinal ("a bolsa caiu 0,24%"), só o módulo.
 */
export function porcento(v: number, casas = 2, comSinal = true): string {
  const n = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(Math.abs(v))
  if (!comSinal) return `${n}%`
  return v > 0 ? `+${n}%` : v < 0 ? `−${n}%` : `${n}%`
}

/**
 * A linha do dia no cartão: "▲ +R$ 437,17 hoje (+0,16%)". Sem o R$ do dia, só a
 * porcentagem; sem os dois, null (o cartão não diz nada sobre o dia).
 */
export function linhaDoDiaNoCartao(valor: number | null | undefined, pct: number | null | undefined): { texto: string; dir: 'up' | 'down' | 'flat' } | null {
  const temV = typeof valor === 'number' && Number.isFinite(valor)
  const temP = typeof pct === 'number' && Number.isFinite(pct)
  if (!temV && !temP) return null
  const base = temV ? valor! : pct!
  const dir = base > 0 ? 'up' : base < 0 ? 'down' : 'flat'
  const seta = dir === 'up' ? '▲ ' : dir === 'down' ? '▼ ' : ''
  if (temV && temP) return { texto: `${seta}${reais(valor!, true)} hoje (${porcento(pct!)})`, dir }
  if (temV) return { texto: `${seta}${reais(valor!, true)} hoje`, dir }
  return { texto: `${seta}${porcento(pct!)} hoje`, dir }
}

/* ——— as contas ——— */

/** As duas letras da bolinha de cada banco: "XP Investimentos" → "xp", "Itaú Unibanco" → "it". */
export function siglaDaInstituicao(nome: string | null | undefined): string {
  const limpo = String(nome ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()
  if (!limpo) return '?'
  const palavra = limpo.split(/[^a-z0-9]+/).find(Boolean) ?? limpo
  return palavra.slice(0, 2)
}

/**
 * "Hoje, 9h12" / "Ontem, 18h40" / "02/12": a última atualização das contas,
 * no relógio de São Paulo. null sem data válida.
 */
export function quandoAtualizaramAsContas(iso: string | null | undefined, now = new Date()): string | null {
  if (!iso) return null
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return null
  const d = new Date(t)
  const dia = agoraEmSP(d).iso
  const hoje = agoraEmSP(now).iso
  const { hora, minuto } = agoraEmSP(d)
  const hm = `${hora}h${String(minuto).padStart(2, '0')}`
  const dias = Math.round((Date.parse(`${hoje}T12:00:00Z`) - Date.parse(`${dia}T12:00:00Z`)) / 86_400_000)
  if (dias <= 0) return `Hoje, ${hm}`
  if (dias === 1) return `Ontem, ${hm}`
  return `${dia.slice(8, 10)}/${dia.slice(5, 7)}`
}

/* ——— a linha de cima do bloco azul ——— */

const DIA_LONGO = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const MES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/**
 * "Sexta, 4 de dezembro. Pregão fechado." (o topo do T5): o dia de São Paulo e
 * em que pé está o pregão. Antes das 10h: "Pregão abre às 10h."; aberto:
 * "Pregão aberto até as 17h." (18h nos dias de horário estendido); sem pregão:
 * "Sem pregão hoje.".
 */
export function linhaDoPregao(now = new Date()): string {
  const { iso, semana } = agoraEmSP(now)
  const dia = Number(iso.slice(8, 10))
  const mes = MES_LONGO[Number(iso.slice(5, 7)) - 1]
  const { estado } = estadoDoPregao(now)
  const fim = estado === 'aberta' ? `Pregão aberto até as ${horaDoFechamento(iso)}h.`
    : estado === 'antes' ? 'Pregão abre às 10h.'
      : estado === 'sem-pregao' ? 'Sem pregão hoje.'
        : 'Pregão fechado.'
  return `${DIA_LONGO[semana]}, ${dia} de ${mes}. ${fim}`
}

/* ——— a linha do dia (NuAzulLinha) ——— */

export interface PontoDaLinha { t: number; v: number }

/**
 * O caminho SVG da linha do dia numa caixa de `largura` × `altura`, com a
 * referência (o zero do dia, a tracejada) em `y` próprio. Devolve o caminho da
 * linha, o da área embaixo dela, o último ponto e a função que leva um ponto
 * (t, v) à caixa. Sem dois pontos, null: não se desenha linha de um ponto só.
 */
export function desenharLinha(
  serie: PontoDaLinha[], largura: number, altura: number, referencia?: number | null, folga = 0.08,
): { linha: string; area: string; ultimo: { x: number; y: number }; xy: (p: PontoDaLinha) => { x: number; y: number }; yRef: number | null } | null {
  const pts = serie.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v))
  if (pts.length < 2) return null
  const t0 = pts[0]!.t
  const t1 = pts[pts.length - 1]!.t
  const vs = pts.map((p) => p.v)
  if (typeof referencia === 'number' && Number.isFinite(referencia)) vs.push(referencia)
  let lo = Math.min(...vs)
  let hi = Math.max(...vs)
  if (hi === lo) { hi += 1; lo -= 1 }
  const pad = (hi - lo) * folga
  lo -= pad; hi += pad
  const xy = (p: PontoDaLinha) => ({
    x: t1 === t0 ? 0 : ((p.t - t0) / (t1 - t0)) * largura,
    y: altura - ((p.v - lo) / (hi - lo)) * altura,
  })
  const r = (n: number) => Math.round(n * 10) / 10
  const coords = pts.map(xy)
  const linha = coords.map((c, i) => `${i ? 'L' : 'M'}${r(c.x)} ${r(c.y)}`).join(' ')
  const ultimo = coords[coords.length - 1]!
  const area = `${linha} L${r(ultimo.x)} ${altura} L${r(coords[0]!.x)} ${altura} Z`
  const yRef = typeof referencia === 'number' && Number.isFinite(referencia) ? xy({ t: t0, v: referencia }).y : null
  return { linha, area, ultimo, xy, yRef }
}

/* ——— a caixa de conversa ——— */

/**
 * O botão da ponta da caixa (T5Conversa): apagado sem texto, aceso com texto e
 * "parar" enquanto a resposta chega. Responder vence: com o painel
 * respondendo, o botão é parar mesmo que haja texto novo no campo.
 */
export function estadoDoEnviar(texto: string, respondendo: boolean): 'apagado' | 'aceso' | 'parar' {
  if (respondendo) return 'parar'
  return texto.trim() ? 'aceso' : 'apagado'
}

/**
 * O que segue para o WhatsApp: o que a pessoa digitou ou, sem texto, o "oi"
 * de sempre (utils/converse.ts, linkDoWhatsapp).
 */
export function mensagemParaOWhatsapp(texto: string): string {
  const t = texto.trim().replace(/\s+/g, ' ')
  return t ? t.slice(0, 500) : 'oi'
}

/**
 * A linha do Ibovespa no azul a partir do pregão minuto a minuto da bolsa do
 * dia (BolsaDoDia.intradia: [minutos desde as 10h, pontos] e o fechamento de
 * antes). O comprimento é a parte do pregão que já passou (.96 da largura é o
 * dia inteiro, como no quadro) e a legenda do fim diz "Fechou às 17h" (ou 18h)
 * quando a série chega ao fechamento; antes disso, "Agora". Sem dois pontos, null.
 */
export function linhaDoIbov(intradia: { data: string; anterior: number; pontos: [number, number][] } | null | undefined): {
  serie: PontoDaLinha[]; referencia: number | null; progresso: number; fim: string
} | null {
  if (!intradia || !Array.isArray(intradia.pontos) || intradia.pontos.length < 2) return null
  const serie = intradia.pontos.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])).map(([t, v]) => ({ t, v }))
  if (serie.length < 2) return null
  const fecha = horaDoFechamento(intradia.data)
  const total = (fecha - 10) * 60
  const ultimo = serie[serie.length - 1]!.t
  const fechou = ultimo >= total - 5
  return {
    serie,
    referencia: Number.isFinite(intradia.anterior) && intradia.anterior > 0 ? intradia.anterior : null,
    progresso: fechou ? 0.96 : Math.max(0.08, Math.min(0.96, (ultimo / total) * 0.96)),
    fim: fechou ? `Fechou às ${fecha}h` : 'Agora',
  }
}

/** "170.285 pontos" (sem casas, milhar com ponto). */
export function pontosDoIndice(v: number): string {
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(Math.round(v))} pontos`
}
