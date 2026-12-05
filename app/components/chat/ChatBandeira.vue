<script setup lang="ts">
// A bandeirinha das peças da conversa (05/12/2026, brief dos motores 5.4): o
// corte azul do "t" do logo (public/logo-aportou.svg, o mesmo path do
// MarcaCorte), agora com haste, para ser fincada num ponto. Usos: no ponto
// atual da barra de meta (e apagada na chegada), hasteada no último ponto do
// gráfico de linha, marcando o caso central da faixa de cenário, grande e
// translúcida no fundo da retrospectiva, no primeiro do ranking e no pagamento
// já recebido do calendário.
// O símbolo NUNCA é espelhado nem invertido (decisão do dono pendente): na
// queda é a mesma bandeira, na cor de queda. A cor vem do token por prop.
// Com haste, a ponta de baixo da haste é o ponto marcado: quem posiciona põe
// a bandeira com o canto de baixo à esquerda no ponto (translate(0, -100%)).
withDefaults(defineProps<{
  /** largura do pano, em px */
  largura?: number
  /** a cor do pano (e da haste), sempre um var(--nu-*) */
  cor?: string
  /** com a haste embaixo, para fincar num ponto */
  haste?: boolean
  /** a bandeira da chegada, ainda não alcançada: só o contorno */
  apagada?: boolean
}>(), { largura: 18, cor: 'var(--nu-blue)', haste: false, apagada: false })
</script>

<template>
  <svg
    class="cbd" :class="{ 'cbd--apagada': apagada }"
    :viewBox.attr="haste ? '-3 -10 70 96' : '0 -9 66 54'"
    :width.attr="largura"
    :height.attr="Math.round(largura * (haste ? 96 / 70 : 54 / 66))"
    aria-hidden="true"
  >
    <rect v-if="haste" x="-3" y="-4" width="6" height="90" rx="3" :fill="apagada ? 'none' : cor" :stroke="apagada ? cor : 'none'" stroke-width="3" />
    <path
      d="M0 44 V0 H36 C48 0 58 -2 64 -8 C66 8 58 23 40 23 H25 C11 23 2 31 0 44 Z"
      :fill="apagada ? 'none' : cor" :stroke="apagada ? cor : 'none'" stroke-width="4" stroke-linejoin="round"
    />
  </svg>
</template>

<style scoped>
.cbd { display: block; flex: none; overflow: visible; }
.cbd--apagada { opacity: .55; }
</style>
