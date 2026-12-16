// Só a chave pública é compartilhada entre visitas. Nunca cachear a Home inteira.
export default defineCachedEventHandler(async () => {
  const baseURL = useRuntimeConfig().backendDirectBase
  try {
    const config = await $fetch<{ conferir_whatsapp: boolean }>('/whatsapp/home', {
      baseURL, timeout: 800, retry: 0,
    })
    return { conferir_whatsapp: config.conferir_whatsapp === true }
  } catch {
    return { conferir_whatsapp: false }
  }
}, { maxAge: 30, swr: false })
