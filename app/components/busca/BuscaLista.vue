<script setup lang="ts">
import type { BuscaGrupo, BuscaItem } from '~/composables/useBuscaIndex'

const props = defineProps<{
  grupos: BuscaGrupo[]
  /** índice marcado na lista inteira; -1 nenhum */
  ativo: number
  /** linhas de skeleton no lugar dos grupos (0 = nenhuma) */
  carregando?: number
  /** a linha de perguntar, com a busca entre aspas; null sem texto */
  pergunta?: { texto: string; logado: boolean } | null
  /** grupo com a ação "Limpar" no cabeçalho (as recentes) */
  limpavel?: string | null
  /** o que foi digitado: o trecho que casa acende em cada linha */
  termo?: string
}>()
const emit = defineEmits<{
  (e: 'escolher', item: BuscaItem, event: MouseEvent): void
  (e: 'mais', grupo: BuscaGrupo): void
  (e: 'perguntar'): void
  (e: 'marcar', i: number): void
  (e: 'limpar'): void
}>()

/** início de cada grupo na contagem corrida */
const inicios = computed(() => {
  let n = 0
  return props.grupos.map((g) => { const i = n; n += g.itens.length; return i })
})
// Só compartilha a data se for verdadeira para cada cotação visível.
const datas = computed(() => props.grupos.map(g => {
  if (g.id === props.limpavel || !g.titulo || g.itens.length < 2) return null
  const data = g.itens[0]?.data
  return data && g.itens.every(it => it.tipo === 'ativo' && it.valor && it.data === data) ? data : null
}))
const total = computed(() => props.grupos.reduce((n, g) => n + g.itens.length, 0))
</script>

<template>
  <div id="busca-lista" class="bli" role="listbox" aria-label="Resultados da busca">
    <div v-if="props.carregando" class="bli__grupo" aria-hidden="true">
      <div class="bli__cab">
        <span v-if="carregando === 1" class="bli__rotulo">Ativos</span>
        <NuSkeleton v-else variant="line" width="120px" height="23px" radius="chip" />
      </div>
      <div v-for="i in props.carregando" :key="i" class="bli__sk">
        <NuSkeleton variant="block" width="40px" height="40px" radius="chip" />
        <span class="bli__sk-id">
          <NuSkeleton variant="line" width="72px" height="15px" radius="chip" />
          <NuSkeleton variant="line" width="150px" height="12px" radius="chip" />
        </span>
        <span class="bli__sk-num">
          <NuSkeleton variant="line" width="70px" height="15px" radius="chip" />
          <NuSkeleton variant="line" width="44px" height="12px" radius="chip" />
        </span>
      </div>
    </div>

    <div
      v-for="(g, gi) in props.grupos" :key="g.id" class="bli__grupo" role="group"
      :aria-labelledby="g.titulo ? `busca-g-${g.id}` : undefined"
    >
      <div v-if="g.titulo" class="bli__cab">
        <h2 :id="`busca-g-${g.id}`" class="bli__rotulo">{{ g.titulo }} <small v-if="g.total && g.total > 1">{{ g.total }}</small></h2>
        <span v-if="datas[gi]" class="bli__data">Cotações de {{ datas[gi] }}</span>
        <button
          v-if="props.limpavel === g.id" type="button" class="bli__limpar" aria-label="Limpar buscas recentes"
          @click="emit('limpar')"
        >Limpar</button>
      </div>
      <ul class="bli__linhas">
        <li v-for="(it, i) in g.itens" :key="it.id">
          <BuscaLinha
            :id="`busca-op-${inicios[gi]! + i}`"
            :item="it"
            :posicao="inicios[gi]! + i"
            :ativo="props.ativo === inicios[gi]! + i"
            :termo="props.termo"
            :data-agrupada="!!datas[gi]"
            @escolher="emit('escolher', it, $event)"
            @marcar="emit('marcar', inicios[gi]! + i)"
          />
        </li>
      </ul>
      <button v-if="g.total && g.total > g.itens.length" type="button" class="bli__mais" @click="emit('mais', g)">
        Ver mais <span>{{ g.itens.length }} de {{ g.total }}</span>
        <svg width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
      </button>
    </div>

    <div v-if="props.pergunta" class="bli__grupo bli__grupo--pergunta">
      <button
        :id="`busca-op-${total}`"
        type="button"
        class="bli__perguntar"
        :class="{ 'bli__perguntar--ativo': props.ativo === total }"
        role="option"
        :aria-selected="props.ativo === total"
        @click="emit('perguntar')"
        @focus="emit('marcar', total)"
      >
        <span class="bli__balao" aria-hidden="true"><MarcaCorte :largura="22" /></span>
        <span class="bli__perg-id">
          <span class="bli__perg-titulo">Perguntar à Aportou</span>
          <span class="bli__perg-sub"><template v-if="!props.pergunta.logado">Entre para perguntar </template>“{{ props.pergunta.texto }}”</span>
        </span>
        <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6" /></svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.bli__grupo + .bli__grupo { margin-top: 26px; }
.bli__data { font-size: 12px; color: var(--nu-hn-cinza); font-variant-numeric: tabular-nums; }
.bli__cab { display: flex; flex-wrap: wrap; gap: 4px 10px; justify-content: space-between; align-items: center; min-height: 44px; margin-bottom: 4px; }
.bli__rotulo { margin: 0; font: var(--busca-titulo); letter-spacing: -.03em; }
.bli__rotulo small { font: 500 14px var(--nu-font); color: var(--nu-hn-cinza); vertical-align: middle; margin-left: 4px; letter-spacing: 0; }
.bli__linhas { list-style: none; margin: 0; padding: 0; }
.bli__linhas li + li { border-top: 1px solid var(--nu-hn-fio); }
.bli button { background: none; color: var(--nu-blue-text); border: none; padding: 0; font: 500 14px var(--nu-font); cursor: pointer; min-height: 44px; scroll-margin-top: var(--busca-recuo); }
.bli__mais { display: flex; gap: 8px; align-items: center; margin: 5px auto; }
.bli__mais span { color: var(--nu-hn-cinza); font-size: 13px; }
.bli__limpar:hover, .bli__mais:hover { text-decoration: underline; }
.bli .bli__grupo--pergunta { margin-top: 18px; }
.bli .bli__perguntar {
  display: flex; width: 100%; align-items: center; gap: 13px; padding: 13px 16px; border-radius: 15px;
  text-align: left; background: var(--nu-hn-painel); color: var(--nu-hn-tinta); transition: background .15s;
}
.bli__perg-id { display: grid; min-width: 0; flex: 1; gap: 3px; }
.bli__perg-titulo { font-size: 15.5px; font-weight: 600; }
.bli__perg-sub { font-size: 14px; font-weight: 400; color: var(--nu-hn-cinza); overflow-wrap: anywhere; }
.bli__balao { display: grid; place-items: center; flex: none; width: 32px; }
.bli .bli__perguntar:hover, .bli .bli__perguntar--ativo { background: #e8ecf8; color: var(--nu-blue-text); }
.bli__sk { display: flex; gap: 13px; align-items: center; height: 68px; }
.bli__sk-id, .bli__sk-num { display: grid; gap: 6px; min-width: 0; overflow: hidden; }
.bli__sk-num { margin-left: auto; justify-items: end; }
@media (prefers-reduced-motion: reduce) { .bli .bli__perguntar { transition: none; } }
</style>
