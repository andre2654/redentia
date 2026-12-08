<script setup lang="ts">
// Renderiza uma lista de LegalBlock (p / list / subsection) com a prosa
// jurídica em tokens Nu. Recursivo: 'subsection' emite h3 + <LegalBlocks> dos
// próprios blocos; listas aninham 1 nível (children do item). `lede` engorda os
// parágrafos de abertura. Componente de apresentação puro — sem estado.
// Robustez (11/11/2026): peso e tracking por token; o texto segue em 17px/1,65.
// Segunda passada (08/12/2026): o corpo da .nu-prosa (--nu-fs-prosa, cinza); o
// marcador da lista em cinza tabular (era azul) e o recuo que cabe o "10."
// dentro da régua do texto; o H3 na escala de bloco, 36 em cima.
import type { LegalBlock } from '~/types/legal'

withDefaults(defineProps<{
  blocks: LegalBlock[]
  /** parágrafos de abertura (um pouco maiores/mais claros). */
  lede?: boolean
}>(), { lede: false })
</script>

<template>
  <template v-for="(b, i) in blocks" :key="i">
    <p v-if="b.kind === 'p'" class="lgb__p" :class="{ 'lgb__p--lede': lede }">
      <LegalText :value="b.text" />
    </p>

    <component
      :is="b.ordered === false ? 'ul' : 'ol'"
      v-else-if="b.kind === 'list'"
      class="lgb__list"
      :class="{ 'lgb__list--ul': b.ordered === false }"
    >
      <li v-for="(it, j) in b.items" :key="j" class="lgb__li">
        <LegalText :value="it.text" />
        <ol v-if="it.children?.length" class="lgb__list lgb__list--nested">
          <li v-for="(c, k) in it.children" :key="k" class="lgb__li">
            <LegalText :value="c.text" />
          </li>
        </ol>
      </li>
    </component>

    <div v-else-if="b.kind === 'subsection'" class="lgb__sub">
      <h3 :id="b.id" class="lgb__h3">{{ b.title }}</h3>
      <LegalBlocks :blocks="b.blocks" />
    </div>
  </template>
</template>

<style scoped>
.lgb__p {
  margin: 18px 0 0; color: var(--nu-gray-3);
  font-size: var(--nu-fs-prosa); font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.65; text-wrap: pretty;
}
.lgb__p--lede {
  color: var(--nu-gray-3); font-size: clamp(18px, 1.5vw, 19px); line-height: 1.55;
}

.lgb__list {
  margin: 18px 0 0; padding-left: 1.9em; list-style: decimal;
  display: flex; flex-direction: column; gap: 10px;
}
.lgb__list--ul { list-style: disc; }
.lgb__list--nested {
  margin: 12px 0 4px; list-style: lower-alpha; gap: 8px;
}
.lgb__li {
  color: var(--nu-gray-3); font-size: var(--nu-fs-prosa); font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.65;
  padding-left: 2px;
}
.lgb__li::marker { color: var(--nu-gray); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }

.lgb__sub { margin-top: 4px; }
.lgb__h3 {
  margin: 36px 0 0; color: var(--nu-ink);
  font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio);
  letter-spacing: -0.01em; line-height: 1.3; text-wrap: balance;
  scroll-margin-top: 32px;
}
@media (max-width: 640px) { .lgb__p, .lgb__li { font-size: 16px; } }
</style>
