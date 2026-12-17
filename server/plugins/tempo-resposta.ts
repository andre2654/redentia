// Mede até o início da resposta SSR, sem serializar caminho, credenciais ou conteúdo.
export default defineNitroPlugin((app) => {
  app.hooks.hook('request', (event) => { event.context.inicioSSR = performance.now() })
  app.hooks.hook('beforeResponse', (event) => {
    const inicio = event.context.inicioSSR
    if (typeof inicio !== 'number' || event.node.res.headersSent) return
    appendResponseHeader(event, 'Server-Timing', 'nuxt;dur=' + (performance.now() - inicio).toFixed(1))
  })
})
