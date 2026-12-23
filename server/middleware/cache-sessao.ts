/**
 * Cache-Control das páginas públicas, decidido POR REQUISIÇÃO (hotfix 29/09/2026).
 *
 * O vazamento: estas rotas mandavam `public, s-maxage=…` pelo routeRules pra
 * TODA resposta, inclusive a renderizada pra quem chega com o cookie de sessão.
 * A borda da Vercel não varia por cookie, então o HTML de um logado (header
 * logado + token no payload) ficava em cache e era servido a anônimos. Sonda
 * em produção: 1ª requisição com cookie → MISS; 2ª e 3ª sem cookie → HIT com o
 * marcador no HTML.
 *
 * A regra agora:
 *  - SEM cookie de sessão → exatamente o valor de antes, rota por rota;
 *  - COM cookie de sessão (`nu:token`, ou o `nu:name` que anda com ele) →
 *    `private, no-store`: nada renderizado pra um logado vai pra borda.
 *
 * Por que aqui e não no routeRules: o preset vercel do Nitro emite
 * `routeRules.headers` como rota ESTÁTICA no .vercel/output/config.json,
 * aplicada na borda e sem olhar o cookie — e ela pode vencer o header que a
 * função manda (achado do verificador do #46). Header decidido por request só
 * existe dentro da função. As rotas que já eram `private, no-store` pros dois
 * casos continuam no nuxt.config.ts.
 *
 * Ordem: este middleware roda antes do render. Quem vem depois ainda manda: o
 * 5xx sai `no-store` + `Retry-After` (server/plugins/error-status-headers.ts)
 * e o 404 sai `no-cache` (error handler do Nitro), como antes.
 *
 * Casamento igual ao do routeRules do Nitro: 'x' é exato e '/x/**' é tudo
 * DEBAIXO de /x/ — não casa a base (a armadilha documentada do '/guias/**').
 */

import { symbolShape } from '../../app/utils/tickerClass.ts'
import { cacheDaPaginaDoDia } from '../utils/cache-da-pagina-do-dia.ts'
import { HOME_NA_BORDA, HOME_PUBLICA, consultaMudaAHome, semCookiesDeSessao } from '../utils/home-na-borda.ts'

const DIA = 'public, s-maxage=86400, stale-while-revalidate=604800'
const HORA = 'public, s-maxage=3600, stale-while-revalidate=86400'
const QUINZE_MIN = 'public, s-maxage=900, stale-while-revalidate=3600'
const DEZ_MIN = 'public, s-maxage=600, stale-while-revalidate=3600'
const CINCO_MIN = 'public, s-maxage=300, stale-while-revalidate=600'

/** Rotas exatas (o hub sem o '/**'). */
const EXATAS: Record<string, string> = {
  '/noticias': 'public, s-maxage=180, stale-while-revalidate=600',
  '/tesouro': DEZ_MIN,
  '/guias': HORA,
  // Glossário: dicionário, conteúdo estável → 24h na borda.
  '/glossario': DIA,
  // /estudos: a lista dos estudos, texto e datas fixos, do arquivo de conteúdo.
  '/estudos': HORA,
  // /teses: SSR 100% público (seed do design; favoritos hidratam client-side).
  '/teses': CINCO_MIN,
  '/calculadoras': HORA,
  '/calculadora/preco-teto': QUINZE_MIN,
  // /mcp: docs públicas (o CTA troca de destino client-side pós-mount).
  '/mcp': HORA,
  // /graficos: HTML público por um dia. Sem stale longo: o número é do dia.
  // Logado continua private/no-store, como o resto deste mapa. O PNG tem o
  // próprio cache na rota, também de 24 h, e não passa por este mapa.
  '/graficos': 'public, s-maxage=86400',
  // Rankings e setores: o backend cacheia 15 min → s-maxage=900.
  '/rankings': QUINZE_MIN,
  '/rankings/fiis': QUINZE_MIN,
  '/rankings/small-caps': QUINZE_MIN,
  '/acoes-que-pagam-dividendos': QUINZE_MIN,
  '/acoes-que-pagam-dividendos-mensais': QUINZE_MIN,
  '/fiis': QUINZE_MIN,
  '/setor': QUINZE_MIN,
  '/setores': QUINZE_MIN,
  // Legais/editoriais que quase nunca mudam.
  '/metodologia': DIA,
  '/excluir-conta': DIA,
  // /jcp: texto estável e a lista de avisos, que muda com a base da B3.
  '/jcp': HORA,
  // O índice do IR: lista e texto fixos, do arquivo de conteúdo.
  '/imposto-de-renda': HORA,
  // O estudo do imposto sobre dividendos: texto e tabela fixos, do arquivo de conteúdo.
  '/estudos/imposto-sobre-dividendos-2026': HORA,
}

