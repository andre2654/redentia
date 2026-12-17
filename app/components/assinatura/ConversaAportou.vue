<script setup lang="ts">
import { CONVERSAS } from '~/content/home/conversas'

const props = defineProps<{ assunto: keyof typeof CONVERSAS, compacta?: boolean; exemplo?: { pergunta: string; destaque: string; detalhe: string } | null }>()
const reacoes = {
  queda: 'de_olho', risco: 'pensando', proventos: 'caiu_na_conta', indo: 'bandeira_no_topo', somado: 'joinha',
} as const
const cena = computed(() => props.exemplo ?? CONVERSAS[props.assunto])
function moeda(texto: string) {
  return texto.replace(/R\$ (?=\d)/g, 'R$\u00a0')
}
</script>

<template>
  <div class="cap" :class="{ 'cap--compacta': compacta }">
    <div class="cap__topo">
      <HomeNovaEmblema :tamanho="compacta ? 24 : 34" />
      <strong>Aportou</strong>
      <span class="cap__canal">WhatsApp · Exemplo</span>
    </div>
    <div class="cap__falas" aria-live="polite" aria-atomic="true">
      <div :key="assunto" class="cap__cena">
        <div v-if="!exemplo && assunto === 'proventos'" class="cap__resposta"><strong>Entraram R$ 150,62 de GARE11.</strong></div>
        <div class="cap__pergunta">{{ moeda(cena.pergunta) }}</div>
        <div class="cap__fim">
          <div class="cap__resposta"><strong>{{ moeda(cena.destaque) }}</strong> {{ moeda(cena.detalhe) }}</div>
          <ChatFigurinha breve :chave="reacoes[assunto]" :tamanho="64" aria-hidden="true" />
        </div>
      </div>
    </div>
    <slot />
  </div>
</template>

<style scoped>
.cap { width: 100%; max-width: 410px; border-radius: 18px; background: var(--nu-hn-creme); color: var(--nu-hn-tinta); box-shadow: var(--nu-hn-sombra-aviso); text-align: left; overflow: hidden; font: 400 16px/1.4 var(--nu-font); font-variant-numeric: tabular-nums; }
.cap__topo { display: flex; align-items: center; gap: 9px; padding: 16px 20px; border-bottom: 1px solid var(--nu-hn-fio); background: var(--nu-hn-branco); }
.cap__canal { margin-left: auto; color: var(--nu-hn-cinza-2); font-size: 13px; }
.cap__canal::before { content: ''; display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--nu-hn-zap); margin-right: 6px; }
.cap__cena { display: flex; flex-direction: column; gap: inherit; }
.cap__fim { display: flex; flex-direction: column; align-items: flex-start; gap: 5px; }
.cap__fim :deep(.cfg) { width: 58px; height: auto; aspect-ratio: 1; }
.cap--compacta .cap__fim :deep(.cfg) { width: 48px; }
@media (prefers-reduced-motion: no-preference) {
  .cap__cena > * { animation: cap-chegar .32s var(--nu-ease-saida) backwards; transform-origin: bottom left; }
  .cap__cena .cap__pergunta { transform-origin: bottom right; }
  .cap__cena > :nth-child(2) { animation-delay: .14s; }
  .cap__cena > :nth-child(3) { animation-delay: .28s; }
  .cap__fim :deep(.cfg) { animation: cap-chegar .36s .32s var(--nu-ease-saida) backwards; }
}
@keyframes cap-chegar { from { opacity: 0; transform: translateY(8px) scale(.91); } }
.cap__falas { display: flex; flex-direction: column; gap: 12px; padding: 22px 18px; background: var(--nu-fundo-conversa); }
.cap:not(.cap--compacta) .cap__falas { min-height: 190px; justify-content: center; }
.cap__pergunta, .cap__resposta { padding: 12px 15px; border-radius: 14px; max-width: 90%; box-shadow: 0 1px 1px var(--nu-hn-fio-2); }
.cap__pergunta { align-self: flex-end; border-bottom-right-radius: 3px; background: var(--nu-hn-mensagem); }
.cap__resposta { align-self: flex-start; border-bottom-left-radius: 3px; background: var(--nu-hn-branco); }
.cap__resposta strong { display: block; font-size: 1.12em; margin-bottom: 3px; }
.cap--compacta { max-width: 100%; border-radius: 12px; font-size: 14px; box-shadow: inset 0 0 0 1px var(--nu-hn-fio); background: var(--nu-fundo-conversa); }
.cap--compacta .cap__falas { padding: 12px 12px 8px; gap: 8px; }
.cap--compacta .cap__topo { font-size: 14px; padding: 10px 12px; background: var(--nu-white); border: 0; }
.cap--compacta .cap__pergunta, .cap--compacta .cap__resposta { padding: 8px 11px; }
.cap--compacta .cap__resposta strong { display: inline; font-size: inherit; }
@media (max-width: 480px) {
  .cap { font-size: 15px; }
  .cap:not(.cap--compacta) .cap__falas { min-height: 146px; }
  .cap__topo { padding: 11px 14px; gap: 6px; }
  .cap__falas { padding: 14px 12px; gap: 9px; }
  .cap__pergunta, .cap__resposta { padding: 9px 12px; max-width: 96%; }
  .cap--compacta { font-size: 14px; }
  .cap__canal { font-size: 12px; }
}
</style>
