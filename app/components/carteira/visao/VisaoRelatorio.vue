<script setup lang="ts">
import type { CarteiraHeatmapVM } from '~/types/carteira'
import type { RendaVisao } from '~/types/carteiraVisao'
import { mesCurto, nomeDoMes } from '~/utils/impostoVisao'
import { brl2 } from '~/utils/carteiraVisao'

const props = defineProps<{ heatmap: CarteiraHeatmapVM; renda?: RendaVisao | null }>()
const emit = defineEmits<{ pagamentos: [mes: string] }>()
const { mask } = useHiddenValues()

// A série tem meses fechados consecutivos, mas só informa o nome abreviado.
// Ancore o ano numa data do próprio extrato ou da agenda do mês seguinte.
const recebidos = computed(() => {
  const lista = props.renda?.meses ?? []
  const comData = lista.findIndex(m => m.pagamentos?.[0]?.data)
  const referencia = comData < 0 ? props.renda?.marcados[0]?.data : lista[comData]?.pagamentos?.[0]?.data
  const mapa = new Map<string, number>()
  if (!referencia) return mapa
  const indice = comData < 0 ? lista.length : comData
  lista.forEach((m, i) => {
    const data = new Date(referencia.slice(0, 7) + '-01T00:00:00Z')
    if (!Number.isFinite(data.getTime())) return
    data.setUTCMonth(data.getUTCMonth() + i - indice)
    const chave = data.toISOString().slice(0, 7)
    if (mesCurto(chave) === m.mes) mapa.set(chave, m.renda)
  })
  return mapa
})
const parcial = computed(() => props.heatmap.note.match(/([a-z]{3}\/\d{4}) é parcial/i)?.[1]?.toLowerCase())
const anos = computed(() => props.heatmap.years.map(ano => ({
  ...ano,
  meses: ano.cells.flatMap((celula, i) => {
    const chave = ano.y + '-' + String(i + 1).padStart(2, '0')
    const renda = recebidos.value.get(chave)
    if (!celula && renda == null) return []
    return [{ chave, renda, celula, nome: nomeDoMes(chave) }]
  }).reverse(),
})))
</script>

<template>
  <div class="rel">
    <p>O retorno já inclui os proventos.</p>
    <section v-for="ano in anos" :key="ano.y" v-contexto-chat="{ id: 'carteira:pnl:' + ano.y, tipo: 'grafico', rotulo: 'Resultado de ' + ano.y, texto: 'Retorno da carteira em ' + ano.y + ', com proventos. ' + ano.meses.map(m => m.nome + ' ' + (m.celula?.txt ?? '—')).join(' · ') }">
      <h4>{{ ano.y }} <span>Acumulado <b :class="{ negativo: ano.anoNeg }">{{ ano.ano }}</b></span></h4>
      <table>
        <thead><tr><th>Mês</th><th>Retorno</th><th v-if="recebidos.size">Proventos</th></tr></thead>
        <tbody>
          <tr v-for="m in ano.meses" :key="m.chave">
            <th scope="row">{{ m.nome }} <small v-if="parcial === mesCurto(m.chave) + '/' + ano.y">parcial</small></th>
            <td><b v-if="m.celula" :class="{ negativo: m.celula.neg }">{{ m.celula.txt }}</b><span v-else>—</span></td>
            <td v-if="recebidos.size">
              <button v-if="m.renda != null" type="button" :aria-label="'Proventos de ' + m.nome + ' de ' + ano.y + ', ' + mask(brl2(m.renda))" @click="emit('pagamentos', mesCurto(m.chave))">{{ mask(brl2(m.renda)) }} <i aria-hidden="true">›</i></button>
              <span v-else aria-label="Sem detalhamento">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
    <p v-if="recebidos.size">— indica que o valor do mês está indisponível.</p>
  </div>
</template>

<style scoped>
.rel { color: var(--nu-hn-tinta); font: 400 15px/1.4 var(--nu-font); font-variant-numeric: tabular-nums; }
.rel p { margin: 14px 0 0; color: var(--nu-hn-cinza); font-size: 14px; }
.rel h4 { margin: 22px 0 8px; display: flex; justify-content: space-between; align-items: center; gap: 8px; font: 300 30px/1.1 var(--nu-hn-serifa); letter-spacing: -.03em; }
.rel h4 span { font: 400 14px var(--nu-font); letter-spacing: 0; color: var(--nu-hn-cinza); }
.rel h4 b { margin-left: 4px; }
.rel table { width: 100%; border-collapse: collapse; }
.rel td, .rel th { padding: 0; height: 36px; font-weight: 400; text-align: right; }
.rel thead { color: var(--nu-hn-cinza); font-size: 14px; }
.rel th:first-child { text-align: left; }
.rel small { color: var(--nu-hn-cinza); font-size: 12px; }
.rel tbody th::first-letter { text-transform: uppercase; }
.rel td span { color: var(--nu-hn-cinza); }
.rel b { color: var(--nu-green-text); font-weight: 550; }
.rel b.negativo { color: var(--nu-red-text); }
.rel button { border: 0; background: transparent; padding: 0; min-height: 44px; color: var(--nu-blue-text); cursor: pointer; font: inherit; font-weight: 500; }
.rel button:hover { text-decoration: underline; text-underline-offset: 4px; }
.rel i { font: 400 19px/1 var(--nu-font); }
@container leitura (max-width: 350px) {
  .rel, .rel thead { font-size: 13px; }
  .rel small { display: block; }
}
</style>
