<script setup lang="ts">
// O fecho das páginas de mercado (setores e Tesouro). Identidade nova
// (07/12/2026, docs/aportou/identidade-nova.md): o fecho do canvas é um cartão
// BRANCO com o botão azul, no lugar do painel cobalto com o corte gigante (o
// azul de borda a borda é só o topo da página; dois painéis azuis na mesma tela
// brigavam). Título de seção (30px, 500), o apoio em cinza, a pílula azul com a
// seta simples e a segunda chamada em link. Textos e destinos iguais.
// C1Folha (07/12/2026): o botão principal também aceita `{ label; gesto }`:
// o visitante vê a folha de conta com o gesto do assunto; quem já tem conta
// segue para `comConta`, o destino de antes.
import type { GestoDaPagina } from '~/composables/useCadastroFolha'

type Chamada = { label: string; to: string } | { label: string; gesto: GestoDaPagina; comConta?: string }
withDefaults(defineProps<{
  eyebrow?: string
  primary: Chamada
  secondary?: Chamada
  /** aceito por compatibilidade: a faixa bege de borda a borda saiu (identidade nova) */
  fundo?: 'pagina' | 'faixa'
}>(), { eyebrow: undefined, secondary: undefined, fundo: 'pagina' })

const gestos = useGestoDaPagina()
function clicar(c: Chamada) {
  if ('gesto' in c) void gestos.pedir(c.gesto, c.comConta)
}
</script>

<template>
  <section class="mfe">
    <div v-revelar class="mfe__cartao nu-cartao-b">
      <div class="mfe__texto">
        <p v-if="eyebrow" class="nu-secao__rotulo">{{ eyebrow }}</p>
        <h2 class="nu-secao__titulo mfe__h2"><slot name="title" /></h2>
        <p v-if="$slots.subtitle" class="nu-secao__dek mfe__p"><slot name="subtitle" /></p>
      </div>
      <div class="mfe__acao">
        <NuBotaoSeta :to="'to' in primary ? primary.to : undefined" tamanho="m" @click="clicar(primary)">{{ primary.label }}</NuBotaoSeta>
        <NuLinkSeta v-if="secondary" :to="'to' in secondary ? secondary.to : undefined" @click="clicar(secondary)">{{ secondary.label }}</NuLinkSeta>
      </div>
    </div>
  </section>
</template>

<style scoped>
.mfe { padding: var(--nu-respiro-secao) var(--nu-coluna); }
.mfe__cartao {
  padding: clamp(24px, 3vw, 40px); display: flex; align-items: center; justify-content: space-between; gap: 24px 48px; flex-wrap: wrap;
}
.mfe__texto { flex: 1 1 440px; min-width: min(300px, 100%); display: flex; flex-direction: column; gap: 8px; }
.mfe__h2 { max-width: 24ch; }
.mfe__p { max-width: 52ch; }
.mfe__acao { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; font-size: 15px; }
@media (max-width: 560px) {
  .mfe__cartao { padding: 20px; }
  .mfe__acao, .mfe__acao :deep(.nbs) { width: 100%; }
  .mfe__acao :deep(.nbs) { display: flex; }
}
</style>
