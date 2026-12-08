<script setup lang="ts">
// A lista da /busca (07/12/2026, quadro Y1Busca): grupos de linhas numa coluna
// só (Ativos, Calculadoras, Rankings e páginas), na ordem em que se lê e em
// que as setas andam, e por último, sempre, "Perguntar à Aportou". A marcação
// é um índice só para a lista inteira (grupos + pergunta), dono na página: o
// campo segura o foco e as setas mexem aqui (padrão combobox,
// aria-activedescendant). O esqueleto tem a altura da linha de verdade.
import type { BuscaGrupo, BuscaItem } from '~/composables/useBuscaIndex'

const props = defineProps<{
  grupos: BuscaGrupo[]
  /** índice marcado na lista inteira; -1 nenhum */
  ativo: number
  /** linhas de esqueleto antes dos grupos (0 = nenhuma) */
  carregando?: number
  /** a linha de perguntar; null sem texto ou quando a pergunta já está no alto */
  pergunta?: { texto: string; apoio: string } | null
  /** o que foi digitado: o trecho que casa ganha o marca-texto em cada linha */
  termo?: string
  /** onde a contagem começa (a pergunta no alto ocupa o 0) */
  base?: number
  /** a linha que some no celular (o ativo que já está no cartão "Primeiro") */
  soNoComputador?: string | null
}>()
const emit = defineEmits<{
  (e: 'escolher', item: BuscaItem, ev: MouseEvent): void
  (e: 'perguntar'): void
  (e: 'marcar', i: number): void
}>()

const base = computed(() => props.base ?? 0)
/** início de cada grupo na contagem corrida */
const inicios = computed(() => {
  let n = base.value
  return props.grupos.map((g) => { const i = n; n += g.itens.length; return i })
})
const total = computed(() => base.value + props.grupos.reduce((n, g) => n + g.itens.length, 0))
</script>

<template>
  <div id="busca-lista" class="bls" role="listbox" aria-label="Resultados da busca">
    <!-- o que vem antes dos grupos (a pergunta, quando o texto é uma pergunta) -->
    <slot name="topo" />
    <div v-if="props.carregando" class="bls__grupo" aria-hidden="true">
      <div class="bls__cab"><NuSkeleton variant="line" width="64px" height="12px" radius="chip" /></div>
      <div v-for="i in props.carregando" :key="i" class="bls__sk">
        <NuSkeleton variant="block" width="36px" height="36px" radius="chip" />
        <span class="bls__sk-id">
          <NuSkeleton variant="line" width="120px" height="14px" radius="chip" />
          <NuSkeleton variant="line" width="160px" height="11px" radius="chip" />
        </span>
        <span class="bls__sk-num">
          <NuSkeleton variant="line" width="64px" height="14px" radius="chip" />
          <NuSkeleton variant="line" width="44px" height="11px" radius="chip" />
        </span>
      </div>
    </div>

    <div v-for="(g, gi) in props.grupos" :key="g.id" class="bls__grupo" role="group" :aria-labelledby="`busca-g-${g.id}`">
      <div class="bls__cab"><span :id="`busca-g-${g.id}`" class="bls__rotulo">{{ g.titulo }}</span></div>
      <ul class="bls__linhas" role="presentation">
        <li v-for="(it, i) in g.itens" :key="it.id" role="presentation" :class="{ 'bls__so-pc': it.id === props.soNoComputador }">
          <BuscaLinha
            :id="`busca-op-${inicios[gi]! + i}`"
            :item="it"
            :posicao="inicios[gi]! + i"
            :ativo="props.ativo === inicios[gi]! + i"
            :termo="props.termo"
            @escolher="emit('escolher', it, $event)"
            @marcar="emit('marcar', inicios[gi]! + i)"
          />
        </li>
      </ul>
    </div>

    <template v-if="props.pergunta">
      <div class="bls__fio" aria-hidden="true" />
      <button
        :id="`busca-op-${total}`"
        type="button"
        class="bls__perguntar"
        :class="{ 'bls__perguntar--ativo': props.ativo === total }"
        role="option"
        :aria-selected="props.ativo === total"
        @click="emit('perguntar')"
        @mousemove="props.ativo !== total && emit('marcar', total)"
      >
        <span class="bls__balao" aria-hidden="true"><BuscaIcone nome="pergunta" /></span>
        <span class="bls__perg-id">
          <span class="bls__perg-titulo">Perguntar à Aportou: <span class="bls__perg-q">«{{ props.pergunta.texto }}»</span></span>
          <span class="bls__perg-sub">{{ props.pergunta.apoio }}</span>
        </span>
        <BuscaIcone nome="chevron" :tamanho="16" class="bls__seta" />
      </button>
    </template>
  </div>
</template>

<style scoped>
.bls { display: flex; flex-direction: column; min-width: 0; }
.bls__grupo { animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor) both; }
.bls__cab { display: flex; align-items: center; justify-content: space-between; padding: 14px 14px 6px; }
.bls__rotulo { font-size: 13px; font-weight: var(--nu-w-medio); color: var(--nu-placeholder); }
.bls__linhas { list-style: none; margin: 0; padding: 0; }

.bls__sk { display: flex; align-items: center; gap: 14px; height: 60px; padding: 0 14px; }
.bls__sk-id { flex: 1; display: flex; flex-direction: column; gap: 7px; }
.bls__sk-num { display: flex; flex-direction: column; align-items: flex-end; gap: 7px; }

.bls__fio { height: 1px; background: var(--nu-band); margin: 8px 14px; }
.bls__perguntar {
  display: flex; align-items: center; gap: 14px; width: 100%; min-height: 60px; padding: 8px 14px; box-sizing: border-box;
  border: 0; border-radius: 14px; text-align: left; cursor: pointer; font: inherit; color: var(--nu-ink);
  background: linear-gradient(90deg, color-mix(in srgb, var(--nu-blue) 6%, transparent), color-mix(in srgb, var(--nu-ciano) 4%, transparent) 60%, transparent);
  -webkit-tap-highlight-color: transparent;
  transition: box-shadow var(--nu-dur-rapida) var(--nu-ease-cor), background-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.bls__perguntar--ativo { background-color: var(--bsc-marcada); box-shadow: inset 0 0 0 1px var(--nu-line-2); }
.bls__perguntar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -1px; }
.bls__balao {
  width: 36px; height: 36px; flex: none; border-radius: 10px; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, var(--nu-blue), var(--nu-ciano)); color: var(--nu-white); box-shadow: var(--nu-botao-sombra-p);
}
.bls__perg-id { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.bls__perg-titulo { font-size: 15px; font-weight: var(--nu-w-forte); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bls__perg-q { color: var(--nu-blue); }
.bls__perg-sub { font-size: 13px; color: var(--nu-gray); }
.bls__seta { color: var(--bsc-chevron); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.bls__perguntar:hover .bls__seta, .bls__perguntar--ativo .bls__seta { transform: translateX(2px); }
@media (max-width: 1023px) {
  .bls__so-pc { display: none; }
  /* o grupo que só tinha o ativo do cartão "Primeiro" some junto */
  .bls__grupo:not(:has(li:not(.bls__so-pc))):has(li) { display: none; }
  .bls__perguntar { gap: 12px; padding: 8px 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .bls__grupo { animation: none; }
  .bls__perguntar, .bls__seta { transition: none; }
}
</style>
