/**
 * O campo "Emitida" das calculadoras de CDB, CDI e renda fixa (23/12/2026).
 * LCI e LCA emitidas e pagas até 31/12/2026 são isentas para pessoa física; a
 * partir de 2027, pagam 5% (Lei 15.588/2026). Sem escolha da pessoa nem campo
 * no link, vale a emissão de um título feito hoje, no dia de São Paulo.
 *
 * O HTML passa horas no cache da borda, então o "hoje" do servidor viaja no
 * payload: o navegador hidrata com ele e só depois de montar usa o próprio dia.
 * Chame antes do primeiro `await` da página, por causa do `onMounted`.
 */
import { emissaoDoLinkRf, emissaoNoDiaRf, type EmissaoRf } from '~/utils/rendaFixa'
import { spISODate } from '~/utils/format'

export const EMISSOES_LCI: { value: EmissaoRf; label: string }[] = [
  { value: 2026, label: 'até 31/12/2026' },
  { value: 2027, label: 'a partir de 2027' },
]

/** A ajuda do campo, igual nas três. "E pagas": a lei pede as duas datas (art. 38), e quem reserva em dezembro e paga em janeiro entra nos 5%. */
export const AJUDA_EMISSAO_LCI = 'LCI e LCA emitidas e pagas até 31/12/2026: isentas para pessoa física. A partir de 1º/01/2027: 5% de imposto na fonte (Lei 15.588/2026).'

export function useEmissaoLci() {
  /** o dia 0 da conta (AAAA-MM-DD): data cada aporte da LCI ou LCA */
  const hoje = useState('renda-fixa:hoje', spISODate)
  onMounted(() => { hoje.value = spISODate() })

  const escolhida = ref<EmissaoRf | null>(null)
  const emissao = computed<EmissaoRf>({
    get: () => escolhida.value ?? emissaoNoDiaRf(hoje.value),
    set: (v) => { escolhida.value = v },
  })
  const rotuloEmissao = computed(() => EMISSOES_LCI.find((o) => o.value === emissao.value)!.label)
  /** o `emitida` do link ou da conta guardada; sem ele (link antigo), nada muda */
  function lerEmissao(v: unknown) {
    const e = emissaoDoLinkRf(v)
    if (e) escolhida.value = e
  }
  return { hoje, emissao, rotuloEmissao, lerEmissao }
}
