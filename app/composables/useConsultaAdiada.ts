import { ref, watch, type Ref } from 'vue'

/** Como o navegador agenda o próximo quadro e a tarefa seguinte (injetável no teste). */
export interface AgendaDeQuadros {
  quadro: (fn: () => void) => number
  cancelar: (id: number) => void
  depois: (fn: () => void) => void
}

const AGENDA_DO_NAVEGADOR: AgendaDeQuadros = {
  quadro: fn => requestAnimationFrame(fn),
  cancelar: id => cancelAnimationFrame(id),
  depois: fn => { setTimeout(fn, 0) },
}

/**
 * A tecla pinta primeiro; a consulta que alimenta a lista muda depois do quadro
 * seguinte (auditoria 17/12/2026, N11: a pior interação ao digitar na /busca
 * caía de ~120 para ~40 ms). Teclas em sequência colapsam numa só atualização.
 * `emDia()` traz a consulta para o texto atual na hora (Enter usa o que está
 * escrito). No servidor não há agenda: a consulta fica no valor inicial.
 */
export function useConsultaAdiada(texto: Ref<string>, agenda: AgendaDeQuadros | null = import.meta.client ? AGENDA_DO_NAVEGADOR : null) {
  const consulta = ref(texto.value)
  let quadro: number | undefined
  function cancelar() {
    if (quadro != null && agenda) agenda.cancelar(quadro)
    quadro = undefined
  }
  function emDia() {
    cancelar()
    consulta.value = texto.value
  }
  if (agenda) {
    watch(texto, () => {
      cancelar()
      quadro = agenda.quadro(() => {
        quadro = undefined
        // uma tecla nova depois deste quadro agenda outro; esta atualização cede a vez
        agenda.depois(() => { if (quadro == null) consulta.value = texto.value })
      })
    }, { flush: 'sync' })
  }
  return { consulta, emDia, parar: cancelar }
}
