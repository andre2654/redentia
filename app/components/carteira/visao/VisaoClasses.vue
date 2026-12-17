<script setup lang="ts">
import type { CarteiraAllocationVM } from '~/types/carteira'
import type { CarteiraVisao, PosicaoVisao } from '~/types/carteiraVisao'
import type { LinhaDoResultado, ResultadoDaCarteira } from '~/utils/resultadoDaCarteira'
import { pctComSinal } from '~/utils/diaDaCarteira'
import { brl0, type distribuicaoPorClasse, nomeCurto, pctTxt } from '~/utils/carteiraVisao'
import DocSecao from '~/components/carteira/doc/DocSecao.vue'

const props = defineProps<{ visao: CarteiraVisao; grupos: ReturnType<typeof distribuicaoPorClasse>; bancos?: CarteiraAllocationVM[]; resultado?: ResultadoDaCarteira | null }>()
const { mask } = useHiddenValues()

const total = computed(() => props.visao.patrimonio)
const porTicker = computed(() => new Map((props.resultado?.linhas ?? []).map((l) => [l.ticker.toUpperCase(), l])))
const linhaDe = (p: PosicaoVisao): LinhaDoResultado | undefined => porTicker.value.get(p.ticker.toUpperCase())
const porBanco = ref(false)
const bancos = computed(() => (props.bancos ?? []).filter(b => b.pctNum > 0).sort((a,b) => b.pctNum - a.pctNum))
const mostrarBancos = computed(() => porBanco.value && bancos.value.length > 0)
const tipo = (nome: string) => nome === 'FIIs' ? 'Fundos imobiliários' : nome === 'ETFs' ? 'Fundos de índice' : nome
const fatias = computed(() => mostrarBancos.value
  ? bancos.value.map(b => ({ nome: b.name, cor: b.color, pct: b.pctNum, rotulo: b.pct }))
  : props.grupos.map(g => ({ nome: g.nome, cor: g.cor, pct: g.pct, rotulo: pctTxt(g.pct) })))
const foco = ref<string>()
watch(mostrarBancos, () => { foco.value = undefined })
const destaque = computed(() => fatias.value.find(f => f.nome === foco.value) ?? fatias.value[0])
// Os limites são cumulativos. O último setor não absorve posições sem cobertura.
const anel = computed(() => {
  let inicio = 0
  const faixas = fatias.value.filter(f => f.pct > 0).map(f => {
    const de = inicio
    inicio += f.pct
    const cor = foco.value && f !== destaque.value ? 'var(--nu-hn-painel-2)' : f.cor
    return `${cor} ${de}% ${inicio}%`
  })
  return faixas.length ? `conic-gradient(${faixas.join(',')}, var(--nu-hn-fio) 0)` : 'none'
})
function destacar(event: Event, nome: string) {
  if ((event.currentTarget as HTMLDetailsElement).open) foco.value = nome
  else if (foco.value === nome) foco.value = undefined
}
const nomeDe = (p: PosicaoVisao) => (p.classe === 'TREASURY' ? nomeCurto(p.nome) : p.ticker)
const subDe = (p: PosicaoVisao) => (p.classe !== 'TREASURY' && p.nome && p.nome !== p.ticker ? p.nome : null)
const hrefDe = (p: PosicaoVisao) => (p.classe === 'TREASURY' ? null : `/asset/${p.ticker}`)
const Link = resolveComponent('NuxtLink')
const tom = (v: number | null | undefined) => (v == null || Math.abs(v) < 0.005 ? '' : v > 0 ? 'vcl__sobe' : 'vcl__cai')

</script>

