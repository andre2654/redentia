<script setup lang="ts">
/**
 * NuAzulNumero: o número gigante do bloco azul (ZHomeLogada "+R$ 437,17",
 * ZHomeVisitante "▼ −0,24%", R1Rankings "43,7%", ZPrecoTeto "R$ 61,00").
 *
 *   <NuAzulNumero tag="h1" sinal="+" tom="alta" moeda="R$" valor="437,17" rotulo="subiu R$ 437,17" />
 *   <NuAzulNumero seta="▼" tom="queda" valor="−0,24%" rotulo="Hoje a bolsa caiu 0,24%" />
 *   <NuAzulNumero valor="43,7" sufixo="%" />
 *
 * Props
 *   valor    o número já formatado no jeito brasileiro ("437,17", "−0,24%")
 *   moeda    "R$" pequeno e alto, à esquerda
 *   sinal    "+" ou "−" na cor do tom, antes da moeda
 *   seta     "▲" ou "▼" pequena, na cor do tom (o visitante)
 *   sufixo   "%" ou "pts" no alto, à direita
 *   tom      alta (verde claro) | queda (rosa) | neutro: a cor do sinal e da seta
 *   tag      h1 | p | span (padrão p). A página decide quem é o H1.
 *   rotulo   o que o leitor de tela lê no lugar dos pedaços (aria-label)
 *   maximo   o tamanho na coluna cheia de 1080px (padrão 156; o K1Carteira pede 124)
 *   minimo   o piso, no celular (padrão 72; o K1Carteira_cel pede 50)
 * O tamanho acompanha a largura da COLUNA do azul (o .naz__dentro do NuAzul é
 * um contêiner): maximo/1080 da largura em cqi, entre minimo e maximo. Pela
 * largura da tela (vw) ele estourava a coluna entre 1024 e 1300px, onde a
 * lateral come 264px. Entra com o t4num do quadro.
 */
const props = withDefaults(defineProps<{
  valor: string
  moeda?: string
  sinal?: '+' | '−' | null
  seta?: '▲' | '▼' | null
  sufixo?: string
  tom?: 'alta' | 'queda' | 'neutro'
  tag?: 'h1' | 'p' | 'span'
  rotulo?: string
  maximo?: number
  minimo?: number
}>(), { moeda: undefined, sinal: null, seta: null, sufixo: undefined, tom: 'neutro', tag: 'p', rotulo: undefined, maximo: 156, minimo: 72 })
const tamanho = computed(() => `clamp(${props.minimo}px, ${+(props.maximo / 10.8).toFixed(2)}cqi, ${props.maximo}px)`)
</script>

<template>
  <component :is="tag" class="nan nu-t4-num" :class="`nan--${tom}`" :style="{ '--naz-num': tamanho }" :aria-label="rotulo">
    <span class="nan__fila" :aria-hidden="rotulo ? 'true' : undefined">
      <span v-if="seta" class="nan__seta">{{ seta }}</span>
      <span v-if="sinal" class="nan__sinal">{{ sinal }}</span>
      <span v-if="moeda" class="nan__moeda">{{ moeda }}</span>
      <span class="nan__valor">{{ valor }}</span>
      <span v-if="sufixo" class="nan__sufixo">{{ sufixo }}</span>
    </span>
  </component>
</template>

<style scoped>
.nan {
  --naz-num: clamp(72px, 14.44cqi, 156px);
  margin: 0; font-size: var(--naz-num); font-weight: var(--nu-w-display); color: var(--nu-white);
}
.nan__fila { display: flex; align-items: flex-start; line-height: .86; text-shadow: var(--nu-azul-sombra-numero); white-space: nowrap; }
.nan__valor { letter-spacing: -0.04em; }
.nan__sinal { font-size: .32em; margin-top: .109em; margin-right: .026em; letter-spacing: -0.02em; }
.nan__moeda { font-size: .333em; margin-top: .109em; margin-right: .077em; letter-spacing: -0.03em; }
.nan__seta { font-size: .19em; margin-top: .32em; margin-right: .05em; }
.nan__sufixo { font-size: .4em; margin-top: .06em; margin-left: .03em; letter-spacing: -0.02em; }
.nan--alta .nan__sinal, .nan--alta .nan__seta { color: var(--nu-azul-alta); }
.nan--queda .nan__sinal, .nan--queda .nan__seta { color: var(--nu-azul-queda); }
</style>
