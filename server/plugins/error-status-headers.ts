/**
 * Headers das páginas de erro 5xx renderizadas no SSR.
 *
 * O 503 é o erro TRANSITÓRIO da casa: /asset/{ticker} (e irmãos) respondem 503
 * quando o backend falha ou devolve 429, justamente para o Google voltar depois
 * em vez de tirar a página do índice. Faltavam duas coisas para o recado sair
 * inteiro:
 *  - `Retry-After`: diz ao crawler QUANDO voltar (RFC 9110). Sem ele, 503 em
 *    sequência vira sinal de site instável e o Google corta o ritmo de crawl.
 *  - `Cache-Control: no-store`: /asset/** e /glossario/** mandam
 *    `public, s-maxage=...` pra TODA resposta anônima da rota, erro incluído
 *    (desde 29/09/2026 o valor sai de server/middleware/cache-sessao.ts, que
 *    roda antes do render — este hook vem depois e vence). A Vercel não guarda
 *    5xx na borda, mas o header continua chegando no browser e em qualquer
 *    cache no caminho.
 *
 * Por que 'render:response' e a query: quem desenha a página de erro é um
 * render interno de `/__nuxt_error?statusCode=...`, cuja resposta própria pode
 * sair 200; o error handler do Nuxt copia os HEADERS desse render interno pra
 * resposta de verdade e usa o status do erro original. O status real, então,
 * vem da query.
 */
const RETRY_AFTER_SECONDS = '120'

/**
 * O caminho JSON do Nitro (auditoria 17/12/2026, #34): com `Accept` que não pede
 * HTML (`*\/*`, `application/json`), o error handler responde JSON sem o render
 * interno, e o `render:response` acima não roda: o 5xx saía com o
 * `public, s-maxage=…` que o cache-sessao pôs antes. O hook `error` roda antes de
 * qualquer resposta de erro, nos dois caminhos.
 */
export function cabecalhosDoErro(status: number): Record<string, string> | null {
  if (status < 500) return null
  return { 'cache-control': 'no-store', ...(status === 503 ? { 'retry-after': RETRY_AFTER_SECONDS } : {}) }
}

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('error', (error, { event }) => {
    const status = Number((error as { statusCode?: number })?.statusCode) || 500
    const cabecalhos = event ? cabecalhosDoErro(status) : null
    if (event && cabecalhos && !event.node.res.headersSent) {
      for (const [k, v] of Object.entries(cabecalhos)) event.node.res.setHeader(k, v)
    }
  })
  nitroApp.hooks.hook('render:response', (response, { event }) => {
    const isErrorRender = event.path.startsWith('/__nuxt_error')
    const query = isErrorRender ? getQuery(event) : {}
    const status = Number(isErrorRender ? (query.statusCode ?? query.status) : response.statusCode) || 0
    if (status < 500) return

    response.headers = {
      ...response.headers,
      'cache-control': 'no-store',
      ...(status === 503 ? { 'retry-after': RETRY_AFTER_SECONDS } : {}),
    }
  })
})
