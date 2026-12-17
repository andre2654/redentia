/** Trechos de texto seguidos chegam ao Vue numa única mutação por quadro.
 * Eventos de peça, erro e encerramento esvaziam a fila antes de mudar a mensagem. */
export function textoPorQuadro(
  escrever: (texto: string) => void,
  agendar = (f: () => void) => requestAnimationFrame(f),
  cancelar = (id: number) => cancelAnimationFrame(id),
) {
  let quadro: number | null = null
  let pendente = ''
  function publicar() {
    if (quadro !== null) cancelar(quadro)
    quadro = null
    const texto = pendente
    pendente = ''
    if (texto) escrever(texto)
  }
  function receber(texto: string) {
    if (!texto) return
    pendente += texto
    quadro ??= agendar(publicar)
  }
  return { receber, publicar }
}

/** Só a consulta em andamento é compartilhada. Cancelar invalida até uma
 * resposta já na fila de promessas de um transporte que ignore o signal. */
export function leituraUnica<T>() {
  let atual: { ctl: AbortController; resultado: Promise<T | undefined> } | undefined
  function cancelar() {
    atual?.ctl.abort()
    atual = undefined
  }
  function ler(buscar: (signal: AbortSignal) => Promise<T>) {
    if (atual) return atual.resultado
    const ctl = new AbortController()
    const resultado = buscar(ctl.signal)
      .then(dado => ctl.signal.aborted ? undefined : dado)
      .catch(erro => { if (!ctl.signal.aborted) throw erro; return undefined })
      .finally(() => { if (atual?.ctl === ctl) atual = undefined })
    atual = { ctl, resultado }
    return resultado
  }
  return { ler, cancelar }
}
