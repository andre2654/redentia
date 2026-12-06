<script setup lang="ts">
// A figurinha da conversa (leva 2, 05/12/2026): o repertório próprio da
// Aportou, o mesmo arquivo que vai no WhatsApp (chat-service,
// assets/figurinhas: WebP animado de 512 × 512 e um PNG estático de reserva).
// Aqui em 160 px, solta na conversa como no WhatsApp (sem balão). Com
// "reduzir movimento" ligado, o <picture> escolhe o PNG parado: sem script.
// A chave vem do repertório fechado; nunca uma URL vinda do modelo.
import type { Figurinha } from '~/types/chat-pecas'

const props = withDefaults(defineProps<{
  chave: Figurinha
  /** a descrição para o leitor de tela; padrão: a do repertório */
  alt?: string
  /** onde ficam os arquivos (public/figurinhas) */
  base?: string
  tamanho?: number
}>(), { alt: undefined, base: '/figurinhas', tamanho: 160 })

/** o que cada uma mostra, para quem não vê a imagem */
const DESCRICAO: Record<Figurinha, string> = {
  caiu_na_conta: 'Figurinha: moedas caindo na carteira, com a bandeirinha da Aportou. "caiu na conta"',
  chuva_de_dinheiro: 'Figurinha: chuva de moedas e notas em volta da bandeirinha. "que mês!"',
  bandeira_no_topo: 'Figurinha: a bandeirinha fincada no topo da montanha. "no topo!"',
  quase_la: 'Figurinha: a bandeirinha quase na linha de chegada. "quase lá!"',
  aportou: 'Figurinha: um barquinho com a bandeirinha de vela chegando ao cais. "aportou!"',
  sequencia: 'Figurinha: degraus subindo, uma bandeirinha em cada. "mais um mês!"',
  bom_descanso: 'Figurinha: a bandeirinha cochilando no pôr do sol. "bom descanso"',
  ops: 'Figurinha: a bandeirinha entorta e volta ao lugar. "ops"',
}

const raiz = computed(() => props.base.replace(/\/+$/, ''))
const animada = computed(() => `${raiz.value}/${props.chave}.webp`)
const parada = computed(() => `${raiz.value}/${props.chave}.png`)
const descricao = computed(() => props.alt?.trim() || DESCRICAO[props.chave])
</script>

<template>
  <picture class="cfg" :style="{ '--cfg-lado': `${tamanho}px` }">
    <source :srcset="parada" media="(prefers-reduced-motion: reduce)" type="image/png">
    <img class="cfg__img" :src="animada" :alt="descricao" :width="tamanho" :height="tamanho" loading="lazy" decoding="async">
  </picture>
</template>

<style scoped>
.cfg { display: block; width: var(--cfg-lado); height: var(--cfg-lado); flex: none; }
.cfg__img {
  display: block; width: 100%; height: 100%; object-fit: contain;
  animation: cfg-chegar var(--nu-dur-lenta) var(--nu-ease-saida) both;
}
@keyframes cfg-chegar { from { opacity: 0; transform: scale(.86) rotate(-4deg); } }
@media (prefers-reduced-motion: reduce) {
  .cfg__img { animation: none; }
}
</style>
