<script setup lang="ts">
// O CalcTableCard é o NuTabelaCartao com os nomes antigos (segunda passada,
// 08/12/2026: um cartão de tabela só no site). As props de antes continuam
// valendo; o desenho é o da peça de base (docs/aportou/identidade-nova.md,
// seção 11). Página nova: use o NuTabelaCartao direto.
//   columns → colunas · rows → linhas · note → nota · accentCol → forte (tinta
//   600; o azul de antes saiu: um azul por tela) · cardsMobile → cartoesNoCelular ·
//   visiveis/abertas → visiveis/aberta (o botão de abrir continua sendo da página).
//   alinharNumeros: o número já vai à direita por padrão. tone: aceito, sai igual.
// Até 600px, com cards-mobile, a tabela some e um cartão por linha aparece, com
// o rótulo da coluna acima do valor (`<dt>{{ columns[j + 1] }}</dt>` no NuTabelaCartao).
// Celular (≤ 640): a tabela é uma lista que não rola; `matriz` (projeção ano a
// ano) rola com a 1ª coluna presa; a coluna pode ser { rotulo, celular: 'some' | n }.
defineProps<{
  columns: (string | { rotulo: string; num?: boolean; forte?: boolean; celular?: 'some' | number; rotuloCel?: string })[]
  rows: string[][]
  accentCol?: number
  note?: string
  tone?: 'cream' | 'white'
  cardsMobile?: boolean
  alinharNumeros?: boolean
  visiveis?: number
  abertas?: boolean
  /** novos, se a página quiser */
  titulo?: string
  apoio?: string
  matriz?: boolean
}>()
</script>

<template>
  <NuTabelaCartao
    class="ctc"
    :colunas="columns" :linhas="rows" :forte="accentCol" :nota="note"
    :cartoes-no-celular="cardsMobile" :visiveis="visiveis" :aberta="abertas" :mais="false"
    :titulo="titulo" :apoio="apoio" :matriz="matriz"
  />
</template>
