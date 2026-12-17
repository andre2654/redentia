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
    // A API anterior já oferece a primeira leitura pelo canal da Home.
    // Respeitar a chave pública sem prometer as novas respostas por tema.
    const ativa = String(useRuntimeConfig(event).public.conferirWhatsapp) === 'true'
    const primeira = ativa && await $fetch('/api/whatsapp-home', { retry: 0 }).catch(() => null)
    return { perguntas: {}, aporte_carteira: false, primeira_leitura: !!primeira && primeira.conferir_whatsapp === true }
  }
})
