/**
 * useMoldura: o que a moldura nova (07/12/2026) precisa saber de quem está
 * vendo. A regra mora em utils/moldura.ts; aqui ela ganha a sessão (cookie, o
 * servidor sabe), o snapshot da assinatura (só no cliente: a borda cacheia as
 * páginas) e a linha do pregão do topo azul.
 *
 * HIDRATAÇÃO: o perfil sai igual no servidor e no cliente porque só lê estado
 * que vai no payload (o booleano da sessão e o `carregado` da assinatura, que
 * fica false fora da /carteira e do /assinar). A assinatura é pedida depois de
 * montar; até chegar, o perfil de quem entrou é 'carregando' e a lateral é
 * esqueleto. Chame no setup antes de qualquer await (o onMounted registra aqui).
 */
import { linhaDoPregao, perfilDaMoldura } from '~/utils/moldura'

export function useMoldura() {
  const { isAuthenticated, displayName, clearSession } = useAuthState()
  const assinatura = useAssinatura()
  // A sessão QUE A MOLDURA DESENHOU. Com um cookie `nu:token` morto, o servidor
  // começa a página com sessão (a lateral sai com "Carteira") e só descobre o
  // 401 no meio da página, quando a lateral já está no HTML; o clearSession põe
  // o payload em "sem sessão" e apaga o cookie, e o cliente hidratava a lateral
  // de visitante por cima da de quem entrou (diferença no menu). Este estado
  // nasce no 1º useMoldura do servidor (o layout, antes da página) e vai no
  // payload: o cliente hidrata igual ao HTML e só depois da hidratação passa a
  // seguir a sessão de verdade (o menu troca para o de visitante logo em seguida).
  const logado = useState<boolean>('moldura:logado', () => isAuthenticated.value)
  if (import.meta.client) {
    const nuxtApp = useNuxtApp()
    const seguir = () => {
      logado.value = isAuthenticated.value
      // a sessão morreu no servidor (401 no meio da página): o nome que ficou
      // para a hidratação sai agora (useAuthState.clearSession)
      if (!isAuthenticated.value && displayName.value) clearSession()
    }
    if (nuxtApp.isHydrating) nuxtApp.hooks.hookOnce('app:suspense:resolve', seguir)
    else seguir()
    watch(isAuthenticated, () => { if (!nuxtApp.isHydrating) seguir() })
  }
  const perfil = computed(() => perfilDaMoldura(logado.value, assinatura.carregado.value, assinatura.assinante.value))

  onMounted(() => {
    if (isAuthenticated.value && !assinatura.carregado.value) void assinatura.carregar()
  })
  // entrou ou saiu sem recarregar: o snapshot é pedido de novo
  watch(isAuthenticated, (logado) => { if (import.meta.client && logado) void assinatura.carregar() })

  return { perfil, logado, assinatura }
}

/**
 * "Sexta, 4 de dezembro. Pregão fechado.": a linha de cima do bloco azul.
 * Sai do servidor no payload (o cliente hidrata com o mesmo texto) e é refeita
 * depois de montar, com o relógio de quem lê: a página pode ter vindo do cache
 * da borda de horas atrás. Um minuto depois ela anda sozinha.
 */
export function useLinhaDoPregao() {
  const linha = useState<string>('moldura:linha-do-pregao', () => linhaDoPregao(new Date()))
  let t: ReturnType<typeof setInterval> | null = null
  onMounted(() => {
    linha.value = linhaDoPregao(new Date())
    t = setInterval(() => { linha.value = linhaDoPregao(new Date()) }, 60_000)
  })
  onBeforeUnmount(() => { if (t) clearInterval(t) })
  return linha
}
