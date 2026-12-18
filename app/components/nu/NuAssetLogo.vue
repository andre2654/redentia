<script setup lang="ts">
// Logo REAL do ativo com fallback pro tile de letra colorido — padrão do PR7
// pós-batch (UX do dono 2026-07-11), extraído do HomePositions no PR8 pra
// /carteira reusar (posições e movimentações). Fonte: icons.brapi.dev (a
// mesma da tabela `tickers` do backend); 404/erro → tile de letra (design
// original). Cores SEMPRE via var(--nu-*) passadas por prop.
const props = defineProps<{
  ticker: string
  letter: string
  tileBg: string
  tileFg: string
  /** lado em px (design: 40 nas posições, 48 nas movimentações, 52 na Home) */
  size?: number
  /** radius em px (design: 12 p/ 40px, 14 p/ 48px, 16 p/ 52px) */
  radius?: number
  /**
   * URL pronta do ícone (o chat-service manda em `cartao.icone`, 06/12/2026).
   * Vindo, é ela que vale e o ativo é elegível mesmo sem forma da B3 (o
   * servidor já sabe que o ícone existe); erro cai no tile de letra igual.
   */
  src?: string
  /**
   * O ticker já está escrito ao lado: o logo é enfeite, alt vazio e fora da
   * árvore de acessibilidade (senão o leitor de tela lê "PETR4 PETR4").
   */
  decorativo?: boolean
}>()

const failed = ref(false)
// font-size da letra por tamanho — valores EXATOS do design (40→15, 48→17,
// 52→19 na Home); tamanho fora do mapa cai numa proporção equivalente.
const FONT: Record<number, number> = { 40: 15, 48: 17, 52: 19 }
const fontPx = computed(() => FONT[props.size ?? 40] ?? Math.round((props.size ?? 40) * 0.36))
const pronta = computed(() => (props.src && /^https?:\/\//i.test(props.src) ? props.src : ''))
// Auditoria #62: com APORTOU_LOGOS_PELO_DOMINIO=1 no build, a mesma logo pelo próprio domínio
// (server/routes/logo-ativo, repasse do icons.brapi.dev byte a byte); desligado, como sempre
const PELO_DOMINIO = typeof __APORTOU_LOGOS_PELO_DOMINIO__ !== 'undefined' && __APORTOU_LOGOS_PELO_DOMINIO__
const src = computed(() => pronta.value || (PELO_DOMINIO
  ? `/logo-ativo/${encodeURIComponent(props.ticker.toUpperCase())}.svg`
  : `https://icons.brapi.dev/icons/${encodeURIComponent(props.ticker.toUpperCase())}.svg`))
// Tickers não-B3 (Tesouro, CDB, cripto, saldo) não têm ícone na Brapi — vai
// direto pro tile de letra sem tentar request fadado a 404. Quem tenta é quem
// tem forma de ticker da B3, pela regra única do utils/tickerClass.ts: uma
// letra, três letras ou dígitos e um ou dois dígitos no fim. Até 13/11/2026 a
// regra daqui pedia quatro LETRAS antes do número e deixava só com a letra
// quem tem dígito no meio e tem ícone no serviço: B3SA3 (a própria B3) e BDRs
// como M1TA34.
const eligible = computed(() => !!pronta.value || symbolShape(props.ticker) === 'b3')
const showImg = computed(() => eligible.value && !failed.value)
// Um erro no HTML do servidor pode ocorrer antes de o Vue ligar o @error.
const caixa = ref<HTMLElement>()
onMounted(() => {
  const img = caixa.value?.querySelector('img')
  if (img?.complete && !img.naturalWidth) failed.value = true
})
watch(src, () => { failed.value = false })
</script>

<template>
  <span
    ref="caixa" class="nal"
    :aria-hidden="decorativo ? 'true' : undefined"
    :style="{
      width: `${size ?? 40}px`, height: `${size ?? 40}px`,
      borderRadius: `${radius ?? 12}px`,
      fontSize: `${fontPx}px`,
      ...(showImg ? {} : { background: tileBg, color: tileFg }),
    }"
  >
    <img
      v-if="showImg" :src="src" :alt="decorativo ? '' : ticker" class="nal__img"
      loading="lazy" @error="failed = true"
    >
    <template v-else>{{ letter }}</template>
  </span>
</template>

<style scoped>
.nal {
  flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
  font-weight: var(--nu-w-forte); overflow: hidden; background: var(--nu-cream);
}
.nal__img { width: 100%; height: 100%; object-fit: cover; display: block; }
</style>
