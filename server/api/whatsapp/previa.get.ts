// A prévia é pública. Não encaminhe cookies, token ou parâmetros da visita.
// Durante a implantação o backend pode ainda não expor /whatsapp/previa.
// Nesse caso o site oferece contato, sem anunciar a resposta automática.
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const base = String(useRuntimeConfig().backendDirectBase).replace(/\/+$/, '')
  try {
    const previa = await $fetch<{ perguntas?: Record<string, string>; aporte_carteira?: boolean }>(
      base + '/whatsapp/previa',
      { headers: { Accept: 'application/json' }, timeout: 2500, retry: 0 },
    )
    return { perguntas: previa.perguntas ?? {}, aporte_carteira: previa.aporte_carteira === true }
  } catch (erro) {
    if ((erro as { statusCode?: number }).statusCode !== 404) throw erro
    return { perguntas: {}, aporte_carteira: false, modo: 'contato' }
  }
})
