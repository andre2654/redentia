<script setup lang="ts">
// Uma linha da lista da /busca (07/12/2026, quadro Y1Busca). Ativo: a logo, o
// ticker com o nome ao lado em cinza, o que o papel é embaixo e, à direita, o
// preço e a variação do dia. Página (calculadora, ranking, guia, tese): o
// ícone num quadradinho creme, o título, o apoio e a seta. A pergunta feita
// antes (recentes): o ícone azul.
// A linha marcada (teclado ou mouse) ganha o fundo creme com o fio: é o mesmo
// estado para os dois, então nunca há duas linhas acesas. A marcada mostra o
// ↵ (o Enter abre ela).
// O trecho que casou com a busca ganha o marca-texto azul (a régua do índice:
// sem acento e sem caixa).
// `data-sem-espiar` (03/11/2026): a busca é o "ir até o ativo"; o clique
// navega direto, sem a janelinha de espiar.
import type { BuscaItem } from '~/composables/useBuscaIndex'
import { normBusca } from '~/utils/buscaRanking'

const props = defineProps<{
  item: BuscaItem
  id: string
  ativo: boolean
  /** posição na lista, só para a cor do tile de letra */
  posicao: number
  /** o que a pessoa digitou: o trecho que casa ganha o marca-texto */
  termo?: string
  /** o apoio no lugar do `sub` ("Aberta ontem") */
  apoio?: string | null
}>()
const emit = defineEmits<{ (e: 'escolher', ev: MouseEvent): void; (e: 'marcar'): void }>()

const capaFalhou = ref(false)
const tile = computed(() => tileFor(props.item.ticker ?? props.item.titulo, null, props.posicao))
const ehAtivo = computed(() => props.item.tipo === 'ativo' && !!props.item.ticker)
const icone = computed(() => props.item.icone
  ?? (props.item.tipo === 'tesouro' ? 'tesouro' : props.item.tipo === 'guia' ? 'livro' : props.item.tipo === 'pergunta' ? 'pergunta' : 'pagina'))

/** O texto em trechos, com o primeiro que casa com o termo marcado. Letra a letra, a posição do original é a do normalizado. */
function trechos(texto: string | undefined | null): { t: string; casa: boolean }[] {
  const cru = texto ?? ''
  const q = normBusca((props.termo ?? '').trim())
  if (!cru || !q) return [{ t: cru, casa: false }]
  const letras = Array.from(cru)
  const norm = letras.map((c) => normBusca(c).charAt(0) || '\u0000').join('')
  const i = norm.indexOf(q)
  if (i < 0) return [{ t: cru, casa: false }]
  const fim = i + Array.from(q).length
  return [
    { t: letras.slice(0, i).join(''), casa: false },
    { t: letras.slice(i, fim).join(''), casa: true },
    { t: letras.slice(fim).join(''), casa: false },
  ].filter((p) => p.t)
}
const titulo = computed(() => trechos(props.item.titulo))
const sub = computed(() => (props.apoio != null ? [{ t: props.apoio, casa: false }] : trechos(props.item.sub)))
const seta = computed(() => (props.item.dir === 'down' ? '▼' : '▲'))
</script>

