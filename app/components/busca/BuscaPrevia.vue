<script setup lang="ts">
// A prévia do ativo marcado na /busca (07/12/2026, quadro Y1Busca). No
// computador, a coluna creme à direita da lista (350px): nome, preço do dia,
// a linha de 12 meses e três números de proventos, com "Abrir a PETR4 ↵" no
// pé. No celular (Y1Busca_cel), o cartão "Primeiro" no alto da lista, com os
// dois números que cabem lado a lado. Os números são os das páginas
// (utils/buscaPrevia.ts). Enquanto chega, esqueleto do mesmo tamanho; se não
// chegar, só o que o índice já tem (nome e preço) e o botão.
import type { BuscaItem } from '~/composables/useBuscaIndex'
import type { PreviaDoAtivo } from '~/utils/buscaPrevia'
import type { PreviaEstado } from '~/composables/useBuscaPrevia'

const props = defineProps<{
  /** a linha do índice (sempre há: nome, preço e variação de reserva) */
  item: BuscaItem
  previa: PreviaDoAtivo | null
  estado: PreviaEstado
  variante: 'lado' | 'cartao'
  /** o que foi digitado (o marca-texto no ticker do cartão) */
  termo?: string
}>()
const emit = defineEmits<{ (e: 'abrir', ev: MouseEvent): void }>()

const gid = useId()
const tile = computed(() => tileFor(props.item.ticker ?? props.item.titulo, null, 0))
/** a prévia é deste ativo (e não a do anterior, ainda na tela) */
const p = computed(() => (props.previa && props.previa.ticker === props.item.ticker ? props.previa : null))
const carregando = computed(() => !p.value && props.estado === 'carregando')
const preco = computed(() => p.value?.precoFmt ?? props.item.valor ?? null)
const variacao = computed(() => p.value?.variacaoFmt ?? props.item.pct ?? null)
const dir = computed(() => p.value?.dir ?? props.item.dir ?? null)
const quando = computed(() => p.value?.quando ?? 'hoje')
const nome = computed(() => p.value?.nome ?? props.item.nome ?? props.item.titulo)
const ticker = computed(() => props.item.ticker ?? props.item.titulo)

const tk = computed(() => {
  const q = (props.termo ?? '').trim().toUpperCase()
  const t = ticker.value
  return q && t.startsWith(q) ? { casa: t.slice(0, q.length), resto: t.slice(q.length) } : { casa: '', resto: t }
})
</script>

