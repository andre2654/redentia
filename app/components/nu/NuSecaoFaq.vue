<script setup lang="ts">
/**
 * NuSecaoFaq: a seção de perguntas do site (segunda passada, 08/12/2026): o
 * título de seção à esquerda (30px, o mesmo H2 de antes), o dek, e o cartão
 * branco do NuFaqAccordion embaixo. Um formato só (eram cinco: título em cima,
 * título ao lado com botão, H2 dentro do artigo, cada um com um rótulo). Sem
 * botão de conversa: a conversa mora no canto (identidade-nova.md §7c). Emite
 * o FAQPage como o NuFaqAccordion sempre fez.
 *
 *   <NuSecaoFaq titulo="Perguntas frequentes" :itens="faq" />
 *   <NuSecaoFaq titulo="Dúvidas sobre o Tesouro" tag="h3" dek="…" :itens="faq" :visiveis="6" lado />
 *
 * Props
 *   titulo      o título (texto do H2 de antes; ou o slot `titulo`)
 *   tag         h2 (padrão) · h3
 *   dek         o apoio cinza (ou o slot `dek`)
 *   rotulo      o rótulo azul de 14px acima do título (opcional)
 *   itens       { q, a, link? }[]
 *   visiveis    quantas ficam à vista; o resto abre no "Ver as N perguntas" (no HTML do servidor)
 *   lado        o título à esquerda e o cartão à direita (320px + o resto) no computador,
 *               como as calculadoras e a preço teto; no celular empilha
 *   schema      false: não emite o FAQPage (quem chama emite um só)
 *   regua       põe a seção na régua da coluna (padding-inline: var(--nu-coluna))
 *   primeira    a 1ª seção depois do topo: 96 em cima, não 112
 */
import type { NuFaqItem } from '~/types/market'

const props = withDefaults(defineProps<{
  titulo?: string
  tag?: 'h2' | 'h3'
  dek?: string
  rotulo?: string
  itens: NuFaqItem[]
  visiveis?: number
  lado?: boolean
  schema?: boolean
  regua?: boolean
  primeira?: boolean
  nivelPergunta?: 'div' | 'h3' | 'h4'
}>(), { tag: 'h2', visiveis: undefined, lado: false, schema: true, regua: false, primeira: false, nivelPergunta: 'div' })

const todas = ref(false)
const corta = computed(() => props.visiveis != null && props.itens.length > props.visiveis)
const idTitulo = useId()
const idLista = useId()
</script>

<template>
  <section class="nsf nu-secao" :class="{ 'nsf--lado': lado, 'nsf--regua': regua, 'nu-secao--primeira': primeira }" :aria-labelledby="idTitulo">
    <div class="nsf__cabeca">
      <div class="nsf__textos">
        <p v-if="rotulo" class="nu-secao__rotulo">{{ rotulo }}</p>
        <component :is="tag" :id="idTitulo" class="nu-secao__titulo"><slot name="titulo">{{ titulo }}</slot></component>
        <div v-if="dek || $slots.dek" class="nu-secao__dek nsf__dek"><slot name="dek">{{ dek }}</slot></div>
      </div>
      <button v-if="corta" type="button" class="nu-secao__mais nsf__mais" :aria-expanded="todas" :aria-controls="idLista" @click="todas = !todas">
        {{ todas ? 'Ver menos perguntas' : `Ver as ${itens.length} perguntas` }}
      </button>
    </div>
    <NuFaqAccordion :id="idLista" class="nsf__cartao" :items="itens" :schema="schema" :visiveis="visiveis" :abertas="todas" :nivel-pergunta="nivelPergunta" />
  </section>
</template>

<style scoped>
.nsf--regua { padding-inline: var(--nu-coluna); }
.nsf__cabeca { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px 24px; flex-wrap: wrap; margin-bottom: var(--nu-respiro-titulo); }
.nsf__textos { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.nsf__dek :deep(p) { margin: 0; }
@media (min-width: 1024px) {
  .nsf--lado { display: grid; grid-template-columns: 320px minmax(0, 1fr); gap: 72px; align-items: start; }
  .nsf--lado .nsf__cabeca { flex-direction: column; align-items: flex-start; margin-bottom: 0; }
}
</style>
