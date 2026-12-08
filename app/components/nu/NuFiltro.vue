<script setup lang="ts">
/**
 * NuFiltro: a fileira de pílulas de filtro (segunda passada, 08/12/2026; D1 e
 * R1). Cada opção é a `.nu-pilula--contorno` (32px, branca, fio creme); a
 * escolhida é carvão. Substitui rsl__pilula, agl__filtro, adv__chip, agm__chip,
 * RankTypeTabs e os chips de "papéis populares", "E se…" e os atalhos de slider
 * das calculadoras: UM chip por tela. O NuSegmentado (NuTrilho) fica para modo,
 * período e abas.
 *
 *   <NuFiltro v-model="filtro" :opcoes="[{ valor: 'todos', rotulo: 'Todos' }, { valor: 'acoes', rotulo: 'Ações', contagem: 31 }]" rotulo="Filtrar a agenda" />
 *   <NuFiltro como="link" :opcoes="[{ valor: 'dy', rotulo: 'Dividend yield', to: '/ranking/maiores-dividend-yield' }]" :model-value="atual" rotulo="Rankings">
 *     <template #fim><button class="nu-pilula nu-pilula--contorno">Mais rankings</button></template>
 *   </NuFiltro>
 *   <NuFiltro :opcoes="populares" :model-value="null" como="botao" rotulo="Papéis populares" @escolher="abrir" />   (atalhos: nenhuma fica acesa)
 *
 * Props
 *   opcoes      { valor, rotulo, contagem?, to?, desabilitada? }[]
 *   modelValue  o valor escolhido (v-model); null: nenhuma acesa (os atalhos)
 *   como        botao (padrão; aria-pressed) · link (NuxtLink com `to`; a escolhida leva aria-current="page")
 *   rotulo      o nome do grupo para o leitor de tela
 *   rola        no celular a fileira rola de lado e sangra até a borda (padrão: sim); false quebra a linha
 * Eventos: update:modelValue (botão), escolher (sempre, com o valor).
 * Slot `fim`: depois da última pílula (o "Mais rankings ▾").
 */
type Opcao = { valor: string | number; rotulo: string; contagem?: number | null; to?: string; desabilitada?: boolean }
const props = withDefaults(defineProps<{
  opcoes: readonly Opcao[]
  modelValue?: string | number | null
  como?: 'botao' | 'link'
  rotulo?: string
  rola?: boolean
}>(), { modelValue: null, como: 'botao', rotulo: undefined, rola: true })
const emit = defineEmits<{ 'update:modelValue': [valor: string | number]; escolher: [valor: string | number] }>()

function escolher(o: Opcao) {
  if (o.desabilitada) return
  emit('escolher', o.valor)
  if (props.como === 'botao') emit('update:modelValue', o.valor)
}
</script>

<template>
  <div class="nfi" :class="{ 'nfi--rola': rola }" role="group" :aria-label="rotulo">
    <template v-for="o in opcoes" :key="o.valor">
      <NuxtLink
        v-if="como === 'link' && o.to" :to="o.to" class="nu-pilula nu-pilula--contorno nfi__op"
        :aria-current="o.valor === modelValue ? 'page' : undefined" @click="escolher(o)"
      >{{ o.rotulo }}<span v-if="o.contagem != null" class="nfi__n">{{ o.contagem }}</span></NuxtLink>
      <button
        v-else type="button" class="nu-pilula nu-pilula--contorno nfi__op" :disabled="o.desabilitada || undefined"
        :aria-pressed="modelValue === null ? undefined : o.valor === modelValue" @click="escolher(o)"
      >{{ o.rotulo }}<span v-if="o.contagem != null" class="nfi__n">{{ o.contagem }}</span></button>
    </template>
    <slot name="fim" />
  </div>
</template>

<style scoped>
.nfi { display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; }
.nfi__op { flex: none; }
/* o toque de 44px em volta da pílula de 32 */
.nfi__op { position: relative; }
.nfi__op::before { content: ''; position: absolute; inset: -6px 0; }
.nfi__n { color: var(--nu-gray); font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; }
.nfi__op[aria-pressed="true"] .nfi__n, .nfi__op[aria-current="page"] .nfi__n { color: var(--nu-on-dark-2); }
@media (max-width: 760px) {
  /* rola de lado e sangra até a borda da tela (a régua da coluna fica no primeiro item) */
  .nfi--rola {
    flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain;
    margin-inline: calc(var(--nu-coluna) * -1); padding: 6px var(--nu-coluna);
    scroll-padding-inline: var(--nu-coluna);
  }
  .nfi--rola::-webkit-scrollbar { display: none; }
}
</style>
