<script setup lang="ts">
import type { CarteiraVisao } from '~/types/carteiraVisao'
import { brl0, ehRendaFixa, nomeCurto, pctTxt } from '~/utils/carteiraVisao'

const props = defineProps<{ visao: CarteiraVisao; filtro: string }>()
const emit = defineEmits<{ filtrar: [chave: string] }>()
const { mask, hidden } = useHiddenValues()

const fatores = computed(() => props.visao.fatores)
const maior = computed(() => Math.max(1, ...fatores.value.map(f => f.pct)))
const detalhes = ref(false)
const nomeDe = (t: string) => props.visao.posicoes.find((p) => p.ticker === t)
// 07/11, revisão do dono: dois títulos do Tesouro IPCA+ andarem juntos é a
// escada de vencimentos dele, e não diz nada. O par só entra com renda
// variável de um dos lados (o backend também corta, antes de pegar os maiores).
// O Tesouro chega pelo nome ('Tesouro IPCA+ 2040'); o resto, pelo ticker
const ehRf = (rotulo: string) => /^Tesouro\b/.test(rotulo) || (() => { const p = nomeDe(rotulo); return !!p && ehRendaFixa(p) })()
const juntos = computed(() => props.visao.juntos.filter((j) => !(ehRf(j.a) && ehRf(j.b))))
const rotuloDe = (t: string) => { const p = nomeDe(t); return p?.classe === 'TREASURY' ? nomeCurto(p.nome).replace('Tesouro ', '') : t }
function pesoDoPar(a: string, b: string) {
  const total = props.visao.patrimonio
  if (!total) return ''
  const valor = props.visao.posicoes.filter(p => [a,b].includes(p.ticker) || [a,b].includes(p.nome)).reduce((s,p) => s + p.valor, 0)
  return valor >= total / 100 ? pctTxt(valor / total * 100) + ' da carteira' : ''
}
const ativo = ref<string | null>(null)
const foco = computed(() => fatores.value.find(f => f.chave === (ativo.value ?? props.filtro)) ?? fatores.value[0])
const metodo = computed(() => {
  const texto = foco.value?.metodo ?? ''
  return hidden.value ? texto.replace(/R\$\s?[\d.,]+/g, 'R$ ••••') : texto
})
const voltar = ref<HTMLButtonElement>()
const entender = ref<HTMLButtonElement>()
async function alternar() {
  detalhes.value = !detalhes.value
  await nextTick()
  const destino = detalhes.value ? voltar.value : entender.value
  destino?.focus({ preventScroll: true })
  destino?.scrollIntoView({ block: 'nearest' })
}
const corr = (c: number) => (c < 0 ? `−${Math.abs(c).toFixed(2).replace('.', ',')}` : c.toFixed(2).replace('.', ','))
</script>

<template>
  <div class="vlr">
    <p v-if="!fatores.length">Ainda não há dados para calcular os riscos.</p>
    <template v-else-if="!detalhes">
      <p class="vlr__guia">Escolha um fator de risco <span>% da carteira</span></p>
      <button v-for="f in fatores" :key="f.chave" class="vlr__fator" type="button" :aria-pressed="filtro === f.chave"
        @pointerenter="e => { if (e.pointerType === 'mouse') ativo = f.chave }" @pointerleave="ativo = null"
        @focus="ativo = f.chave" @blur="ativo = null" @click="emit('filtrar', f.chave)">
        <span>{{ f.nome }}</span>
        <span class="vlr__barra" aria-hidden="true"><i :style="{ width: f.pct / maior * 100 + '%' }" /></span>
        <span class="vlr__pct" :aria-label="pctTxt(f.pct) + ' da carteira'">{{ f.pct > 0 && f.pct < 1 ? '<1%' : pctTxt(f.pct) }}</span>
        <span class="vlr__check" aria-hidden="true" />
      </button>
      <div v-if="foco" class="vlr__leitura">
        <div><b>{{ foco.nome }}</b> <span>{{ mask(brl0(foco.valor)) }}</span></div>
        <p>Simulação · {{ foco.seCenario }} <b>→ {{ mask(foco.efeito) }}</b></p>
        <button ref="entender" class="vlr__link" type="button" @click="alternar">Como afeta a carteira? →</button>
      </div>
    </template>
    <div v-else-if="foco" class="vlr__detalhes">
      <button ref="voltar" type="button" class="vlr__link" @click="alternar">← Voltar aos riscos</button>
      <h4>{{ foco.nome }}</h4>
      <p>{{ foco.tickers.map(rotuloDe).join(', ') }}</p>
      <p v-if="metodo">{{ metodo }}</p>
      <div v-if="visao.protecoes.length || juntos.length" class="vlr__relacoes">
        <div v-if="visao.protecoes.length">
          <h4>Ajudam a diversificar</h4>
          <ul>
            <li v-for="p in visao.protecoes" :key="p.ticker">
              <NuxtLink :to="`/asset/${p.ticker}`">{{ p.ticker }}</NuxtLink>
              <span>{{ corr(p.correlacao) }}</span>
              <small>{{ p.porque }}</small>
            </li>
          </ul>
        </div>
        <div v-if="juntos.length">
          <h4>Costumam andar juntos</h4>
          <ul>
            <li v-for="j in juntos" :key="j.a + j.b">
              <b>{{ j.a }} e {{ j.b }}</b>
              <span>{{ corr(j.correlacao) }}</span>
              <small v-if="pesoDoPar(j.a,j.b)">{{ pesoDoPar(j.a,j.b) }}</small>
            </li>
          </ul>
        </div>
      </div>
      <p v-if="visao.protecoes.length || juntos.length" class="vlr__guia">Correlação em 12 meses. Perto de 1, os preços andam juntos. Perto de −1, em sentidos opostos.</p>
    </div>
  </div>
