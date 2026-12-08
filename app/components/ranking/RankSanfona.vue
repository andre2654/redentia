<script setup lang="ts">
/**
 * Uma sanfona fechada com o texto de sempre (decisão do dono, 07/12/2026: o
 * desenho novo corta o texto, a página não). O título continua um <h2> (ou o
 * nível que vier), dentro do <summary>; o conteúdo fica no HTML do servidor
 * mesmo fechado, como em todo <details>.
 *
 * Repasse da identidade (07/12/2026): a linha é a do FAQ logo acima
 * (NuFaqAccordion): pergunta de 18px 600 numa linha de 68px, o "+" no círculo
 * creme de 32px que vira "−" ao abrir, a resposta em 17px cinza. Quem chama
 * põe as linhas no cartão com `.rsf-cartao` (o respiro de 28 dos lados do
 * FAQ). A tabela que mora dentro (RankTable, RankTesouroTable) perde o cartão
 * próprio e vira um painel de fio creme: nada de cartão branco dentro de
 * cartão branco.
 */
const props = withDefaults(defineProps<{ titulo: string; nivel?: 'h2' | 'h3'; aberta?: boolean }>(), { nivel: 'h2', aberta: false })
const aberto = ref(props.aberta)
function trocou(e: Event) { aberto.value = (e.target as HTMLDetailsElement).open }
</script>

<template>
  <details class="rsf" :open="aberta || undefined" @toggle="trocou">
    <summary class="rsf__cab">
      <component :is="nivel" class="rsf__titulo">{{ titulo }}</component>
      <NuMais :tamanho="32" :aberto="aberto" class="rsf__mais" />
    </summary>
    <div class="rsf__corpo"><slot /></div>
  </details>
</template>

<style scoped>
.rsf { border-top: 1px solid var(--nu-painel-fio); }
.rsf:first-child { border-top: 0; }
.rsf__cab {
  position: relative; display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 68px; padding: 20px 0;
  cursor: pointer; list-style: none; -webkit-tap-highlight-color: transparent;
}
.rsf__cab::-webkit-details-marker { display: none; }
.rsf__cab:focus-visible { outline: none; }
.rsf__cab:focus-visible::after {
  content: ''; position: absolute; inset: 8px -8px; border-radius: var(--nu-r-chip); pointer-events: none;
  outline: 3px solid var(--nu-blue); outline-offset: 0;
}
.rsf__titulo {
  margin: 0; min-width: 0; font-size: 18px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.35; color: var(--nu-ink);
  transition: color var(--nu-dur-media) var(--nu-ease-cor);
}
.rsf__cab:hover .rsf__titulo { color: var(--nu-blue-text); }
.rsf__cab:hover .rsf__mais { background-color: var(--nu-band); color: var(--nu-ink); }
.rsf__mais { flex: none; }
.rsf__corpo {
  max-width: 720px; padding: 0 48px 24px 0; color: var(--nu-gray); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.6;
  animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida);
}
/* a tabela de dentro: a largura toda, e o painel de fio creme no lugar do cartão */
.rsf__corpo :deep(:is(.rkt, .rtt)) { box-shadow: inset 0 0 0 1px var(--nu-painel-fio); border-radius: var(--nu-r-cartao-p); }
@media (max-width: 640px) {
  .rsf__cab { min-height: 60px; padding: 16px 0; }
  .rsf__titulo { font-size: 16px; }
  .rsf__corpo { padding-right: 0; font-size: 15.5px; }
}
@media (prefers-reduced-motion: reduce) { .rsf__corpo { animation: none; } }
</style>

<style>
/* o cartão das sanfonas (global: quem chama só põe a classe): o do FAQ */
.rsf-cartao { padding: 4px 28px; background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra); }
/* a tabela de dentro ocupa a largura toda (global: o :has com escopo não acha o filho) */
.rsf > .rsf__corpo:has(.rkt, .rtt) { max-width: none; padding-right: 0; }
@media (max-width: 640px) { .rsf-cartao { padding: 2px 20px; border-radius: 20px; } }
</style>
