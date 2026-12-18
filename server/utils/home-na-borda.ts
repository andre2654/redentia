/**
 * Home do visitante na borda (auditoria 17/12/2026, #54; desenho em
 * relatorios/infra-borda.md §7.3). DESLIGADA por padrão: só com
 * APORTOU_HOME_NA_BORDA=1 no BUILD (as regras da Vercel saem no
 * .vercel/output/config.json; não dá para ligar depois sem novo deploy).
 *
 * Ligada:
 *  - `/` vira ISR de 10 min (routeRules `isr`), o caminho do anônimo;
 *  - duas rotas da Vercel com `has: cookie` (nu:token, nu:name) mandam `/`
 *    direto para a função, antes do ISR: quem tem sessão nunca recebe nem
 *    enche a home guardada;
 *  - defesa em profundidade (middleware cache-sessao): no caminho do ISR
 *    (cabeçalho `x-now-route-matches`, o mesmo sinal do runtime vercel do
 *    Nitro) os cookies de sessão são APAGADOS antes do render; e `/` com
 *    sessão sai `private, no-store`, sem sessão com a política pública.
 * Desligada: `/` continua `private, no-store` pela routeRule, como hoje.
 */
export const HOME_NA_BORDA = process.env.APORTOU_HOME_NA_BORDA === '1'

/** A política pública da home anônima (a mesma janela do ISR, 10 min). */
export const HOME_PUBLICA = 'public, s-maxage=600, stale-while-revalidate=3600'

/** As rotas da Vercel que tiram quem tem sessão do ISR da home (antes das rotas do Nitro). */
export const ROTAS_DA_SESSAO_NA_HOME = ['nu:token', 'nu:name'].map(key => ({
  src: '^/$',
  has: [{ type: 'cookie' as const, key }],
  dest: '/__fallback',
  continue: true,
}))

/** Tira nu:token e nu:name de um cabeçalho Cookie (o resto fica). */
export function semCookiesDeSessao(cookie: string): string {
  return cookie.split(';').map(s => s.trim()).filter(s => s && !/^nu:(token|name)=/.test(s)).join('; ')
}
