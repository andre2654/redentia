/**
 * A sessão saiu ou trocou de conta: a aba recomeça do zero (07/12/2026, o dono: "toda conta que eu conecto e saio
 * tá com carteira conectada", inclusive conta recém-criada).
 *
 * O que acontecia: assinatura, carteira, patrimônio da lateral, avisos, conversas, favoritos e simulações ficam em
 * memória (useState e useAsyncData), e sair só apagava o cookie. Quem entrava em outra conta NA MESMA ABA via os dados
 * da conta anterior até recarregar. Limpar chave por chave é lista que envelhece (são dezenas); recarregar a página
 * solta tudo de uma vez e o servidor responde com a conta certa.
 *
 * Como: quando o token deixa de ser o que era (saiu, venceu ou entrou outra conta por cima), a PRÓXIMA navegação vira
 * uma carga de página inteira para o mesmo destino. Se nenhuma navegação vier logo (um 401 no meio da tela), a página
 * atual recarrega. Entrar pela primeira vez (sem sessão antes) não passa por aqui.
 */
export default defineNuxtPlugin(() => {
  const { token } = useAuthState()
  const router = useRouter()
  let recarregar = false
  let espera: ReturnType<typeof setTimeout> | null = null

  watch(token, (novo, antigo) => {
    if (!antigo || novo === antigo) return
    recarregar = true
    if (espera) clearTimeout(espera)
    espera = setTimeout(() => { if (recarregar) window.location.reload() }, 600)
  })

  router.beforeEach((to) => {
    if (!recarregar) return
    recarregar = false
    if (espera) clearTimeout(espera)
    // um respiro para o cookie da sessão ser gravado antes de a página nova pedir o HTML
    const destino = to.fullPath
    setTimeout(() => window.location.assign(destino), 60)
    return false
  })
})
