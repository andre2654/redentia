// Em celulares com teclado sobreposto, o viewport visual pode também mudar de origem.
export function useJanelaVisivel(aberta: Ref<boolean>) {
  const estilo = ref<{ top: string; height: string }>()
  watch(aberta, (ativa, _, limpar) => {
    if (!import.meta.client || !ativa) return
    const vv = window.visualViewport
    if (!vv) return
    function ajustar() {
      estilo.value = vv && vv.scale === 1 && vv.height < window.innerHeight
        ? { top: vv.offsetTop + 'px', height: vv.height + 'px' } : undefined
    }
    ajustar()
    vv.addEventListener('resize', ajustar)
    vv.addEventListener('scroll', ajustar)
    limpar(() => {
      vv.removeEventListener('resize', ajustar)
      vv.removeEventListener('scroll', ajustar)
      estilo.value = undefined
    })
  }, { immediate: true })
  return estilo
}