<template>
  <DocSecao titulo="Onde está meu dinheiro?" id-titulo="vcl-t">
    <div v-if="bancos.length" class="doc-opcoes vcl__modo" role="group" aria-label="Agrupar investimentos">
      <button type="button" :aria-pressed="!mostrarBancos" @click="porBanco = false">Por tipo</button>
      <button type="button" :aria-pressed="mostrarBancos" @click="porBanco = true">Por banco</button>
    </div>
    <div class="vcl__grade">
      <div v-if="destaque" class="vcl__figura" aria-hidden="true">
        <div class="vcl__anel" :style="{ background: anel }" />
        <div :key="destaque.nome" class="vcl__centro" :class="{ extenso: destaque.rotulo.length > 6 }">
          <b>{{ destaque.rotulo }}</b>{{ mostrarBancos ? destaque.nome : tipo(destaque.nome) }}
        </div>
      </div>
      <div class="vcl__lista">
        <template v-if="mostrarBancos">
          <button v-for="b in bancos" :key="b.name" class="vcl__linha" type="button"
            :aria-pressed="foco === b.name" @click="foco = foco === b.name ? undefined : b.name" @keydown.esc="foco = undefined">
            <i class="vcl__cor" :style="{ background: b.color }" aria-hidden="true" />
            <span class="vcl__nome">{{ b.name }}</span>
            <span class="vcl__pct">{{ b.pct }}</span>
            <span class="vcl__rs">{{ mask(b.val) }}</span>
          </button>
        </template>
        <template v-else>
          <details v-for="g in grupos" :key="g.classe" class="vcl__classe" name="classe-da-carteira" @toggle="destacar($event, g.nome)">
            <summary class="vcl__linha">
              <i class="vcl__cor" :style="{ background: g.cor }" aria-hidden="true" />
              <span class="vcl__nome">{{ tipo(g.nome) }} <span class="vcl__n">{{ g.itens.length }} {{ g.itens.length === 1 ? 'ativo' : 'ativos' }}</span></span>
              <span class="vcl__pct">{{ pctTxt(g.pct) }}</span>
              <span class="vcl__rs">{{ mask(brl0(g.valor)) }}</span>
              <svg class="vcl__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </summary>
            <ul class="vcl__ativos">
              <li class="vcl__nota">Variação desde a compra e hoje, sem incluir pagamentos recebidos.</li>
              <li v-for="p in g.itens" :key="p.ticker" class="vcl__ativo">
                <component :is="hrefDe(p) ? Link : 'span'" :to="hrefDe(p) ?? undefined" class="vcl__a-nome">
                  <span class="vcl__a-t">{{ nomeDe(p) }}</span><span v-if="subDe(p)" class="vcl__a-s">{{ subDe(p) }}</span>
                </component>
                <span class="vcl__a-pct">{{ pctTxt(total > 0 ? (p.valor / total) * 100 : 0) }}</span>
                <span class="vcl__a-rs">{{ mask(brl0(p.valor)) }}</span>
                <span class="vcl__a-res">
                  <span v-if="linhaDe(p)?.ganhoPct != null" :class="tom(linhaDe(p)?.ganhoPct)">{{ pctComSinal(linhaDe(p)!.ganhoPct!) }}</span>
                  <span v-if="linhaDe(p)?.diaPct != null" class="vcl__a-dia" :class="tom(linhaDe(p)?.diaPct)">hoje {{ pctComSinal(linhaDe(p)!.diaPct!) }}</span>
                </span>
              </li>
            </ul>
          </details>
        </template>
      </div>
    </div>
  </DocSecao>
</template>

<style scoped>
.vcl__grade { display: grid; grid-template-columns: minmax(0,36%) minmax(0,1fr); gap: 16px 6%; align-items: start; padding-block: 14px; }
.vcl__figura { position: relative; width: min(100%,310px); aspect-ratio: 1; display: grid; place-items: center; justify-self: center; }
.vcl__anel { position: absolute; inset: 0; border-radius: 50%; mask: radial-gradient(transparent 53%,black 53.4%), repeating-conic-gradient(black 0 1.1deg,transparent 1.2deg 2deg); mask-composite: intersect; }
.vcl__centro { width: 66%; text-align: center; font-size: 15px; overflow-wrap: anywhere; color: var(--nu-hn-cinza); }
.vcl__centro.extenso b { font-size: 22px; }
.vcl__centro b { display: block; color: var(--nu-hn-tinta); font: 300 clamp(36px,5.5cqi,60px)/1 var(--nu-hn-serifa); letter-spacing: -.04em; }
@media (prefers-reduced-motion: no-preference) {
  .vcl__centro { animation: revelar .28s ease-out; }
  @keyframes revelar { from { opacity: .3; transform: translateY(4px); } }
}
.vcl__lista { min-width: 0; align-self: center; }
.vcl__lista > button { width: 100%; border: none; background: none; padding-inline: 12px; font: inherit; color: inherit; text-align: left; }
.vcl__linha { border-radius: 8px; }
.vcl__linha:hover, .vcl__classe[open] summary, .vcl__lista > button[aria-pressed=true] { background: var(--nu-hn-painel); }
.vcl__lista > button[aria-pressed=true], .vcl__linha:hover, .vcl__classe[open] summary { color: var(--nu-blue-text); }

