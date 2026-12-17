type Destino = '/verificar-whatsapp' | '/checkout-whatsapp'
type Falha = 'link' | 'armazenamento' | 'limite' | 'rede'

// Só persiste durante a passagem pelo login. O servidor decide validade,
// uso único e vínculo do segredo com a conta autenticada.
export function usePassagemWhatsapp(destino: Destino) {
  const { token, isAuthenticated, clearSession } = useAuthState()
  const app = useNuxtApp()
  const chave = 'aportou:voltar:' + destino
  const ocupado = ref(true)
  const falha = ref<Falha | null>(null)
  const controlador = new AbortController()
  let id = ''
  let validade = 0
  const mensagem = computed(() => {
    switch (falha.value) {
      case 'armazenamento': return 'Entre na Aportou neste navegador e abra de novo o link da conversa.'
      case 'limite': return 'Você fez várias tentativas. Aguarde um minuto antes de tentar de novo.'
      case 'rede': return 'A conexão foi interrompida. Confira sua internet e tente novamente.'
      case 'link': return 'Este link pode ter expirado, já ter sido usado ou pertencer a outra conta. Peça outro pelo WhatsApp e use a conta vinculada ao mesmo número.'
      default: return ''
    }
  })
  const podeRepetir = computed(() => falha.value === 'rede' || falha.value === 'limite')

  async function entrar() {
    try { sessionStorage.setItem(chave, JSON.stringify({ id, validade })) }
    catch { falha.value = 'armazenamento'; return }
    if (token.value) {
      clearSession()
      await nextTick()
    }
    return navigateTo('/login?redirect=' + destino, { replace: true })
  }

  async function executar(acao: (sessao: string, id: string, signal: AbortSignal) => Promise<void>) {
    if (ocupado.value || controlador.signal.aborted) return
    ocupado.value = true
    falha.value = null
    const sessao = token.value
    try {
      if (!id || Date.now() >= validade) { falha.value = 'link'; return }
      if (!isAuthenticated.value || !sessao) return await entrar()
      const inicio = performance.now()
      await acao(sessao, id, controlador.signal)
      if (!controlador.signal.aborted && sessao === token.value) {
        performance.measure?.('aportou.whatsapp.' + (id ? 'validar' : 'confirmar'), { start: inicio })
      }
    } catch (e) {
      if (controlador.signal.aborted || token.value !== sessao) return
      const status = (e as { statusCode?: number }).statusCode
      if (status === 401) return await entrar()
      if (status === 403 || status === 404 || status === 410 || status === 422) {
        id = ''
        falha.value = 'link'
      } else falha.value = status === 429 ? 'limite' : 'rede'
    } finally { ocupado.value = false }
  }

  function iniciar(preparar: Parameters<typeof executar>[0]) {
    onMounted(() => {
      id = app.$retirarLinkWhatsapp(destino) || location.hash.slice(1)
      if (location.hash) history.replaceState(history.state, '', destino)
      validade = Date.now() + 600_000
      try {
        const salvo = sessionStorage.getItem(chave)
        sessionStorage.removeItem(chave)
        if (!id && salvo) {
          const volta = JSON.parse(salvo)
          id = volta.id
          validade = volta.validade
        }
      } catch { /* Com uma sessão ativa o fragmento basta. */ }
      ocupado.value = false
      if (typeof id !== 'string' || !/^[a-zA-Z0-9]{48}$/.test(id) || !Number.isFinite(validade)) {
        id = ''
        falha.value = 'link'
        return
      }
      void executar(preparar)
    })
  }
  onBeforeUnmount(() => { controlador.abort(); id = '' })
  function revisar() { falha.value = null }
  function concluir() { id = '' }
  return { iniciar, executar, ocupado, falha, mensagem, podeRepetir, revisar, concluir }
}
