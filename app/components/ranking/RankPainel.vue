<script setup lang="ts">
import type { RankingColumnKey } from '~/types/rankings'
import type { DestaqueRanking } from '~/utils/podioRanking'
const props = defineProps<{
  titulo: string
  rotulo: string
  link: string
  assunto: string
  filtro?: string
  itens: DestaqueRanking[]
  metrica?: RankingColumnKey
  data?: string | null
  destino?: string
  acao?: string
  indice?: string
  nota?: string
  carregando?: boolean
}>()
const id = useId()
const aberto = ref(false)
const cena = computed(() => conversaRanking(props.assunto, props.carregando ? [] : props.itens.flatMap(item => item.ticker ? [item.ticker] : []), props.filtro))
</script>

<template>
  <div class="rpa">
    <section :aria-label="titulo" class="rpa__cartao">
      <div class="rpa__topo">
        <div class="rpa__escolha">
          <slot name="filtro" />
          <p class="rpa__rotulo">{{ rotulo }}<span v-if="data"> · {{ data.slice(0, 10).split('-').reverse().join('/') }}</span></p>
        </div>
        <CalcCompartilhar ranking :titulo="titulo" :link="link" />
      </div>
      <div aria-live="polite" :aria-busy="carregando">
        <NuSkeleton v-if="carregando" variant="block" height="142px" />
        <RankLeader v-else-if="itens.length" :itens="itens" :metrica="metrica" :rotulo="rotulo" />
        <slot v-else name="vazio"><p class="rpa__vazio">Dados indisponíveis no momento.</p></slot>
      </div>
      <p v-if="nota" class="rpa__nota" role="note">{{ nota }}</p>
      <div v-if="destino || $slots.criterios" class="rpa__acoes">
        <NuxtLink v-if="destino && acao" :to="destino">{{ acao }} <HomeNovaSeta /></NuxtLink>
        <NuxtLink v-if="indice" :to="indice">Por tema <HomeNovaSeta /></NuxtLink>
        <button v-if="$slots.criterios" type="button" :aria-expanded="aberto" :aria-controls="id" @click="aberto = !aberto">
          Critérios
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
        </button>
      </div>
      <div v-if="$slots.criterios" v-show="aberto" :id="id" class="rpa__criterios"><slot name="criterios" /></div>
    </section>
    <NuWhatsApp faixa :ranking="cena" />
  </div>
</template>

<style scoped>
.rpa { margin:clamp(18px,2vw,32px) var(--nu-coluna) clamp(34px,4vw,60px); }
.rpa__cartao { position:relative; padding:clamp(22px,3.2vw,44px); margin-bottom:16px; border-radius:var(--nu-r-card-lg); background:var(--nu-white); box-shadow:var(--nu-shadow-branco); }
.rpa__topo { display:flex; align-items:start; justify-content:space-between; gap:12px; margin-bottom:16px; }
.rpa__topo :deep(.ccp) { position:absolute; top:16px; right:16px; }
.rpa__escolha { display:flex; flex-wrap:wrap; align-items:center; gap:10px 20px; min-height:40px; width:calc(100% - 46px); }
.rpa__rotulo { font-size:16px; font-weight:550; margin:0; }
.rpa__rotulo span,.rpa__nota,.rpa__criterios,.rpa__vazio { font-size:14px; font-weight:450; color:var(--nu-hn-cinza-2); }
.rpa__nota { margin:16px 0 0; }
.rpa__acoes { display:flex; flex-wrap:wrap; gap:8px; margin-top:22px; }
.rpa__acoes :is(a,button) { display:inline-flex; align-items:center; justify-content:center; min-height:44px; border:1px solid var(--nu-hn-fio-2); background:var(--nu-page); border-radius:9px; font:550 15px var(--nu-font); padding:0 15px; gap:10px; color:var(--nu-ink); text-decoration:none; cursor:pointer; }
.rpa__acoes :is(a,button):hover,.rpa__acoes [aria-expanded=true] { color:var(--nu-blue-text); background:var(--nu-blue-bg); }
.rpa__acoes [aria-expanded=true] svg { transform:rotate(180deg); }
.rpa__criterios { max-width:74ch; margin-top:20px; line-height:1.55; font-size:16px; }
.rpa__criterios :deep(p) { margin:8px 0 0; }
.rpa :is(a,button):focus-visible { outline:3px solid var(--nu-blue); outline-offset:3px; }
@media(max-width:640px){
  .rpa { margin-inline:12px; }
  .rpa__cartao { border-radius:18px; padding:16px; }
  .rpa__topo :deep(.ccp) { right:12px; top:14px; }
  .rpa__escolha { gap:8px; }
  .rpa__rotulo { font-size:15px; }
  .rpa__acoes { margin-top:14px; }
  .rpa__acoes :is(a,button) { font-size:14px; padding:0 10px; gap:6px; }
}
@media(max-width:360px){
  .rpa__acoes :is(a,button) { padding:0 8px; gap:4px; }
}
</style>