/** Rotas '/x/**' (tudo DEBAIXO de /x/). */
const PREFIXOS: Array<[string, string]> = [
  ['/asset/', 'public, s-maxage=120, stale-while-revalidate=600'],
  ['/tesouro/', DEZ_MIN],
  ['/dividendos/', HORA],
  ['/imposto-de-renda/', HORA],
  ['/guias/', HORA],
  ['/glossario/', DIA],
  ['/tese/', CINCO_MIN],
  // calculadoras individuais: conteúdo estático + interação client-side
  ['/calculadora/', HORA],
  ['/ranking/', QUINZE_MIN],
  ['/setor/', QUINZE_MIN],
  ['/setores/', QUINZE_MIN],
  ['/institucional/', DIA],
]

/** Valor público da rota (anônimo), ou null se a rota não é cacheável na borda. */
function cachePublicoDaRota(pathname: string): string | null {
  // A página do dia não pode atravessar a meia-noite na borda: o prazo encurta conforme a hora.
  if (pathname === '/hoje') return cacheDaPaginaDoDia()
  // Página por ticker traz cotação. 15 min, não a hora das calculadoras estáticas.
  // Método (bazin, graham…) não tem forma de ticker e segue o prefixo geral.
  const slug = /^\/calculadora\/preco-teto\/([^/]+)$/.exec(pathname)?.[1]
  if (slug && symbolShape(slug.toUpperCase()) === 'b3') return QUINZE_MIN
  // Taxa do dia no Tesouro; cotação no ticker. Os dois mudam mais que um guia.
  if (pathname.startsWith('/quanto-rende/tesouro/')) return DEZ_MIN
  if (pathname.startsWith('/quanto-rende/')) return QUINZE_MIN
  const exata = EXATAS[pathname]
  if (exata) return exata
  for (const [prefixo, valor] of PREFIXOS) {
    if (pathname.startsWith(prefixo)) return valor
  }
  return null
}

// O conteúdo da calculadora geral só depende de `ticker` e `price` na query
// (sem os dois, a abertura embute a mesma base do ITUB4). UTM, gclid, fbclid e
// qualquer outro parâmetro seguem a política pública da rota: a chave da borda
// já inclui a query.
const PARAMETROS_DO_CONTEUDO_TETO = ['ticker', 'price']

/** Cache-Control decidido por requisição (null = não mexe). Exportado para teste. */
export function cacheControlDaRequisicao(caminho: string, cookies: Record<string, string | undefined>, homeNaBorda = HOME_NA_BORDA): string | null {
  const [pathname = '/', busca = ''] = (caminho || '/').split('?')
  const comSessao = !!(cookies['nu:token'] || cookies['nu:name'])
  // home do visitante na borda (#54, desligada por padrão): sem a variável, '/' segue na routeRule (private, no-store);
  // ligada, a consulta que muda o HTML (?recado=) também fica fora da borda, como a sessão
  if (homeNaBorda && (pathname || '/') === '/') return comSessao || consultaMudaAHome(busca) ? 'private, no-store' : HOME_PUBLICA
  if ((pathname || '/') === '/calculadora/preco-teto' && busca) {
    const q = new URLSearchParams(busca)
    if (comSessao || PARAMETROS_DO_CONTEUDO_TETO.some(k => q.has(k))) return 'private, no-store'
  }
  const publico = cachePublicoDaRota(pathname || '/')
  if (!publico) return null
  return comSessao ? 'private, no-store' : publico
}

/**
 * #54, defesa em profundidade: no caminho do ISR da home (a Vercel marca com
 * `x-now-route-matches`), o render nunca vê sessão, mesmo que a regra da
 * borda falhe: os cookies nu:token e nu:name saem do pedido antes do render.
 */
export function apagarSessaoNoIsrDaHome(caminho: string, headers: Record<string, string | string[] | undefined>, homeNaBorda = HOME_NA_BORDA): boolean {
  if (!homeNaBorda || (caminho || '/').split('?')[0] !== '/' || headers['x-now-route-matches'] == null) return false
  const c = headers.cookie
  if (typeof c === 'string') headers.cookie = semCookiesDeSessao(c)
  return true
}

export default defineEventHandler((event) => {
  // o valor do build, o mesmo das rotas da Vercel (revisão final, B4): nenhuma variável de runtime o muda
  apagarSessaoNoIsrDaHome(event.path || '/', event.node.req.headers)
  const valor = cacheControlDaRequisicao(event.path || '/', parseCookies(event))
  if (valor) setResponseHeader(event, 'cache-control', valor)
})
