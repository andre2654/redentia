// Os gráficos leem clientX, nunca currentTarget (que o navegador libera ao fim do evento).
export function useGestoPorQuadro(desenhar: (e: PointerEvent) => void) {
  let quadro: number | undefined
  let ultimo: PointerEvent | undefined
  function cancelar() {
    if (quadro !== undefined) cancelAnimationFrame(quadro)
    quadro = undefined
    ultimo = undefined
  }
  function concluir() {
    const e = ultimo
    cancelar()
    if (e) desenhar(e)
  }
  function mover(e: PointerEvent) {
    ultimo = e
    quadro ??= requestAnimationFrame(concluir)
  }
  onBeforeUnmount(cancelar)
  return { mover, cancelar, concluir }
}
