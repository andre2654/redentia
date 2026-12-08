<script setup lang="ts">
/**
 * NuVejaTambem: o "Veja também" de verdade (segunda passada, 08/12/2026), em
 * três formas, com o título no nível que a página pedir:
 *
 *   forma="grade"  cartões (NuCartaoLink) na .nu-grade-cartoes: "Outros rankings",
 *                  "Continue a análise", "Outras calculadoras" (R1Rankings)
 *   forma="linha"  uma linha: "Veja também" 14px cinza + links 14px 600 azuis com chevron,
 *                  que quebram (o pé do ZPrecoTeto)
 *   forma="lista"  linhas de 52 (NuLinhaLink) com o ícone pelo destino (A1Ativo, D1Dividendos)
 *
 *   <NuVejaTambem forma="grade" titulo="Outros rankings" nivel="h2" :itens="[{ titulo, texto, to }]" />
 *   <NuVejaTambem forma="linha" :itens="[{ titulo: 'Juros compostos', to: '/calculadora/juros-compostos' }]" />
 *   <NuVejaTambem :links="veja" />        (o de antes: a lista do /asset, sem mudança)
 *
 * Props
 *   itens      { titulo, texto?, to, icone? }[]
 *   links      { href, label }[]: o formato antigo (vira `itens`); sem `forma`, sai a lista de antes
 *   forma      grade · linha · lista
 *   titulo     o título do bloco (padrão "Veja também")
 *   nivel      h2 · h3 · p (padrão p: o bloco mora no fim de muitas páginas e não soma título.
 *              Onde o título é H2 de SEO, passe nivel="h2"; na lista, o H2 sai no
 *              tamanho de seção, .nu-secao__titulo 30/24, como na grade)
 *   dek        o apoio cinza (grade)
 *   visiveis   lista: quantos aparecem; o resto abre no "Mais N links" (no HTML do servidor)
 *   colunas    lista: 1 (padrão) ou 2
 *   tag        grade: a tag do título de cada cartão (span por padrão; h3 onde já era H3)
 *   regua      a margem da coluna e o respiro de bloco (padrão: sim, como antes)
 */
type Item = { titulo: string; texto?: string; to: string; icone?: 'calc' | 'cal' | 'sobe' | 'barras' | 'papel' }
const props = withDefaults(defineProps<{
  links?: { href: string; label: string }[]
  itens?: Item[]
  forma?: 'grade' | 'linha' | 'lista'
  titulo?: string
  nivel?: 'h2' | 'h3' | 'p'
  dek?: string
  visiveis?: number
  colunas?: 1 | 2
  tag?: 'span' | 'h3' | 'h4'
  regua?: boolean
}>(), { titulo: 'Veja também', nivel: 'p', colunas: 1, tag: 'span', regua: true })

const todos = computed<Item[]>(() => props.itens ?? (props.links ?? []).map((l) => ({ titulo: l.label, to: l.href })))
const legado = computed(() => !props.forma && !props.itens && !!props.links)
const vistos = computed(() => (props.visiveis ? todos.value.slice(0, props.visiveis) : todos.value))
const resto = computed(() => (props.visiveis ? todos.value.slice(props.visiveis) : []))
const idTitulo = useId()
</script>

<template>
  <section v-if="todos.length" class="nvt" :class="[`nvt--${legado ? 'legado' : (forma ?? 'lista')}`, { 'nvt--regua': regua }]" :aria-labelledby="legado ? undefined : idTitulo">
    <!-- o de antes: a lista do /asset, igual -->
    <AtivoVejaTambem v-if="legado" :links="links!" :visiveis="visiveis" />

    <template v-else-if="forma === 'linha'">
      <nav class="nvt__linha">
        <component :is="nivel" :id="idTitulo" class="nvt__rotulo-linha">{{ titulo }}</component>
        <NuLinkSeta v-for="i in todos" :key="i.to" :to="i.to" class="nvt__link">{{ i.titulo }}</NuLinkSeta>
      </nav>
    </template>

    <template v-else>
      <div class="nu-secao__cabeca nvt__cabeca">
        <div>
          <component :is="nivel" :id="idTitulo" :class="forma === 'grade' || nivel === 'h2' ? 'nu-secao__titulo' : 'nvt__titulo-lista'">{{ titulo }}</component>
          <p v-if="dek" class="nu-secao__dek">{{ dek }}</p>
        </div>
      </div>
      <ul v-if="forma === 'grade'" class="nu-grade-cartoes">
        <li v-for="i in todos" :key="i.to"><NuCartaoLink :to="i.to" :titulo="i.titulo" :texto="i.texto" :tag="tag" /></li>
      </ul>
      <template v-else>
        <ul class="nvt__lista" :class="{ 'nvt__lista--2': colunas === 2 }">
          <li v-for="i in vistos" :key="i.to"><NuLinhaLink :to="i.to" :rotulo="i.titulo" :apoio="i.texto" :icone="i.icone" auto /></li>
        </ul>
        <details v-if="resto.length" class="nvt__mais">
          <summary class="nu-secao__mais nu-secao__mais--p nvt__sum">Mais {{ resto.length }} {{ resto.length === 1 ? 'link' : 'links' }}</summary>
          <ul class="nvt__lista" :class="{ 'nvt__lista--2': colunas === 2 }">
            <li v-for="i in resto" :key="i.to"><NuLinhaLink :to="i.to" :rotulo="i.titulo" :apoio="i.texto" :icone="i.icone" auto /></li>
          </ul>
        </details>
      </template>
    </template>
  </section>
</template>

<style scoped>
/* na régua da coluna (a mesma do azul e das seções), com o respiro de bloco */
.nvt--regua { padding: var(--nu-respiro-bloco) var(--nu-coluna) 0; }
.nvt--regua.nvt--legado { padding: clamp(40px, 5vw, 64px) var(--nu-coluna) clamp(48px, 6vw, 72px); }
.nvt__cabeca { margin-bottom: var(--nu-respiro-titulo); }
.nvt--lista .nvt__cabeca { margin-bottom: 8px; }
.nvt__titulo-lista { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }

.nvt__linha { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 24px; font-size: 14px; }
.nvt__rotulo-linha { margin: 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); }
.nvt__link { font-size: 14px; }

.nvt__lista { list-style: none; margin: 0; padding: 0; border-bottom: 1px solid var(--nu-cartao-fio); }
.nvt__lista--2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px; }
.nvt__mais .nvt__lista { border-bottom: 0; }
.nvt__sum { margin-top: 6px; list-style: none; }
.nvt__sum::-webkit-details-marker { display: none; }
.nvt__mais[open] .nvt__sum::after { transform: rotate(-90deg); }
.nvt__sum::after { transform: rotate(90deg); }
@media (max-width: 640px) { .nvt__lista--2 { grid-template-columns: minmax(0, 1fr); } }
</style>
