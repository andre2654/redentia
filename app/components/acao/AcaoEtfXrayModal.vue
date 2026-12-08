<script setup lang="ts">
// Modal do raio-X de ETF — o detalhe que a Opção B tirou da página: carteira
// completa, exposição look-through (com "via NASD11"), correlação 90d/12m com
// matriz N×N, avisos anti-confusão e a ficha cadastral. Mesmo chrome do
// NuDayModal (Teleport, backdrop com blur, Escape/click fecham, scroll-lock,
// useModalA11y) — não reusa o componente em si porque aquele é um modal de
// TEXTO (blocos <p v-html>) e este carrega listas e tabela.
// Robustez (11/11/2026): o véu da base (--nu-veu) e a sombra de flutuar; entra
// com o fundo surgindo e o cartão subindo (tempos e curvas dos tokens) e SAI
// com o inverso, rápido; o fechar é o círculo de 44px com o X desenhado (não o
// caractere); as duas escolhas (Consolidada/Árvore, 12 meses/90 dias) são o
// NuTrilho, com a pílula que desliza; as leituras são o NuSelo; a linha que
// leva ao ativo ganha a seta discreta no lugar do círculo azul.
// Segunda passada (08/12/2026): a casca é a NuFolha (branca, raio 24, sombra de folha,
// título de seção); rótulos sem caixa alta; setores em português; as barras azuis
// como as da página; sem travessão no texto.
import type { AcaoEtfXrayVM, AcaoTag, EtfXrayMatrix } from '~/types/acao'
import type { OpcaoDoTrilho } from '~/components/nu/NuTrilho.vue'

const props = defineProps<{
  open: boolean
  ticker: string
  asOfLabel: string
  modal: AcaoEtfXrayVM['modal']
}>()

const emit = defineEmits<{ close: [] }>()

// a casca é a NuFolha da base (véu, foco preso, Esc, rola por dentro, folha do pé no celular)
const aberta = computed({ get: () => props.open, set: (v: boolean) => { if (!v) emit('close') } })

// os setores chegam em inglês (a classificação da fonte): a tela fala português
const SETORES: Record<string, string> = {
  'Financial Services': 'Financeiro', Financial: 'Financeiro', Financials: 'Financeiro',
  Energy: 'Energia', Utilities: 'Utilidade pública', 'Basic Materials': 'Materiais básicos', Materials: 'Materiais básicos',
  Industrials: 'Indústria', 'Consumer Defensive': 'Consumo não cíclico', 'Consumer Staples': 'Consumo não cíclico',
  'Consumer Cyclical': 'Consumo cíclico', 'Consumer Discretionary': 'Consumo cíclico', Healthcare: 'Saúde', 'Health Care': 'Saúde',
  Technology: 'Tecnologia', 'Information Technology': 'Tecnologia', 'Communication Services': 'Comunicações',
  'Real Estate': 'Imobiliário', Other: 'Outros', Others: 'Outros',
}
// seis cores distintas (a paleta de cinco repetia o azul no sexto setor)
const CORES = ['var(--nu-alloc-stock)', 'var(--nu-alloc-fixed)', 'var(--nu-alloc-crypto)', 'var(--nu-alloc-fii)', 'var(--nu-alloc-cash)', 'var(--nu-sand)']
const setores = computed(() => props.modal.sectorBar.map((s, i) => ({ ...s, label: SETORES[s.label] ?? s.label, color: CORES[i % CORES.length]! })))

const period = ref<'12m' | '90d'>('12m')
const PERIODOS: OpcaoDoTrilho<'12m' | '90d'>[] = [{ valor: '12m', rotulo: '12 meses' }, { valor: '90d', rotulo: '90 dias' }]
const VISTAS: OpcaoDoTrilho<'consolidada' | 'arvore'>[] = [{ valor: 'consolidada', rotulo: 'Consolidada' }, { valor: 'arvore', rotulo: 'Árvore' }]
const tomDoSelo = (v: AcaoTag['variant']) => (v === 'green' ? 'verde' : v === 'amber' ? 'ambar' : 'neutro')
const corrRows = computed(() => (period.value === '12m' ? props.modal.rows12 : props.modal.rows90))
const matrix = computed<EtfXrayMatrix | null>(() =>
  (period.value === '12m' ? props.modal.matrix12 : props.modal.matrix90),
)

