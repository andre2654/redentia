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
// SEGUNDA PASSADA (08/12/2026): o fecho do site todo (tese, MCP, como funciona
// também). `rotulo` (o rótulo azul acima do título; `eyebrow` continua aceito),
// `link` (o link de texto; `secondary` continua aceito), `aviso` (a linha de 13px
// cinza embaixo: "Tese é estudo, não recomendação."), `variante` do botão (azul ·
// carvao: quando a tela já tem o seu azul), o slot `lado` (os logos do MCP, à
// direita do texto) e o respiro de 32 (era 40).
import type { GestoDaPagina } from '~/composables/useCadastroFolha'

// Ação (08/12/2026, a simulação): `{ label; acao }` é um botão que chama a função
// (abrir o resumo, imprimir) em vez de levar a um destino. `tituloTag` (h2 padrão;
// `p` onde a frase não é título de SEO) e `respiro` (`secao` padrão; `bloco` nas
// telas de dados: 72 em cima, nada embaixo).
type Chamada = { label: string; to: string } | { label: string; gesto: GestoDaPagina; comConta?: string } | { label: string; acao: () => void }
const props = withDefaults(defineProps<{
  eyebrow?: string
  rotulo?: string
  primary: Chamada
  secondary?: Chamada
  link?: Chamada
  aviso?: string
  variante?: 'azul' | 'carvao'
  /** aceito por compatibilidade: a faixa bege de borda a borda saiu (identidade nova) */
  fundo?: 'pagina' | 'faixa'
  tituloTag?: 'h2' | 'h3' | 'p'
  respiro?: 'secao' | 'bloco'
}>(), { eyebrow: undefined, rotulo: undefined, secondary: undefined, link: undefined, aviso: undefined, variante: 'azul', fundo: 'pagina', tituloTag: 'h2', respiro: 'secao' })
const segunda = computed(() => props.link ?? props.secondary)
const rotuloAcima = computed(() => props.rotulo ?? props.eyebrow)

const gestos = useGestoDaPagina()
function clicar(c: Chamada) {
  if ('gesto' in c) void gestos.pedir(c.gesto, c.comConta)
  else if ('acao' in c) c.acao()
}
</script>

<template>
  <section class="mfe" :class="{ 'mfe--bloco': respiro === 'bloco' }">
    <div v-revelar class="mfe__cartao nu-cartao-b">
      <div class="mfe__texto">
        <p v-if="rotuloAcima" class="nu-secao__rotulo">{{ rotuloAcima }}</p>
        <component :is="tituloTag" class="nu-secao__titulo mfe__h2"><slot name="title" /></component>
        <p v-if="$slots.subtitle" class="nu-secao__dek mfe__p"><slot name="subtitle" /></p>
        <p v-if="aviso" class="mfe__aviso">{{ aviso }}</p>
      </div>
      <div v-if="$slots.lado" class="mfe__lado"><slot name="lado" /></div>
      <div class="mfe__acao">
        <NuBotaoSeta :to="'to' in primary ? primary.to : undefined" :variante="variante" tamanho="m" @click="clicar(primary)">{{ primary.label }}</NuBotaoSeta>
        <NuLinkSeta v-if="segunda" :to="'to' in segunda ? segunda.to : undefined" @click="clicar(segunda)">{{ segunda.label }}</NuLinkSeta>
      </div>
    </div>
  </section>
</template>

<style scoped>
.mfe { padding: var(--nu-respiro-secao) var(--nu-coluna); }
.mfe--bloco { padding: var(--nu-respiro-bloco) var(--nu-coluna) 0; }
.mfe__cartao {
  padding: clamp(24px, 3vw, 32px); display: flex; align-items: center; justify-content: space-between; gap: 24px 48px; flex-wrap: wrap;
}
.mfe__texto { flex: 1 1 440px; min-width: min(300px, 100%); display: flex; flex-direction: column; gap: 8px; }
.mfe__h2 { max-width: 24ch; }
.mfe__p { max-width: 52ch; }
.mfe__aviso { margin: 4px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.mfe__lado { flex: 0 1 auto; display: flex; align-items: center; }
.mfe__acao { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; font-size: 15px; }
@media (max-width: 560px) {
  .mfe__cartao { padding: 20px; }
  .mfe__acao, .mfe__acao :deep(.nbs) { width: 100%; }
  .mfe__acao :deep(.nbs) { display: flex; }
}
</style>
