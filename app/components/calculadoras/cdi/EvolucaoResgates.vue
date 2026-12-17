<script setup lang="ts">
import { mesesPorExtensoCdi } from '~/utils/cdi'
import { reaisRf } from '~/utils/rendaFixa'

const props = defineProps<{
  inicial: number
  linhas: { mes: number; investido: number; liquido: number }[]
}>()

// Mesmo conjunto de resgates da tabela. Um último ano incompleto ocupa só
// a fração correspondente do eixo, sem inventar pontos intermediários.
const serie = computed(() => {
  const meses = [0, ...props.linhas.map(l => l.mes)]
  const rotulos = meses.map(m => m ? mesesPorExtensoCdi(m) : 'Hoje')
  const liquido = [props.inicial, ...props.linhas.map(l => l.liquido)]
  return {
    meses, rotulos, liquido,
    investido: [props.inicial, ...props.linhas.map(l => l.investido)],
    fim: reaisRf(liquido[liquido.length - 1]!),
    prazo: rotulos[rotulos.length - 1]!,
  }
})
</script>

<template>
  <CalcCurva
    :valores="serie.liquido" :secundaria="serie.investido"
    :posicoes="serie.meses" :rotulos-pontos="serie.rotulos"
    :rotulo-fim="serie.fim" :rotulos="['Hoje', serie.prazo]"
    legenda-principal="Resgate líquido" legenda-secundaria="Total investido"
  />
</template>