// As duas visualizações do look-through: a consolidada (todos os ativos
// finais já ponderados) e a árvore (nível a nível). Cache antigo do CDN pode
// vir sem a árvore — aí o toggle nem aparece e fica só a consolidada.
const view = ref<'consolidada' | 'arvore'>('consolidada')
const hasTree = computed(() => props.modal.tree.length > 0)

// Normaliza as barras da consolidada pelo maior ativo final.
const maxAssetPct = computed(() => Math.max(1e-6, ...props.modal.assetsAll.map((h) => h.pct)))
const maxTreeEff = computed(() => {
  let max = 1e-6
  const walk = (nodes: typeof props.modal.tree) => {
    for (const n of nodes) {
      if (n.pctEff !== null && n.pctEff > max) max = n.pctEff
      if (n.children.length) walk(n.children)
    }
  }
  walk(props.modal.tree)
  return max
})

/** Célula da matriz: verde/vermelho com alpha pela magnitude. */
function cellStyle(v: number | null): Record<string, string> {
  if (v == null) return { background: 'var(--nu-hm-empty)', color: 'var(--nu-gray)' }
  const alpha = 0.1 + 0.85 * Math.min(1, Math.abs(v))
  const rgb = v >= 0 ? 'var(--nu-hm-green-rgb)' : 'var(--nu-hm-red-rgb)'
  const ink = Math.abs(v) > 0.55 ? 'var(--nu-white)' : v >= 0 ? 'var(--nu-hm-green-ink)' : 'var(--nu-hm-red-ink)'
  return { background: `rgba(${rgb}, ${alpha})`, color: ink }
}

const nfCell = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
</script>