<template>
  <section class="bpv" :class="`bpv--${variante}`" :aria-label="`${ticker}: prévia`">
    <header class="bpv__cab">
      <NuAssetLogo
        :ticker="ticker" :letter="ticker.charAt(0)" :tile-bg="tile[0]" :tile-fg="tile[1]"
        :size="variante === 'lado' ? 44 : 40" :radius="12"
      />
      <div class="bpv__nomes">
        <template v-if="variante === 'lado'">
          <span class="bpv__nome">{{ nome }}</span>
          <span class="bpv__apoio">{{ p?.linhaDoNome ?? ticker }}</span>
        </template>
        <template v-else>
          <span class="bpv__nome bpv__nome--cel"><mark v-if="tk.casa" class="bpv__casa">{{ tk.casa }}</mark>{{ tk.resto }}<span class="bpv__nome-leve">{{ nome }}</span></span>
          <span class="bpv__apoio">{{ props.item.sub }}</span>
        </template>
      </div>
      <span v-if="variante === 'cartao'" class="bpv__primeiro">Primeiro</span>
    </header>

    <div v-if="preco" class="bpv__preco">
      <span class="bpv__valor nu-t4-num">{{ preco }}</span>
      <span v-if="variacao" class="bpv__pct" :class="dir === 'down' ? 'bpv__pct--down' : 'bpv__pct--up'">{{ dir === 'down' ? '▼' : '▲' }} {{ variacao }} {{ quando }}</span>
    </div>

    <div class="bpv__grafico">
      <NuSkeleton v-if="carregando" variant="block" width="100%" height="100%" radius="chip" />
      <svg
        v-else-if="p?.linha" :key="p.ticker" class="bpv__svg" viewBox="0 0 1000 160" preserveAspectRatio="none"
        role="img" :aria-label="p.linha.rotulo"
      >
        <defs>
          <linearGradient :id="`${gid}-a`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style="stop-color: var(--nu-blue)" stop-opacity=".16" />
            <stop offset="1" style="stop-color: var(--nu-blue)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path :d="p.linha.area" :fill="`url(#${gid}-a)`" />
        <path class="nu-t4-draw" :d="p.linha.d" fill="none" stroke="var(--nu-blue)" stroke-width="2.25" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
      </svg>
    </div>
    <div v-if="variante === 'lado' && p?.linha" class="bpv__legenda">
      <span>{{ p.linha.inicio }}</span>
      <span>12 meses <span v-if="p.linha.variacao" :class="p.linha.dir === 'down' ? 'bpv__pct--down' : 'bpv__pct--up'" class="bpv__forte">{{ p.linha.dir === 'down' ? '▼' : '▲' }} {{ p.linha.variacao }}</span></span>
    </div>

    <!-- computador: três linhas; celular: dois quadrinhos lado a lado -->
    <div v-if="carregando" class="bpv__numeros" aria-hidden="true">
      <div v-for="i in (variante === 'lado' ? 3 : 1)" :key="i" class="bpv__linha"><NuSkeleton variant="line" width="100%" height="14px" radius="chip" /></div>
    </div>
    <dl v-else-if="variante === 'lado' && (p?.teto || p?.renda12 || p?.proximo)" class="bpv__numeros">
      <div v-if="p?.teto" class="bpv__linha">
        <dt>Preço teto</dt>
        <dd>{{ p.teto.valor }} <span v-if="p.teto.distancia" class="bpv__chip" :class="{ 'bpv__chip--abaixo': p.teto.abaixo }">{{ p.teto.distancia }}</span></dd>
      </div>
      <div v-if="p?.renda12" class="bpv__linha"><dt>Proventos em 12 meses</dt><dd>{{ p.renda12 }}</dd></div>
      <div v-if="p?.proximo" class="bpv__linha"><dt>Próximo provento</dt><dd>{{ p.proximo.valor }} em {{ p.proximo.dia }}</dd></div>
      <div v-else-if="p?.ultimo" class="bpv__linha"><dt>Último provento</dt><dd>{{ p.ultimo.valor }} em {{ p.ultimo.dia }}</dd></div>
    </dl>
    <dl v-else-if="variante === 'cartao' && (p?.teto || p?.proximo || p?.renda12)" class="bpv__quadros">
      <div v-if="p?.teto" class="bpv__quadro">
        <dt>Preço teto</dt><dd>{{ p.teto.valor }}</dd>
        <dd v-if="p.teto.distancia" class="bpv__quadro-apoio" :class="{ 'bpv__pct--up': p.teto.abaixo }">{{ p.teto.distancia }}</dd>
      </div>
      <div v-if="p?.proximo" class="bpv__quadro">
        <dt>Próximo provento</dt><dd>{{ p.proximo.valor }}</dd><dd class="bpv__quadro-apoio">em {{ p.proximo.dia }}</dd>
      </div>
      <div v-else-if="p?.renda12" class="bpv__quadro">
        <dt>Proventos em 12 meses</dt><dd>{{ p.renda12 }}</dd><dd class="bpv__quadro-apoio">{{ p.classe === 'fii' ? 'por cota' : 'por ação' }}</dd>
      </div>
    </dl>

    <div v-if="variante === 'lado'" class="bpv__vao" />
    <NuxtLink :to="props.item.href" data-sem-espiar class="bpv__abrir" @click="emit('abrir', $event)">
      Abrir a {{ ticker }}
      <kbd v-if="variante === 'lado'" class="bpv__kbd" aria-hidden="true">↵</kbd>
      <BuscaIcone v-else nome="seta" :tamanho="16" />
    </NuxtLink>
  </section>
</template>

