<script setup lang="ts">
import type { BuscaItem } from '~/composables/useBuscaIndex'
import { normBusca } from '~/utils/buscaRanking'

const props = defineProps<{
  item: BuscaItem
  id: string
  ativo: boolean
  /** posição na lista, só para a cor do tile de letra */
  posicao: number
  /** o que a pessoa digitou: o trecho que casa acende no nome */
  termo?: string
  dataAgrupada?: boolean
}>()
const emit = defineEmits<{ (e: 'escolher', event: MouseEvent): void; (e: 'marcar'): void }>()

const capaFalhou = ref(false)
const tile = computed(() => tileFor(props.item.ticker ?? props.item.titulo, null, props.posicao))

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
const sub = computed(() => trechos(props.item.sub))
</script>

<template>
  <a
    :id="id" :href="item.href" data-sem-espiar class="bl" :class="{ 'bl--ativo': ativo }"
    role="option" :aria-selected="ativo" @focus="emit('marcar')" @click="emit('escolher', $event)"
    @pointermove="$event.pointerType === 'mouse' && !ativo && emit('marcar')"
  >
    <NuAssetLogo
      v-if="item.tipo === 'ativo' && item.ticker" :ticker="item.ticker" :letter="item.ticker.charAt(0)"
      :tile-bg="tile[0]" :tile-fg="tile[1]" :size="38" :radius="11" decorativo
    />
    <span v-else class="bl__icone">
      <img v-if="item.imagem && !capaFalhou" :src="item.imagem" alt="" loading="lazy" @error="capaFalhou = true">
      <BuscaIcone v-else :nome="item.icone ?? (item.tipo === 'tesouro' ? 'tesouro' : item.tipo === 'tese' ? 'tese' : 'livro')" />
    </span>
    <span class="bl__id">
      <span class="bl__titulo"><template v-for="(p, k) in titulo" :key="k"><mark v-if="p.casa">{{ p.t }}</mark><template v-else>{{ p.t }}</template></template></span>
      <span v-if="item.sub" class="bl__sub"><template v-for="(p, k) in sub" :key="k"><mark v-if="p.casa">{{ p.t }}</mark><template v-else>{{ p.t }}</template></template></span>
    </span>
    <span v-if="item.tipo === 'ativo' || item.tipo === 'tesouro'" class="bl__num">
      <template v-if="item.valor">
        <span class="bl__valor">{{ item.valor }}</span>
        <span v-if="item.pct || !dataAgrupada" class="bl__dados">
          <span v-if="item.classe === 'CRYPTO' && item.pct">24 h</span>
          <span v-else-if="item.data && !dataAgrupada">{{ item.data }}</span>
          <span v-else-if="!dataAgrupada">Sem data</span>
          <span v-if="item.pct" class="bl__pct" :class="item.dir">
            <span class="nu-sr">{{ item.classe === 'CRYPTO' ? 'Variação em 24 horas' : 'Variação no pregão' }}</span>
            {{ item.pct }}
          </span>
        </span>
      </template>
      <NuSkeleton v-else-if="item.pendente" variant="line" width="64px" height="15px" radius="chip" />
      <span v-else>{{ item.tipo === 'ativo' ? 'Sem cotação' : 'Sem taxa' }}</span>
    </span>
    <span v-else-if="item.valor" class="bl__num">{{ item.valor }}</span>
    <svg class="bl__seta" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 5 5 5-5 5" /></svg>
  </a>
</template>

<style scoped>
.bl {
  display: flex; align-items: center; gap: 13px; min-height: 68px; padding: 11px 12px; margin-inline: -12px;
  border-radius: 13px; color: var(--nu-hn-tinta); text-decoration: none; scroll-margin-block: var(--busca-recuo) 16px;
  transition: background .14s; -webkit-tap-highlight-color: transparent;
}
.bl--ativo, .bl:focus-visible { background: #e8ecf8; }
.bl:active { background: #dfe5f6; }
.bl__icone { display: grid; place-items: center; flex: none; width: 38px; height: 38px; background: var(--nu-hn-painel); color: var(--nu-hn-tinta-azul); border-radius: 11px; }
.bl--ativo .bl__icone { background: #ffffff9c; }
.bl__icone img { width: 100%; height: 38px; object-fit: cover; border-radius: inherit; }
.bl__id, .bl__num { display: grid; gap: 3px; line-height: 1.3; }
.bl__id { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.bl__titulo, .bl__valor { font-size: 16px; letter-spacing: -.012em; font-weight: 600; color: var(--nu-hn-tinta); }
.bl__sub, .bl__num { color: var(--nu-hn-cinza); font-size: 13.5px; }
.bl mark { padding: 0; color: var(--nu-blue-text); background: transparent; font-weight: 600; }
.bl__num { text-align: right; font-variant-numeric: tabular-nums; flex: none; }
.bl__dados { display: flex; justify-content: flex-end; align-items: baseline; gap: 9px; font-size: 12px; }
.bl__pct { font-size: 13px; font-weight: 600; }
.bl__pct.up { color: #116547; }
.bl__pct.down { color: #ae3035; }
.bl__seta { flex: none; color: #898887; transition: transform .15s; }
.bl--ativo .bl__seta { color: var(--nu-blue-text); transform: translateX(2px); }
@media (max-width: 760px) {
  .bl { padding-inline: 9px; margin-inline: -9px; gap: 10px; min-height: 65px; }
  .bl__seta { display: none; }
  .bl__titulo, .bl__valor { font-size: 15.5px; }
  .bl__sub { font-size: 13px; }
  .bl__dados { gap: 6px; }
}
@media (max-width: 370px) {
  .bl__dados { flex-direction: column-reverse; align-items: flex-end; gap: 1px; }
  .bl__num { font-size: 12px; }
}
@media (prefers-reduced-motion: reduce) { .bl, .bl__seta { transition: none; } }
</style>
