/**
 * Home do visitante na borda (auditoria 17/12/2026, #54; desenho em
 * relatorios/infra-borda.md §7.3). DESLIGADA por padrão: só com
 * APORTOU_HOME_NA_BORDA=1 no BUILD (as regras da Vercel saem no
 * .vercel/output/config.json; não dá para ligar depois sem novo deploy).
 *
 * Ligada:
 *  - `/` vira ISR de 10 min (routeRules `isr`), o caminho do anônimo, com
 *    `allowQuery: []`: a consulta não separa entradas (cada `gclid` não vira
 *    um render novo) e o render do ISR não a vê;
 *  - rotas da Vercel com `has` mandam `/` direto para a função, antes do ISR:
 *    quem tem sessão (cookie nu:token ou nu:name) nunca recebe nem enche a home
 *    guardada, e a consulta que muda o HTML do servidor (`?recado=`, lida pelo
 *    layout) também não passa pelo ISR;
 *  - defesa em profundidade (middleware cache-sessao): no caminho do ISR
 *    (cabeçalho `x-now-route-matches`, o mesmo sinal do runtime vercel do
 *    Nitro) os cookies de sessão são APAGADOS antes do render; e `/` com
 *    sessão ou com essa consulta sai `private, no-store`, sem elas com a
 *    política pública.
 * Desligada: `/` continua `private, no-store` pela routeRule, como hoje.
 *
 * Uma fonte só (revisão final, B4): o servidor lê o valor GRAVADO NO BUILD
 * (`nitro.replace` de `__APORTOU_HOME_NA_BORDA__`), o mesmo que gerou as rotas;
 * nenhuma variável de runtime liga ou desliga o middleware sozinha.
 */
declare const __APORTOU_HOME_NA_BORDA__: boolean | undefined

/** Só para o nuxt.config, na hora do build: o valor que vai para as rotas e para o servidor. */
export function homeNaBordaNoBuild(env: Record<string, string | undefined> = process.env): boolean {
  return env.APORTOU_HOME_NA_BORDA === '1'
}

/** No servidor: o valor do build. Fora do bundle (teste), desligada. */
export const HOME_NA_BORDA: boolean = typeof __APORTOU_HOME_NA_BORDA__ !== 'undefined' && __APORTOU_HOME_NA_BORDA__ === true

/** A política pública da home anônima (a mesma janela do ISR, 10 min). */
export const HOME_PUBLICA = 'public, s-maxage=600, stale-while-revalidate=3600'

/** A routeRule de `/`: ISR sem separar por consulta (ligada) ou fora da borda (desligada, como hoje). */
export function regraDaHome(ligada: boolean) {
  return ligada
    ? { isr: { expiration: 600, allowQuery: [] as string[] } }
    : { headers: { 'cache-control': 'private, no-store' } }
}

/** Cookies de sessão: com qualquer um deles, `/` vai à função. */
export const COOKIES_DE_SESSAO = ['nu:token', 'nu:name'] as const
/** Consultas que mudam o HTML que o servidor desenha em `/` (o layout lê `?recado=1`). */
export const CONSULTAS_DO_HTML_DA_HOME = ['recado'] as const

/** As rotas da Vercel que tiram `/` do ISR (antes das rotas do Nitro). */
export const ROTAS_DA_HOME_FORA_DO_ISR = [
  ...COOKIES_DE_SESSAO.map(key => ({ type: 'cookie' as const, key })),
  ...CONSULTAS_DO_HTML_DA_HOME.map(key => ({ type: 'query' as const, key })),
].map(condicao => ({
  src: '^/$',
  has: [condicao],
  dest: '/__fallback',
  continue: true,
}))

/** A consulta de `/` tem algo que muda o HTML do servidor? */
export function consultaMudaAHome(busca: string): boolean {
  if (!busca) return false
  const q = new URLSearchParams(busca)
  return CONSULTAS_DO_HTML_DA_HOME.some(k => q.has(k))
}

/** Tira nu:token e nu:name de um cabeçalho Cookie (o resto fica). */
export function semCookiesDeSessao(cookie: string): string {
  return cookie.split(';').map(s => s.trim()).filter(s => s && !/^nu:(token|name)=/.test(s)).join('; ')
}
