/**
 * A visão do caminho legado (`useCarteiraVisao`, GET /me/carteira/visao sem o
 * modo pendente) vale só para o payload da abertura que a pediu (revisão da
 * leva 2b, A2). Com um payload que traz a visão ou a espera (`visaoPendente`),
 * a do legado sai de cena; e quando um payload legado volta depois de um
 * desses, ela só reaparece depois de relida para ele. Um `refresh` antigo que
 * termina depois não a traz de volta (a geração muda a cada payload).
 */
import type { Ref } from 'vue'
import type { CarteiraVisao } from '~/types/carteiraVisao'

interface PayloadDaVisao { visao?: unknown; visaoPendente?: boolean; agora?: unknown }

const doLegado = (p: PayloadDaVisao) => !p.visao && !p.visaoPendente

export function useLegadoDoPayload(
  payload: () => PayloadDaVisao,
  conectada: () => boolean,
  legado: { visao: Ref<CarteiraVisao | null>; refresh: () => Promise<unknown> },
) {
  const vale = ref(doLegado(payload()))
  let geracao = 0

  async function reler() {
    const g = ++geracao
    vale.value = false
    await legado.refresh()
    if (g === geracao && doLegado(payload())) vale.value = true
  }

  /** chamar a cada payload novo da abertura */
  function aoTrocar(atual: PayloadDaVisao, anterior: PayloadDaVisao) {
    if (!doLegado(atual)) {
      geracao++
      vale.value = false
      return
    }
    if (!conectada()) return
    // vindo de um payload com visão ou com espera (ou sem abertura), a do legado é de antes: relê
    if (!anterior.agora || !doLegado(anterior)) void reler()
  }

  const visao = computed(() => (vale.value ? legado.visao.value : null))
  return { visao, aoTrocar }
}
