<script setup lang="ts">
// O cartão de ativo (leva 2, 05/12/2026): a mesma informação da imagem que vai
// no WhatsApp (chat-service, src/render/pecas/cartao-de-ativo.ts), aqui em HTML
// com os tokens. Ordem de importância: o ticker, o PREÇO com a pílula do dia,
// o traço do período com a bandeirinha hasteada no último ponto, "Na sua
// carteira" (ou a linha discreta de quem não tem), até quatro destaques e
// "o que vem" no pé. Branco sobre o creme do painel, como o cartão da carteira.
// Tudo o que é opcional some sem deixar buraco. Desenhado para 320 px.
import type { CartaoDeAtivo, ClasseDoAtivo } from '~/types/chat-pecas'

const props = withDefaults(defineProps<{
  cartao: CartaoDeAtivo
  /** dentro do carrossel: ocupa a altura toda e manda o "o que vem" para o texto */
  noCarrossel?: boolean
}>(), { noCarrossel: false })

const L = 1000
const A = 300
const uid = useId()
const gradId = computed(() => `pat-${String(uid).replace(/[^a-zA-Z0-9_-]/g, '')}`)

const CLASSE: Record<ClasseDoAtivo, string> = {
  acao: 'Ação', fii: 'FII', etf: 'ETF', bdr: 'BDR', cripto: 'Cripto', tesouro: 'Tesouro', indice: 'Índice', moeda: 'Moeda',
}

const c = computed(() => props.cartao)
const unidade = computed(() => c.value.unidade ?? 'brl')
const classe = computed(() => (c.value.classe ? CLASSE[c.value.classe] : ''))
const preco = computed(() => valorDaPeca(c.value.preco, unidade.value))
const rotuloDoDia = computed(() => (c.value.classe === 'cripto' ? 'em 24h' : 'hoje'))
const sentido = (v: number | undefined) => (v === undefined ? '' : v > 0.004 ? 'sobe' : v < -0.004 ? 'cai' : '')

const ys = computed(() => (c.value.serie && c.value.serie.length >= 2 ? c.value.serie : []))
const serie = computed(() => caminhoDaSerie(ys.value, L, A, 0.12))
const area = computed(() => (serie.value.d ? `${serie.value.d}L${L},${A}L0,${A}Z` : ''))
const fim = computed(() => serie.value.pontos[serie.value.pontos.length - 1] ?? { x: L, y: A / 2 })
const guia = computed(() => serie.value.pontos[0]?.y ?? A / 2)
/** a variação no período: a que veio, ou a do primeiro ao último ponto do traço */
const movimento = computed<number | undefined>(() => {
  if (c.value.variacao_no_periodo_pct !== undefined) return c.value.variacao_no_periodo_pct
  const s = ys.value
  if (s.length < 2 || !s[0]) return undefined
  return ((s[s.length - 1]! - s[0]) / Math.abs(s[0])) * 100
})
const periodo = computed(() => c.value.periodo ?? `${ys.value.length} pregões`)

function quantidade(q: number): string {
  const n = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: c.value.classe === 'cripto' ? 8 : 4 }).format(Math.abs(q))
  const k = c.value.classe
  const nome = k === 'cripto' || k === 'moeda' ? c.value.ticker
    : k === 'acao' || k === 'bdr' ? (q === 1 ? 'ação' : 'ações')
    : k === 'fii' || k === 'etf' ? (q === 1 ? 'cota' : 'cotas')
    : q === 1 ? 'unidade' : 'unidades'
  return `${q < 0 ? '-' : ''}${n} ${nome}`
}

const carteira = computed(() => {
  const p = c.value.na_carteira
  if (!p) return null
  const detalhes = [`${valorDaPeca(p.pct, 'pct', { sinal: false })} do patrimônio`]
  if (p.quantidade !== undefined) detalhes.push(quantidade(p.quantidade))
  return {
    valor: valorDaPeca(Math.abs(p.valor) >= 1000 ? Math.round(p.valor) : p.valor, 'brl'),
    resultado: p.resultado_pct !== undefined ? valorDaPeca(p.resultado_pct, 'pct') : '',
    sentido: sentido(p.resultado_pct),
    peso: Math.max(1.5, Math.min(100, p.pct)),
    detalhes: detalhes.join(' · '),
  }
})