.vcl__linha { display: grid; grid-template-columns: 10px minmax(0, 1fr) 70px 124px 32px; padding-inline: 12px; align-items: center; gap: 0 12px; min-height: 58px; cursor: pointer; list-style: none; font-variant-numeric: tabular-nums; }
.vcl__linha::-webkit-details-marker { display: none; }
.vcl__linha:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 8px; }
.vcl__cor { width: 10px; height: 10px; border-radius: 3px; }
.vcl__nome { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; overflow-wrap: anywhere; min-width: 0; font-size: 16.5px; }
.vcl__n { color: var(--nu-gray); font-size: 13px; white-space: nowrap; }
.vcl__pct { color: var(--nu-gray); font-size: 16px; text-align: right; }
.vcl__rs { font-size: 16.5px; font-weight: var(--nu-w-display); text-align: right; white-space: nowrap; }
.vcl__seta { justify-self: end; color: var(--nu-gray); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.vcl__classe[open] .vcl__seta { transform: rotate(180deg); }
.vcl__ativos { margin: 0 0 12px; padding: 4px 0 0 22px; list-style: none; }
.vcl__ativo { display: grid; grid-template-columns: minmax(0, 1fr) 58px 104px 92px; align-items: center; gap: 0 12px; min-height: 46px; border-top: 1px solid var(--nu-line-2); font-variant-numeric: tabular-nums; }
.vcl__a-nome { display: flex; flex-direction: column; min-width: 0; color: var(--nu-ink); line-height: 1.25; text-decoration: none; }
a.vcl__a-nome:hover .vcl__a-t { text-decoration: underline; text-underline-offset: 3px; }
.vcl__a-t { overflow: hidden; font-size: 15px; text-overflow: ellipsis; white-space: nowrap; }
.vcl__a-s { overflow: hidden; color: var(--nu-gray); font-size: 12.5px; text-overflow: ellipsis; white-space: nowrap; }
.vcl__a-pct { color: var(--nu-gray); font-size: 14.5px; text-align: right; }
.vcl__a-rs { font-size: 14.5px; text-align: right; white-space: nowrap; }
.vcl__a-res { display: flex; flex-direction: column; align-items: flex-end; color: var(--nu-gray); font-size: 14px; line-height: 1.25; white-space: nowrap; }
.vcl__a-dia { font-size: 12px; }
.vcl__sobe { color: var(--nu-green-text); }
.vcl__cai { color: var(--nu-red-text); }
.vcl__nota { margin: 10px 0 0; color: var(--nu-gray); font-size: 13px; line-height: 1.45; }
@container secao (max-width: 920px) {
  .vcl__n { display: none; }
  .vcl__linha { grid-template-columns: 10px minmax(0,1fr) 58px auto 16px; gap: 8px; }
  .vcl__rs { min-width: 12ch; }
  .vcl__ativos { padding-left: 0; }
}
@container secao (max-width: 800px) {
  .vcl__grade { grid-template-columns: minmax(0,1fr); padding-block: 4px; }
  .vcl__figura { width: 180px; }
  .vcl__centro { font-size: 13px; }
  .vcl__centro b { font-size: 34px; }
}
@container secao (max-width: 480px) {
  .vcl__linha { grid-template-columns: 9px minmax(0,1fr) auto 16px; padding-block: 10px; gap: 0 8px; }
  .vcl__linha :is(.vcl__nome,.vcl__cor,.vcl__seta) { grid-row: 1/3; }
  .vcl__nome, .vcl__rs { font-size: 15px; }
  .vcl__seta { grid-column: 4; }
  .vcl__pct { grid-area: 2/3; font-size: 13px; }
  .vcl__rs { grid-area: 1/3; min-width: auto; }
  .vcl__ativo { grid-template-columns: minmax(0,1fr) auto; gap: 4px 10px; padding-block: 10px; }
  .vcl__a-pct { grid-area: 2/1; text-align: left; font-size: 13px; }
  .vcl__a-res { grid-area: 2/2; flex-wrap: wrap; flex-direction: row; align-items: baseline; justify-content: end; gap: 6px; font-size: 13px; }
  .vcl__a-t { white-space: normal; overflow-wrap: anywhere; }
}
@media (prefers-reduced-motion: reduce) { .vcl__seta { transition: none; } }
</style>