<template>
  <NuxtLink
    :id="props.id"
    :to="props.item.href"
    data-sem-espiar
    class="bln"
    :class="{ 'bln--ativo': props.ativo, 'bln--pagina': !ehAtivo }"
    role="option"
    :aria-selected="props.ativo"
    @click="emit('escolher', $event)"
    @mousemove="!props.ativo && emit('marcar')"
  >
    <NuAssetLogo
      v-if="ehAtivo"
      :ticker="props.item.ticker!" :letter="props.item.ticker!.charAt(0)"
      :tile-bg="tile[0]" :tile-fg="tile[1]"
      :size="36" :radius="10"
    />
    <span v-else-if="props.item.tipo === 'tese' && props.item.imagem && !capaFalhou" class="bln__icone bln__icone--capa">
      <img :src="props.item.imagem" alt="" loading="lazy" @error="capaFalhou = true">
    </span>
    <span v-else class="bln__icone" :class="{ 'bln__icone--pergunta': props.item.tipo === 'pergunta' }" aria-hidden="true">
      <BuscaIcone :nome="props.item.tipo === 'tese' ? 'tese' : icone" />
    </span>

    <span class="bln__id">
      <span class="bln__titulo">
        <template v-for="(p, k) in titulo" :key="k"><mark v-if="p.casa" class="bln__casa">{{ p.t }}</mark><template v-else>{{ p.t }}</template></template>
        <span v-if="ehAtivo && props.item.nome" class="bln__nome">{{ props.item.nome }}</span>
      </span>
      <span v-if="sub.length && sub[0]!.t" class="bln__sub"><template v-for="(p, k) in sub" :key="k"><mark v-if="p.casa" class="bln__casa">{{ p.t }}</mark><template v-else>{{ p.t }}</template></template></span>
    </span>

    <span v-if="props.item.valor && props.item.tipo !== 'guia'" class="bln__num">
      <span class="bln__valor">{{ props.item.valor }}</span>
      <span v-if="props.item.pct" class="bln__pct" :class="props.item.dir === 'down' ? 'bln__pct--down' : 'bln__pct--up'">{{ seta }} {{ props.item.pct }}</span>
    </span>
    <BuscaIcone v-else-if="!ehAtivo" nome="chevron" :tamanho="16" class="bln__seta" />
    <kbd v-if="props.ativo && ehAtivo" class="bln__kbd" aria-hidden="true">↵</kbd>
  </NuxtLink>
</template>

<style scoped>
.bln {
  display: flex; align-items: center; gap: 14px; min-height: 60px; padding: 8px 14px; box-sizing: border-box;
  border-radius: 14px; color: var(--nu-ink); -webkit-tap-highlight-color: transparent;
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor), box-shadow var(--nu-dur-rapida) var(--nu-ease-cor);
}
.bln--pagina { min-height: 56px; }
.bln:hover { color: var(--nu-ink); }
.bln--ativo { background: var(--bsc-marcada); box-shadow: inset 0 0 0 1px var(--nu-line-2); }
.bln:active { background: var(--nu-band); }
.bln:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -1px; }

.bln__icone {
  width: 36px; height: 36px; flex: none; border-radius: 10px; overflow: hidden;
  display: flex; align-items: center; justify-content: center; background: var(--bsc-tile); color: var(--nu-gray);
}
.bln--ativo .bln__icone:not(.bln__icone--pergunta):not(.bln__icone--capa) { background: var(--nu-white); }
.bln__icone--pergunta { background: var(--bsc-marca); color: var(--nu-blue); }
.bln__icone--capa { background: var(--nu-ink); }
.bln__icone--capa img { width: 100%; height: 100%; object-fit: cover; display: block; }

.bln__id { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.bln__titulo {
  font-size: 15px; font-weight: var(--nu-w-forte); letter-spacing: -0.005em; line-height: 1.3;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.bln__nome { margin-left: .3em; font-weight: var(--nu-w-texto); color: var(--nu-gray); }
.bln__sub { font-size: 13px; color: var(--nu-gray); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bln__casa { background: var(--bsc-marca); color: var(--nu-ink); border-radius: 4px; padding: 0 1px; }

.bln__num { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.bln__valor { font-size: 15px; font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; white-space: nowrap; }
.bln__pct { font-size: 12.5px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; white-space: nowrap; }
.bln__pct--up { color: var(--nu-green-text); }
.bln__pct--down { color: var(--nu-red-text); }
.bln__seta { color: var(--bsc-chevron); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.bln:hover .bln__seta, .bln--ativo .bln__seta { transform: translateX(2px); }
.bln__kbd {
  margin-left: 4px; font: inherit; font-size: 12px; font-weight: var(--nu-w-medio); line-height: 1; color: var(--nu-gray);
  background: var(--nu-white); border-radius: 7px; padding: 3px 7px; box-shadow: 0 0 0 1px var(--nu-line-2), 0 1px 0 var(--nu-line-2);
}
@media (max-width: 1023px) {
  .bln { gap: 12px; min-height: 56px; padding: 8px 12px; }
  .bln__kbd { display: none; }
}
@media (prefers-reduced-motion: reduce) { .bln, .bln__seta { transition: none; } }
</style>