/** o valor do destaque: o sinal só no negativo ("DY 12 meses 8,9%", "No ano -4,2%") */
const destaques = computed(() =>
  (c.value.destaques ?? []).slice(0, props.noCarrossel ? 2 : 4).map((d) => ({
    ...d,
    texto: valorDaPeca(d.valor, d.unidade ?? 'numero', { sinal: d.valor < 0 }),
    cai: (d.unidade ?? 'numero') === 'pct' && d.valor < 0,
  })),
)

const rotulo = computed(() => {
  const x = c.value
  const partes = [`${x.ticker}${x.nome ? `, ${x.nome}` : ''}: ${preco.value}`]
  if (x.variacao_pct !== undefined) partes.push(`${valorDaPeca(x.variacao_pct, 'pct')} ${rotuloDoDia.value}`)
  if (x.quando) partes.push(x.quando)
  if (movimento.value !== undefined && ys.value.length) partes.push(`em ${periodo.value}, ${valorDaPeca(movimento.value, 'pct')}`)
  if (carteira.value) partes.push(`na sua carteira ${carteira.value.valor}, ${carteira.value.detalhes}${carteira.value.resultado ? `, ${carteira.value.resultado} desde a compra` : ''}`)
  else partes.push('você não tem na carteira')
  for (const d of destaques.value) partes.push(`${d.rotulo} ${d.texto}`)
  if (x.proximo && !props.noCarrossel) partes.push(`o que vem: ${x.proximo}`)
  return partes.join('; ')
})
</script>

