<script setup lang="ts">
/**
 * Uma sanfona fechada com o texto de sempre (decisão do dono, 07/12/2026: o
 * desenho novo corta o texto, a página não). O título continua um <h2> (ou o
 * nível que vier); o conteúdo fica no HTML do servidor mesmo fechado.
 *
 * Segunda passada (08/12/2026): é o NuAcordeao da base (`nivel`, `fio`): a
 * mesma linha do FAQ (18px 600, 68px, o "+" creme de 32). Quem chama põe as
 * linhas no cartão com `.rsf-cartao` (o respiro de 28 dos lados do FAQ). A
 * tabela de dentro (RankTable, RankTesouroTable, RecorteLista) vai `solto`:
 * nada de cartão dentro de cartão.
 */
const props = withDefaults(defineProps<{ titulo: string; nivel?: 'h2' | 'h3'; aberta?: boolean }>(), { nivel: 'h2', aberta: false })
const aberto = ref(props.aberta)
</script>

<template>
  <NuAcordeao v-model:aberto="aberto" :nivel="nivel" fio class="rsf">
    <template #titulo>{{ titulo }}</template>
    <div class="rsf__corpo"><slot /></div>
  </NuAcordeao>
</template>

<style scoped>
.rsf:last-child { border-bottom: 0; }
.rsf__corpo { max-width: 720px; color: var(--nu-gray); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.6; }
@media (max-width: 640px) { .rsf__corpo { font-size: 15.5px; } }
</style>

<style>
/* o cartão das sanfonas (global: quem chama só põe a classe): o do FAQ */
.rsf-cartao { padding: 4px 28px; background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra); }
/* a tabela de dentro ocupa a largura toda (global: o :has com escopo não acha o filho) */
.rsf .rsf__corpo:has(.ntc, .rkt) { max-width: none; }
@media (max-width: 640px) { .rsf-cartao { padding: 4px 20px; } }
</style>
