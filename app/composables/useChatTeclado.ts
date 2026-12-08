// A conversa acima do teclado do celular (07/12/2026). A tela cheia da
// conversa e a folha do painel são `position: fixed` do alto ao pé da janela;
// no iPhone o teclado não encolhe a janela (só a área visível), então a caixa
// de escrever ficava embaixo dele. Aqui a área visível (visualViewport) vira
// duas variáveis no <html>: `--chat-vv-alto` (a altura que sobra acima do
// teclado) e `--chat-vv-topo` (quanto o navegador rolou a janela para mostrar
// o campo). O CSS de quem usa prende o quadro nelas; sem visualViewport (ou no
// servidor) as variáveis não existem e vale o `100dvh` de reserva.
// `aoMudar` roda depois de cada ajuste: quem usa rola o fio até o fim, se a
// pessoa já estava lá, para a última resposta não sumir atrás do teclado.

/** quantos usam agora (o painel do layout e a tela cheia): as variáveis só saem com o último */
let usando = 0

export function useChatTeclado(aoMudar?: () => void) {
  let quadro = 0

  function medir() {
    cancelAnimationFrame(quadro)
    quadro = requestAnimationFrame(() => {
      const vv = window.visualViewport
      if (!vv) return
      const raiz = document.documentElement.style
      raiz.setProperty('--chat-vv-alto', `${Math.round(vv.height)}px`)
      raiz.setProperty('--chat-vv-topo', `${Math.round(vv.offsetTop)}px`)
      aoMudar?.()
    })
  }

  onMounted(() => {
    if (!window.visualViewport) return
    usando++
    medir()
    window.visualViewport.addEventListener('resize', medir)
    window.visualViewport.addEventListener('scroll', medir)
  })
  onBeforeUnmount(() => {
    cancelAnimationFrame(quadro)
    if (!window.visualViewport) return
    window.visualViewport.removeEventListener('resize', medir)
    window.visualViewport.removeEventListener('scroll', medir)
    if (--usando > 0) return
    const raiz = document.documentElement.style
    raiz.removeProperty('--chat-vv-alto')
    raiz.removeProperty('--chat-vv-topo')
  })
}