<template>
  <section class="pat" :class="{ 'pat--carrossel': noCarrossel }" role="group" :aria-label="rotulo">
    <header class="pat__topo">
      <div class="pat__quem">
        <p class="pat__ticker">{{ cartao.ticker }}</p>
        <p v-if="cartao.nome" class="pat__nome">{{ cartao.nome }}</p>
      </div>
      <span v-if="classe" class="pat__classe">{{ classe }}</span>
    </header>

    <p class="pat__preco">{{ preco }}</p>
    <p v-if="cartao.variacao_pct !== undefined || cartao.quando" class="pat__dia">
      <span v-if="cartao.variacao_pct !== undefined" class="pat__pilula" :class="sentido(cartao.variacao_pct) && `pat__pilula--${sentido(cartao.variacao_pct)}`">
        <svg v-if="sentido(cartao.variacao_pct)" class="pat__seta" viewBox="0 0 12 12" aria-hidden="true">
          <path :d="sentido(cartao.variacao_pct) === 'sobe' ? 'M2 8 L6 3 L10 8' : 'M2 4 L6 9 L10 4'" />
        </svg>
        <strong>{{ valorDaPeca(cartao.variacao_pct, 'pct') }}</strong> {{ rotuloDoDia }}
      </span>
      <span v-if="cartao.quando" class="pat__quando">{{ cartao.quando }}</span>
    </p>

    <div v-if="serie.d" class="pat__traco">
      <p class="pat__periodo">
        <span class="pat__periodo-rot">{{ periodo }}</span>
        <span v-if="movimento !== undefined" class="pat__mov" :class="sentido(movimento) && `pat__mov--${sentido(movimento)}`">{{ valorDaPeca(movimento, 'pct') }}</span>
      </p>
      <div class="pat__area">
        <svg :viewBox.attr="`0 0 ${L} ${A}`" preserveAspectRatio="none" class="pat__svg" role="img">
          <title>{{ `${cartao.ticker} em ${periodo}: de ${valorDaPeca(ys[0] ?? 0, unidade)} a ${valorDaPeca(ys[ys.length - 1] ?? 0, unidade)}` }}</title>
          <defs>
            <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="var(--nu-blue)" stop-opacity="0.2" />
              <stop offset="1" stop-color="var(--nu-blue)" stop-opacity="0" />
            </linearGradient>
          </defs>
          <line x1="0" :x2.attr="L" :y1.attr="guia" :y2.attr="guia" stroke="var(--nu-sand-3)" stroke-width="1.2" stroke-dasharray="2 5" vector-effect="non-scaling-stroke" />
          <path :d="area" :fill="`url(#${gradId})`" />
          <path :d="serie.d" fill="none" stroke="var(--nu-blue)" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" />
        </svg>
        <span class="pat__ponto" :style="{ left: `${(fim.x / L) * 100}%`, top: `${(fim.y / A) * 100}%` }" aria-hidden="true" />
        <span class="pat__bandeira" :style="{ left: `${(fim.x / L) * 100}%`, top: `${(fim.y / A) * 100}%` }" aria-hidden="true">
          <ChatBandeira haste :largura="15" cor="var(--nu-blue)" />
        </span>
      </div>
    </div>

    <div v-if="carteira" class="pat__carteira">
      <p class="pat__carteira-topo">
        <span class="pat__eyebrow">Na sua carteira</span>
        <span v-if="carteira.resultado" class="pat__resultado" :class="carteira.sentido && `pat__resultado--${carteira.sentido}`">{{ carteira.resultado }} <span class="pat__resultado-rot">desde a compra</span></span>
      </p>
      <p class="pat__carteira-valor">{{ carteira.valor }}</p>
      <div class="pat__peso" aria-hidden="true"><span :style="{ width: `${carteira.peso}%` }" /></div>
      <p class="pat__carteira-det">{{ carteira.detalhes }}</p>
    </div>
    <p v-else class="pat__sem">
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /></svg>
      Você não tem na carteira
    </p>

    <ul v-if="destaques.length" class="pat__destaques">
      <li v-for="d in destaques" :key="d.rotulo" class="pat__destaque">
        <span class="pat__destaque-rot">{{ d.rotulo }}</span>
        <span class="pat__destaque-val" :class="{ 'pat__destaque-val--cai': d.cai }">{{ d.texto }}</span>
      </li>
    </ul>

    <p v-if="cartao.proximo && !noCarrossel" class="pat__vem">
      <svg class="pat__cal" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="4.5" width="18" height="16.5" rx="4" class="pat__cal-corpo" />
        <path d="M3 9.5 H21 M8 2.5 V6.5 M16 2.5 V6.5" class="pat__cal-traco" />
        <rect x="12.5" y="13" width="4.5" height="4.5" rx="1.3" class="pat__cal-dia" />
      </svg>
      <span class="pat__vem-txt"><span class="pat__eyebrow pat__eyebrow--azul">O que vem</span>{{ cartao.proximo }}</span>
    </p>

    <p v-if="cartao.fonte" class="pat__fonte"><span class="pat__fonte-chip">{{ cartao.fonte }}</span></p>
  </section>
</template>

<style scoped>
.pat {
  position: relative; display: flex; flex-direction: column; min-width: 0; max-width: 100%;
  padding: 16px 16px 14px; border-radius: var(--nu-r-panel);
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco); color: var(--nu-ink);
  font-variant-numeric: tabular-nums;
  animation: nu-subir var(--nu-dur-lenta) var(--nu-ease-saida) both;
}
.pat--carrossel { height: 100%; animation: none; }

.pat__topo { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.pat__quem { min-width: 0; }
.pat__ticker { margin: 0; font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); line-height: 1.15; }
.pat__nome { margin: 2px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.35; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pat__classe {
  flex: none; margin-top: 2px; padding: 3px 10px; border-radius: var(--nu-r-pill);
  background: var(--nu-cream); color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); line-height: 1.5;
}

.pat__preco { margin: 12px 0 0; font-size: 34px; font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-display); line-height: 1.05; overflow-wrap: anywhere; }
.pat__dia { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin: 10px 0 0; }
.pat__pilula {
  display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: var(--nu-r-pill);
  background: var(--nu-cream); color: var(--nu-gray-3); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); line-height: 1.5;
}
.pat__pilula strong { font-weight: var(--nu-w-forte); }
.pat__pilula--sobe { background: var(--nu-green-bg); color: var(--nu-green-text); }
.pat__pilula--cai { background: var(--nu-red-bg); color: var(--nu-red-text); }
.pat__seta { width: 10px; height: 10px; flex: none; }
.pat__seta path { fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.pat__quando { min-width: 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); }