<template>
  <NuFolha v-model:aberta="aberta" :titulo="`${ticker} por dentro`" :apoio="asOfLabel" :largura="760">

        <div v-if="modal.warnings.length" class="axm__warnings">
          <div v-for="w in modal.warnings" :key="w" class="axm__warning">{{ w }}</div>
        </div>

        <div v-if="setores.length || modal.assetsAll.length" class="axm__block">
          <div class="axm__corr-head">
            <div class="axm__lbl">No fim, onde seu dinheiro está</div>
            <NuTrilho v-if="hasTree" v-model="view" :opcoes="VISTAS" tamanho="p" rotulo="Como ver a exposição" />
          </div>
          <template v-if="setores.length">
            <NuBarra :fatias="setores.map((s) => ({ valor: s.pct, cor: s.color, rotulo: s.label }))" :altura="10" class="axm__bar" />
            <NuLegenda :itens="setores.map((s) => ({ rotulo: s.label, cor: s.color, valor: s.pctLabel }))" class="axm__legend" />
          </template>

          <template v-if="view === 'consolidada' || !hasTree">
            <div class="axm__viewsub">{{ modal.assetsAll.length }} ativos finais, já ponderados pela transparência: fundo dentro de fundo vira o peso real de cada papel.</div>
            <div v-if="modal.assetsAll.length" class="axm__rows axm__scroll">
              <component
                :is="a.ticker ? 'a' : 'div'"
                v-for="a in modal.assetsAll"
                :key="a.rank"
                v-bind="a.ticker ? { href: `/asset/${a.ticker}` } : {}"
                class="axm__row"
                :class="{ 'axm__row--link': a.ticker }"
              >
                <span class="axm__row-rank">{{ a.rank }}</span>
                <span class="axm__row-name">
                  <b v-if="a.ticker">{{ a.ticker }}</b>
                  <span v-if="a.name !== a.ticker" class="axm__row-sub">{{ a.name }}</span>
                  <span v-for="v in a.via" :key="v" class="axm__via">via {{ v }}</span>
                </span>
                <span class="axm__row-bar"><span class="axm__row-fill" :style="{ width: `${(a.pct / maxAssetPct) * 100}%` }" /></span>
                <span class="axm__row-pct">{{ a.pctLabel }}</span>
                <svg v-if="a.ticker" class="axm__go" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
              </component>
            </div>
          </template>

          <template v-else>
            <div class="axm__viewsub">{{ modal.tree.length }} posições diretas. Abra os fundos pra descer de nível. O peso forte é a fração do pai; o "% do ETF" é quanto chega de verdade no seu bolso.</div>
            <div class="axm__scroll">
              <AcaoEtfXrayTree :nodes="modal.tree" :max-eff="maxTreeEff" />
            </div>
          </template>
        </div>

        <div v-if="corrRows.length || matrix" class="axm__block">
          <div class="axm__corr-head">
            <div class="axm__lbl">Com o que ele se move</div>
            <NuTrilho v-model="period" :opcoes="PERIODOS" tamanho="p" rotulo="Período da correlação" />
          </div>
          <div v-if="corrRows.length" class="axm__corr">
            <div v-for="r in corrRows" :key="r.symbol" class="axm__corr-row">
              <span class="axm__corr-sym">{{ r.symbol }}</span>
              <span class="axm__corr-track">
                <span class="axm__corr-mid" />
                <span class="axm__corr-fill" :class="{ 'axm__corr-fill--neg': r.neg }" :style="r.neg ? { right: '50%', width: `${r.magPct / 2}%` } : { left: '50%', width: `${r.magPct / 2}%` }" />
              </span>
              <span class="axm__corr-val" :class="{ 'axm__corr-val--neg': r.neg }">{{ r.corrLabel }}</span>
              <NuSelo :tom="tomDoSelo(r.tag.variant)" tamanho="p" class="axm__corr-selo">{{ r.tag.text }}</NuSelo>
            </div>
          </div>
          <div v-if="matrix" class="axm__matrix-scroll">
            <table class="axm__matrix">
              <thead>
                <tr>
                  <th />
                  <th v-for="s in matrix.symbols" :key="s">{{ s }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, i) in matrix.matrix" :key="matrix.symbols[i]">
                  <th>{{ matrix.symbols[i] }}</th>
                  <td v-for="(v, j) in row" :key="j" :style="cellStyle(v)">{{ v == null ? '—' : nfCell.format(v) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="modal.fundInfoRows.length" class="axm__block">
          <div class="axm__lbl">Ficha do fundo</div>
          <NuStatList :rows="modal.fundInfoRows" />
        </div>

    <template #pe>
      <NuBotaoSeta tamanho="p" variante="contorno" sem-seta @click="emit('close')">Fechar</NuBotaoSeta>
    </template>
  </NuFolha>
</template>

<style scoped>
/* segunda passada (08/12/2026): a casca é a NuFolha; aqui só o miolo */
.axm__warnings { display: flex; flex-direction: column; gap: 8px; }
.axm__warning { padding: 12px 16px; border-radius: var(--nu-r-cartao-p); background: var(--nu-amber-bg); color: var(--nu-amber-text); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.5; }

.axm__block + .axm__block, .axm__warnings + .axm__block { margin-top: 32px; padding-top: 28px; border-top: 1px solid var(--nu-cartao-fio); }
.axm__lbl { color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }
.axm__bar { margin-top: 14px; }
.axm__legend { margin-top: 12px; }

.axm__viewsub { margin-top: 12px; color: var(--nu-gray); font-size: 13.5px; line-height: 1.5; }
/* lista longa rola dentro do bloco: a folha não vira um poço */
.axm__scroll { position: relative; isolation: isolate; max-height: 420px; overflow-y: auto; overscroll-behavior: contain; padding: 0 10px 0 8px; margin: 12px -8px 0; }
.axm__row { position: relative; display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 6px 0; border-top: 1px solid var(--nu-cartao-fio); color: inherit; text-decoration: none; }
.axm__row--link::before {
  content: ''; position: absolute; inset: 2px -8px; z-index: -1; border-radius: 12px; background: var(--nu-row-hover);
  opacity: 0; transition: opacity var(--nu-dur-media) var(--nu-ease-cor);
}
.axm__row--link:hover::before, .axm__row--link:focus-visible::before { opacity: 1; }
.axm__row--link:focus-visible { outline: none; }
.axm__row--link:focus-visible::before { outline: 3px solid var(--nu-blue); }
.axm__row--link:hover .axm__row-name b { color: var(--nu-blue-text); }
.axm__row-rank { width: 24px; flex-shrink: 0; color: var(--nu-gray); font-size: 13px; text-align: right; font-variant-numeric: tabular-nums; }
.axm__row-name { flex: 1.3; min-width: 0; display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.axm__row-name b { color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.axm__row-sub { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--nu-gray); font-size: 13.5px; }
.axm__via { padding: 0 8px; border-radius: var(--nu-r-pill); background: var(--nu-painel); color: var(--nu-gray); font-size: 12px; font-weight: var(--nu-w-medio); white-space: nowrap; }
.axm__row-type { width: 104px; flex-shrink: 0; color: var(--nu-gray); font-size: 12px; font-weight: var(--nu-w-medio); }
.axm__row-bar { flex: 1; height: 6px; min-width: 56px; overflow: hidden; border-radius: var(--nu-r-pill); background: var(--nu-painel-fio); }
.axm__row-fill { display: block; height: 100%; border-radius: var(--nu-r-pill); background: var(--nu-blue); }
.axm__row-pct { min-width: 58px; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); text-align: right; font-variant-numeric: tabular-nums; }
.axm__go { flex-shrink: 0; color: var(--nu-gray); transition: color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-saida); }
.axm__row--link:hover .axm__go, .axm__row--link:focus-visible .axm__go { color: var(--nu-blue-text); transform: translateX(2px); }

.axm__corr-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.axm__corr { margin-top: 12px; }
.axm__corr-row { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 6px 0; border-top: 1px solid var(--nu-cartao-fio); }
.axm__corr-selo { flex: none; }
.axm__corr-sym { width: 68px; flex-shrink: 0; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); }
.axm__corr-track { position: relative; flex: 1; height: 6px; background: var(--nu-painel-fio); border-radius: var(--nu-r-pill); }
.axm__corr-mid { position: absolute; left: 50%; top: -4px; bottom: -4px; width: 2px; background: var(--nu-sand); border-radius: 1px; }
.axm__corr-fill { position: absolute; top: 0; bottom: 0; background: var(--nu-green); border-radius: var(--nu-r-pill); }
.axm__corr-fill--neg { background: var(--nu-red); }
.axm__corr-val { width: 46px; color: var(--nu-ink); font-size: 13px; font-weight: var(--nu-w-medio); text-align: right; font-variant-numeric: tabular-nums; }
.axm__corr-val--neg { color: var(--nu-red-text); }

/* a matriz: mapa de calor (cada célula pinta pela correlação), num invólucro que rola */
.axm__matrix-scroll { overflow-x: auto; margin-top: 14px; }
.axm__matrix { border-collapse: separate; border-spacing: 3px; min-width: 560px; font-variant-numeric: tabular-nums; }
.axm__matrix th { padding: 5px 6px; color: var(--nu-gray); font-size: 12px; font-weight: var(--nu-w-medio); text-align: center; white-space: nowrap; }
.axm__matrix tbody th { text-align: right; }
.axm__matrix td { min-width: 50px; padding: 8px 6px; border-radius: 8px; font-size: 12px; font-weight: var(--nu-w-medio); text-align: center; }

@media (max-width: 760px) {
  .axm__row-type { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .axm__row--link::before, .axm__go { transition: none; }
  .axm__row--link:hover .axm__go { transform: none; }
}
</style>