<style scoped>
.bpv { display: flex; flex-direction: column; min-width: 0; }
.bpv--lado {
  background: var(--bsc-painel); border-left: 1px solid var(--nu-band); border-radius: 0 24px 24px 0; padding: 26px 26px 24px;
}
.bpv--cartao {
  background: var(--nu-white); border-radius: 22px; box-shadow: var(--nu-cartao-sombra); padding: 16px;
}
.bpv__cab { display: flex; align-items: center; gap: 12px; }
.bpv__nomes { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.bpv__nome { font-size: 17px; font-weight: var(--nu-w-forte); letter-spacing: -0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bpv__nome--cel { font-size: 16px; letter-spacing: 0; }
.bpv__nome-leve { margin-left: .3em; font-weight: var(--nu-w-texto); color: var(--nu-gray); }
.bpv__casa { background: var(--bsc-marca); color: var(--nu-ink); border-radius: 4px; padding: 0 1px; }
.bpv__apoio { font-size: 13px; color: var(--nu-gray); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bpv--cartao .bpv__apoio { font-size: 12.5px; }
.bpv__primeiro { flex: none; font-size: 11.5px; font-weight: var(--nu-w-medio); color: var(--nu-gray); background: var(--bsc-marcada); border-radius: 999px; padding: 4px 9px; }

.bpv__preco { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 12px; margin-top: 22px; }
.bpv__valor { font-size: 44px; font-weight: var(--nu-w-texto); letter-spacing: -0.035em; line-height: 1; font-variant-numeric: tabular-nums; white-space: nowrap; }
.bpv__pct { font-size: 14px; font-weight: var(--nu-w-medio); white-space: nowrap; }
.bpv__pct--up { color: var(--nu-green-text); }
.bpv__pct--down { color: var(--nu-red-text); }
.bpv--cartao .bpv__preco { margin-top: 16px; gap: 4px 10px; }
.bpv--cartao .bpv__valor { font-size: 36px; }
.bpv--cartao .bpv__pct { font-size: 13px; }

.bpv__grafico { margin-top: 24px; height: 132px; }
.bpv--cartao .bpv__grafico { margin-top: 14px; height: 56px; }
.bpv__svg { display: block; width: 100%; height: 100%; overflow: visible; }
.bpv__legenda { display: flex; justify-content: space-between; margin-top: 8px; font-size: 12px; color: var(--nu-placeholder); }
.bpv__forte { font-weight: var(--nu-w-medio); }

.bpv__numeros { display: flex; flex-direction: column; margin: 18px 0 0; font-size: 14px; }
.bpv__linha { display: flex; align-items: center; justify-content: space-between; gap: 12px; height: 40px; border-top: 1px solid var(--bsc-cartao-fio); }
.bpv__linha dt { color: var(--nu-gray); }
.bpv__linha dd { margin: 0; font-weight: var(--nu-w-forte); white-space: nowrap; font-variant-numeric: tabular-nums; }
.bpv__chip { font-size: 12.5px; color: var(--nu-gray); background: var(--nu-band); border-radius: 999px; padding: 2px 8px; margin-left: 4px; font-weight: var(--nu-w-texto); }
.bpv__chip--abaixo { color: var(--nu-green-text); background: var(--nu-green-bg); }

.bpv__quadros { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 14px 0 0; }
.bpv__quadro { background: var(--bsc-painel); border-radius: 14px; padding: 10px 12px; display: flex; flex-direction: column; gap: 3px; }
.bpv__quadro dt { font-size: 12px; color: var(--nu-gray); }
.bpv__quadro dd { margin: 0; font-size: 15px; font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.bpv__quadro .bpv__quadro-apoio { font-size: 12px; font-weight: var(--nu-w-medio); color: var(--nu-gray); }
.bpv__quadro .bpv__quadro-apoio.bpv__pct--up { color: var(--nu-green-text); }

.bpv__vao { flex: 1; min-height: 16px; }
.bpv__abrir {
  height: 48px; border-radius: 999px; display: flex; align-items: center; justify-content: center; gap: 10px;
  background: var(--nu-enviar-aceso); color: var(--nu-white); font-size: 15px; font-weight: var(--nu-w-medio);
  box-shadow: 0 10px 22px -10px rgba(37, 99, 235, .8), inset 0 1px 0 rgba(255, 255, 255, .25);
  transition: filter var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.bpv--cartao .bpv__abrir { margin-top: 14px; gap: 8px; }
.bpv__abrir:hover { color: var(--nu-white); filter: brightness(1.06); }
.bpv__abrir:active { transform: scale(.98); }
.bpv__abrir:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.bpv__kbd { font: inherit; font-size: 12px; font-weight: var(--nu-w-medio); line-height: 1; color: var(--nu-white); background: rgba(255, 255, 255, .18); border-radius: 7px; padding: 3px 7px; }
@media (prefers-reduced-motion: reduce) {
  .bpv__abrir { transition: none; }
  .bpv__abrir:active { transform: none; }
}
</style>