.pat__traco { margin-top: 16px; }
.pat__periodo { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin: 0; }
.pat__periodo-rot, .pat__eyebrow {
  color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-caixa); text-transform: uppercase; line-height: 1.4;
}
.pat__mov { font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); }
.pat__mov--sobe { color: var(--nu-green-text); }
.pat__mov--cai { color: var(--nu-red-text); }
/* a folga à direita deixa o pano da bandeira caber dentro do cartão */
.pat__area { position: relative; height: 96px; margin: 26px 16px 0 0; }
.pat--carrossel .pat__area { height: 76px; }
.pat__svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: visible; animation: pat-tracar var(--nu-dur-entrada) var(--nu-ease-saida) both; }
@keyframes pat-tracar { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
.pat__ponto {
  position: absolute; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%;
  background: var(--nu-white); box-shadow: inset 0 0 0 2.5px var(--nu-blue), 0 0 0 4px var(--nu-tile-blue-bg);
}
.pat__bandeira { position: absolute; transform: translate(-4.3%, -100%); transform-origin: bottom left; }

.pat__carteira { margin-top: 16px; padding: 12px 14px 13px; border-radius: var(--nu-r-tile); background: var(--nu-cream); }
.pat__carteira-topo { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0; }
.pat__carteira-topo .pat__eyebrow { color: var(--nu-ink); }
.pat__resultado { flex: none; color: var(--nu-ink); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-forte); }
.pat__resultado--sobe { color: var(--nu-green-text); }
.pat__resultado--cai { color: var(--nu-red-text); }
.pat__resultado-rot { color: var(--nu-gray); font-weight: var(--nu-w-medio); }
.pat__carteira-valor { margin: 6px 0 0; font-size: var(--nu-fs-2xl); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); line-height: 1.15; overflow-wrap: anywhere; }
.pat__peso { height: 6px; margin-top: 10px; border-radius: var(--nu-r-pill); background: var(--nu-white); overflow: hidden; }
.pat__peso span { display: block; height: 100%; border-radius: var(--nu-r-pill); background: var(--nu-blue); transform-origin: left; animation: pat-crescer var(--nu-dur-entrada) var(--nu-ease-saida) both; }
@keyframes pat-crescer { from { transform: scaleX(0); } }
.pat__carteira-det { margin: 7px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); }

.pat__sem { display: flex; align-items: center; gap: 7px; margin: 14px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.pat__sem svg { width: 14px; height: 14px; flex: none; }
.pat__sem circle { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-dasharray: 2.6 2.6; }

.pat__destaques { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 12px 0 0; padding: 0; list-style: none; }
.pat__destaque { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 9px 11px; border-radius: var(--nu-r-chip); box-shadow: inset 0 0 0 1px var(--nu-line-2); }
.pat__destaque-rot { color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pat__destaque-val { font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pat__destaque-val--cai { color: var(--nu-red-text); }

.pat__vem { display: flex; align-items: center; gap: 10px; margin: 12px 0 0; padding: 10px 12px; border-radius: var(--nu-r-chip); background: var(--nu-tile-blue-bg); }
.pat__cal { width: 22px; height: 22px; flex: none; }
.pat__cal-corpo { fill: var(--nu-white); stroke: var(--nu-blue-text); stroke-width: 2; }
.pat__cal-traco { fill: none; stroke: var(--nu-blue-text); stroke-width: 2; stroke-linecap: round; }
.pat__cal-dia { fill: var(--nu-blue-text); }
.pat__vem-txt { display: flex; flex-direction: column; min-width: 0; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); line-height: 1.35; }
.pat__eyebrow--azul { color: var(--nu-blue-text); }

.pat__fonte { margin: 12px 0 0; display: flex; }
.pat--carrossel .pat__fonte { margin-top: auto; padding-top: 12px; }
.pat__fonte-chip {
  max-width: 100%; padding: 3px 9px; border-radius: var(--nu-r-pill); box-shadow: inset 0 0 0 1px var(--nu-line-2); color: var(--nu-gray);
  font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); line-height: 1.5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .pat, .pat__svg, .pat__peso span { animation: none; }
}
</style>
