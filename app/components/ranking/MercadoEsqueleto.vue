<script setup lang="ts">
// O esqueleto das tabelas de mercado (robustez, 11/11/2026): fica no lugar da
// tabela só enquanto a lista chega pela primeira vez (a navegação dentro do
// site; o servidor já manda a tabela pronta). Numa troca de filtro quem fica é
// a tabela de antes, esmaecida.
// Segunda passada (08/12/2026): é o esqueleto do NuTabelaCartao (cabeçalho 44,
// linhas 56, o mesmo cartão), então a tabela não muda de forma quando chega.
//   <MercadoEsqueleto :colunas="4" />                  ranking e setor
//   <MercadoEsqueleto :colunas="4" :posicao="false" :logo="false" rotulo="Carregando as taxas" />   Tesouro
const props = withDefaults(defineProps<{
  /** linhas do esqueleto */
  linhas?: number
  /** colunas de número à direita (as do dado) */
  colunas?: number
  /** a coluna da posição (#) */
  posicao?: boolean
  /** o logo do ativo (o Tesouro não tem); aceito por compatibilidade */
  logo?: boolean
  /** o que o leitor de tela ouve */
  rotulo?: string
}>(), { linhas: 10, colunas: 4, posicao: true, logo: true, rotulo: 'Carregando a lista' })
/** o ativo + as colunas de número (a posição cabe na primeira) */
const total = computed(() => 1 + props.colunas)
</script>

<template>
  <div role="status" :aria-label="rotulo">
    <NuTabelaCartao carregando :linhas-esqueleto="linhas" :colunas-esqueleto="total" />
  </div>
</template>