</template>

<style scoped>
.vlr { color: var(--nu-hn-cinza); font: 400 14px/1.4 var(--nu-font); font-variant-numeric: tabular-nums; }
.vlr :is(p,ul,h4) { padding: 0; margin: 0; list-style: none; }
.vlr :is(b,a) { color: var(--nu-hn-tinta); font-weight: 500; text-decoration: none; }
.vlr a:hover { text-decoration: underline; }
.vlr .vlr__guia { margin: 10px 0 6px; }
.vlr > .vlr__guia { display: flex; justify-content: space-between; gap: 4px; align-items: baseline; padding: 0 8px; }
.vlr > .vlr__guia span { font-size: 13px; }
.vlr button { cursor: pointer; font: inherit; padding: 0; border: 0; background: transparent; min-height: 44px; }
.vlr .vlr__fator { display: grid; grid-template-columns: minmax(0,1fr) 25% 58px 18px; gap: 12px; align-items: center; width: 100%; min-height: 48px; padding: 7px 8px; border-radius: 9px; font-size: 15px; text-align: left; color: var(--nu-hn-tinta); }
.vlr__pct { text-align: right; font-weight: 500; }
.vlr__barra { display: flex; height: 8px; }
.vlr__barra i { background: var(--nu-alloc-fixed); border-radius: 2px; }
.vlr__check { width: 17px; height: 17px; border: 1.5px solid var(--nu-hn-cinza); border-radius: 50%; display: grid; place-items: center; }
.vlr .vlr__fator[aria-pressed=true] { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.vlr__fator[aria-pressed=true] .vlr__check, .vlr__fator[aria-pressed=true] i { background: var(--nu-blue-text); border-color: var(--nu-blue-text); }
.vlr__fator[aria-pressed=true] .vlr__check::after { content: ''; width: 8px; height: 4px; border: solid var(--nu-white); border-width: 0 0 2px 2px; transform: translateY(-1px) rotate(-45deg); }
.vlr__leitura { margin-top: 14px; padding: 14px 16px 2px; background: var(--nu-hn-painel); border-radius: 12px; font-size: 14px; }
.vlr__leitura > div { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 3px 10px; font-size: 15px; }
.vlr__leitura p, .vlr__detalhes p { margin-top: 6px; }
.vlr .vlr__link { color: var(--nu-blue-text); text-align: left; font-weight: 500; }
.vlr__detalhes h4 { color: var(--nu-hn-tinta); font-size: 16px; font-weight: 500; }
@media (hover:hover) and (pointer:fine) {
  .vlr .vlr__fator:hover { background: var(--nu-blue-bg); }
  .vlr .vlr__fator:hover i { background: var(--nu-blue); }
  .vlr__link:hover { text-decoration: underline; }
}
.vlr__relacoes { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,195px),1fr)); gap: 16px 28px; margin-top: 24px; }
.vlr__relacoes h4 { color: var(--nu-hn-tinta); font-size: 16px; font-weight: 550; letter-spacing: -.015em; margin-bottom: 4px; }
.vlr__relacoes li { display: grid; grid-template-columns: minmax(0,1fr) auto; align-items: baseline; gap: 2px 8px; padding: 5px 0; }
.vlr__relacoes small { grid-column: 1/-1; font-size: 14px; }
@container leitura (max-width: 440px) {
  .vlr .vlr__fator { grid-template-columns: minmax(0,1fr) 18% 44px 18px; gap: 8px; min-height: 46px; padding-inline: 4px; font-size: 14px; }
  .vlr__barra { height: 6px; }
  .vlr > .vlr__guia { padding: 0 4px; font-size: 13px; }
  .vlr__leitura { padding-inline: 12px; }
}
@media(prefers-reduced-motion:no-preference) {
  .vlr__fator, .vlr__barra i { transition: background .18s; }
}
</style>
