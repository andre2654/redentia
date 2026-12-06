<script setup lang="ts">
// O ícone do ativo nas peças da conversa (06/12/2026). O dono, vendo o
// WhatsApp: "tudo que fala de ativo deveria ter o ícone do ativo". É o
// NuAssetLogo de sempre (ícone da Brapi, tile de letra no 404), com a letra e
// a cor do tile pelo mesmo tileFor da carteira, para o PETR4 ter a mesma cara
// no chat e na /carteira. Quem decide SE um rótulo ganha ícone é a peça, com
// pareceTicker/tickerNoTexto (utils/tickerClass.ts); este componente só desenha.
// O contorno fino por cima (o ::after) segura o ícone branco sobre o cartão
// branco: sem ele, o logo da Vale "some" no papel.
const props = withDefaults(defineProps<{
  /** o que pareceTicker devolveu: "PETR4", "BTC", "Tesouro IPCA+ 2035" */
  ticker: string
  /** lado em px */
  tamanho?: number
  /** raio em px */
  raio?: number
  /** a posição na peça: varia a cor do tile de letra entre vizinhos */
  indice?: number
  /** URL pronta do ícone (cartao.icone) */
  src?: string
  /** o ticker já está escrito ao lado (o caso comum): alt vazio */
  decorativo?: boolean
}>(), { tamanho: 44, raio: 13, indice: 0, src: undefined, decorativo: true })

/** a classe para o tile: Tesouro e cripto têm par de cor próprio no tileFor */
const classe = computed(() => {
  if (/^Tesouro\b/.test(props.ticker)) return 'TREASURY'
  if (CRIPTOS_CONHECIDAS.includes(props.ticker)) return 'CRYPTO'
  return null
})
const tile = computed(() => tileFor(props.ticker, classe.value, props.indice))
const letra = computed(() => props.ticker.charAt(0).toUpperCase() || '?')
</script>

<template>
  <span class="cld" :style="{ width: `${tamanho}px`, height: `${tamanho}px`, borderRadius: `${raio}px` }">
    <NuAssetLogo
      :ticker="ticker" :letter="letra" :tile-bg="tile[0]" :tile-fg="tile[1]"
      :size="tamanho" :radius="raio" :src="src" :decorativo="decorativo"
    />
  </span>
</template>

<style scoped>
.cld { position: relative; flex: none; display: inline-flex; }
.cld::after {
  content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  box-shadow: inset 0 0 0 1px var(--nu-ink-10);
}
</style>
