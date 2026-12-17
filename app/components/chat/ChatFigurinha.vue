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
  breve?: boolean
}>(), { alt: undefined, base: '/figurinhas', tamanho: 160 })

/** o que cada uma mostra, para quem não vê a imagem */
// (leva 3, 06/12/2026: a bandeirinha ganhou rosto e um repertório de reações de meme)
const DESCRICAO: Record<Figurinha, string> = {
  rindo: 'Figurinha: a bandeirinha da Aportou chorando de rir. "kkkk"',
  chorando: 'Figurinha: a bandeirinha num choro de brincadeira, com cachoeiras de lágrimas',
  chocado: 'Figurinha: a bandeirinha de olhos arregalados e boca aberta, em choque',
  apaixonado: 'Figurinha: a bandeirinha com olhos de coração, flutuando',
  pensando: 'Figurinha: a bandeirinha pensando, com a mão no queixo e reticências',
  piscadinha: 'Figurinha: a bandeirinha dando uma piscadinha com sorriso de canto',
  comemorando: 'Figurinha: a bandeirinha pulando no meio do confete. "eba!"',
  rico: 'Figurinha: a bandeirinha de óculos escuros com notas voando, pose de rica',
  pobre: 'Figurinha: a bandeirinha murcha, de bolsos vazios e uma mosca rodando. "tô liso"',
  nervoso: 'Figurinha: a bandeirinha suando e de dentes cerrados, olhando um gráfico tremer',
  dormindo: 'Figurinha: a bandeirinha cochilando, com uma bolha de sono e "z"',
  joinha: 'Figurinha: a bandeirinha sorrindo e fazendo joinha',
  vergonha: 'Figurinha: a bandeirinha corada, de sorriso amarelo e uma gota de suor',
  de_olho: 'Figurinha: a bandeirinha espiando por cima do muro, desconfiada',
  oi: 'Figurinha: a bandeirinha acenando. "oi!"',
  caiu_na_conta: 'Figurinha: moedas caindo na carteira e a bandeirinha rindo. "caiu na conta"',
  chuva_de_dinheiro: 'Figurinha: chuva de moedas e notas em volta da bandeirinha apaixonada. "que mês!"',
  bandeira_no_topo: 'Figurinha: a bandeirinha feliz no topo da montanha. "no topo!"',
  quase_la: 'Figurinha: a bandeirinha decidida, quase na linha de chegada. "quase lá!"',
  aportou: 'Figurinha: um barquinho com a bandeirinha sorridente de vela chegando ao cais. "aportou!"',
  sequencia: 'Figurinha: degraus subindo, uma bandeirinha em cada. "mais um mês!"',
  bom_descanso: 'Figurinha: a bandeirinha cochilando no pôr do sol. "bom descanso"',
  ops: 'Figurinha: a bandeirinha tropeça, se assusta e volta ao lugar sem graça. "ops"',
}

// Na demonstração e no cadastro, a reação volta à imagem estática depois
// de alguns segundos. A conversa normal mantém o repertório original.
const imagem = ref<HTMLImageElement>()
const terminou = ref(false)
let pausa: ReturnType<typeof setTimeout> | undefined
function aoCarregar() {
  if (!props.breve || !imagem.value?.currentSrc.endsWith('.webp')) return
  clearTimeout(pausa)
  pausa = setTimeout(() => { terminou.value = true }, 4000)
}
onMounted(() => { if (imagem.value?.complete) aoCarregar() })
onBeforeUnmount(() => clearTimeout(pausa))
const raiz = computed(() => props.base.replace(/\/+$/, ''))
// Derivados web para as reações pequenas. O chat com base externa conserva o original.
const pequenas = new Set(['de_olho', 'pensando', 'caiu_na_conta', 'bandeira_no_topo', 'joinha', 'comemorando', 'oi', 'piscadinha', 'quase_la'])
const pasta = computed(() => props.breve && props.tamanho <= 88 && raiz.value === '/figurinhas' && pequenas.has(props.chave)
  ? '/figurinhas/web' : raiz.value)
const animada = computed(() => `${pasta.value}/${props.chave}.webp`)
const parada = computed(() => `${pasta.value}/${props.chave}.png`)
const descricao = computed(() => props.alt?.trim() || DESCRICAO[props.chave])
</script>

<template>
  <picture class="cfg" :style="{ '--cfg-lado': `${tamanho}px` }">
    <source :srcset="parada" media="(prefers-reduced-motion: reduce)" type="image/png">
    <img ref="imagem" class="cfg__img" :src="terminou ? parada : animada" @load="aoCarregar" :alt="descricao" :width="tamanho" :height="tamanho" loading="lazy" decoding="async">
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
