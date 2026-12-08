<script setup lang="ts">
// PROTÓTIPO /simulacao — montador de carteira v3 (feedback do dono, 25/08):
// a tela mostra só a CARTEIRA; um input-gatilho abre o modal de busca com os
// ativos (busca + pills de classe, toggle sem fechar — monta com vários
// toques). Modal no padrão da casa: Teleport + useModalA11y + Esc/scrim/X.
import { ASSET_CATALOG, EXAMPLE_PORTFOLIO, fmtBRLFull, type SimAsset, type SimPortfolioInput } from './simMock'

const model = defineModel<SimPortfolioInput[]>({ required: true })

/**
 * UNIVERSO DE ATIVOS — vem de GET /tickers, não das 24 constantes do mock.
 *
 * O catálogo local (ASSET_CATALOG) tinha 24 ativos escritos à mão. Numa tela
 * que diz "monte a carteira", 24 opções é a maior distância entre o que a
 * promessa sugere e o que a tela entrega.
 *
 * Carregado SOB DEMANDA, na primeira abertura do modal — não no mount da
 * página. São ~2.000 tickers; pagar esse payload em quem só quer ver a
 * carteira de exemplo seria desperdício.
 *
 * `beta` e `factors` não vêm da API porque o MOTOR os calcula no servidor
 * (β por regressão contra o ^BVSP, fatores via ticker_factor_tags). Aqui
 * entram como placeholder e só afetam o fallback de mock, nunca o resultado
 * real. Os ativos de RENDA FIXA continuam vindo do catálogo local: não são
 * tickers, são instrumentos parametrizados.
 *
 * Falhou o fetch → fica o catálogo local. A busca nunca fica vazia.
 */
const remoteAssets = ref<SimAsset[] | null>(null)
const loadingAssets = ref(false)
const { publicFetch } = useApi()

// Tipos REAIS que a API devolve, conferidos contra produção:
// BDR · STOCK · US_STOCK · REIT · US_ETF · ETF · UNKNOWN — maiúsculos.
// Minha primeira tabela chutou 'stock'/'fund' minúsculos e 5 dos 7 tipos caíam
// em 'Ação': HGLG11, que é FII, aparecia como ação. FII vem como REIT aqui.
// US_STOCK cai em BDR por ser o balde existente mais próximo de renda variável
// estrangeira — a tela não tem classe 'internacional'.
const TYPE_TO_KLASS: Record<string, SimAsset['klass']> = {
  STOCK: 'Ação',
  REIT: 'FII',
  ETF: 'ETF',
  US_ETF: 'ETF',
  BDR: 'BDR',
  US_STOCK: 'BDR',
}
async function loadUniverse() {
  if (remoteAssets.value || loadingAssets.value) return
  loadingAssets.value = true
  try {
    // `/tickers` (sem -full) devolve 10 itens fixos e IGNORA limit, per_page,
    // search e q — verificado contra produção. Só `/tickers-full` traz o
    // universo inteiro (1.881 ativos, com PETR4/BOVA11/HGLG11).
    const r = await publicFetch<{ data: { ticker: string, name: string, type?: string }[] }>('/tickers-full')
    const rf = ASSET_CATALOG.filter((a) => a.rf)
    const mapped: SimAsset[] = (r?.data ?? [])
      .filter((t) => t?.ticker && t?.name)
      .map((t) => ({
        ticker: t.ticker,
        name: t.name,
        // UNKNOWN e qualquer tipo novo caem em 'Ação' — a classe só filtra a
        // busca; o motor não usa esse campo pra calcular nada.
        klass: TYPE_TO_KLASS[(t.type ?? '').toUpperCase()] ?? 'Ação',
        beta: 1,
        factors: {},
      }))
    // renda fixa do catálogo local entra junto: não são tickers da B3
    remoteAssets.value = mapped.length ? [...mapped, ...rf] : null
  }
  catch {
    remoteAssets.value = null
  }
  finally {
    loadingAssets.value = false
  }
}

/** Universo em uso: o remoto quando carregou, senão as 24 do mock. */
const universe = computed<SimAsset[]>(() => remoteAssets.value ?? ASSET_CATALOG)

const CLASSES = ['Todos', 'Ação', 'FII', 'ETF', 'BDR', 'Renda fixa'] as const
const klass = ref<(typeof CLASSES)[number]>('Todos')
const search = ref('')
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return universe.value.filter((a) => {
    if (klass.value !== 'Todos' && a.klass !== klass.value) return false
    if (!q) return true
    return a.ticker.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
  })
})

const DEFAULT_VALUE = 25_000
const held = computed(() => new Set(model.value.map((p) => p.ticker)))
function toggle(ticker: string) {
  if (held.value.has(ticker)) model.value = model.value.filter((p) => p.ticker !== ticker)
  else model.value = [...model.value, { ticker, value: DEFAULT_VALUE }]
}
function setValue(ticker: string, raw: string) {
  const v = Number(raw.replace(/\D/g, ''))
  model.value = model.value.map((p) => (p.ticker === ticker ? { ...p, value: Number.isFinite(v) ? v : 0 } : p))
}
function remove(ticker: string) {
  model.value = model.value.filter((p) => p.ticker !== ticker)
}
function loadExample() {
  model.value = [...EXAMPLE_PORTFOLIO]
}

const total = computed(() => model.value.reduce((s, p) => s + p.value, 0))
function meta(ticker: string) {
  return universe.value.find((a) => a.ticker === ticker)
}
function weightPct(p: SimPortfolioInput): string {
  return total.value > 0 ? `${Math.round((p.value / total.value) * 100)}%` : '—'
}

// Aportou (11/11/2026): a família de cor por classe da marca, do carvão ao
// azul claro (renda fixa carvão, ações cobalto, FIIs azul claro); ETF vai na
// sálvia e BDR no âmbar, as duas cores de apoio.
const CLASS_COLOR: Record<string, string> = {
  'Ação': 'var(--nu-alloc-stock)',
  'FII': 'var(--nu-alloc-fii)',
  'ETF': 'var(--nu-sage)',
  'BDR': 'var(--nu-amber)',
  'Renda fixa': 'var(--nu-alloc-fixed)',
}
/** a letra do selo sobre a cor da classe: carvão nas cores claras, branco nas escuras */
const CLASS_FG: Record<string, string> = { 'FII': 'var(--nu-ink)', 'ETF': 'var(--nu-ink)', 'BDR': 'var(--nu-ink)' }
const fgDe = (k: string) => CLASS_FG[k] ?? 'var(--nu-white)'

/** IR por ativo (v2 do gap tributário, dono 25/08: menos informação na
 * tela) — bolsinha "IR" só nos TRIBUTADOS, detalhe no tooltip; isento fica
 * limpo. O equivalente-BRUTO dos pós isentos segue no sub (anti-Gorila). */
function taxTip(a: SimAsset): string | null {
  if (a.rf) return a.rf.isento ? null : 'IR de 15% sobre o ganho (tabela regressiva, acima de 2 anos)'
  if (a.klass === 'FII') return null
  return 'IR estimado de 15% sobre o ganho'
}
function assetSub(a: SimAsset): string {
  if (a.rf?.indexer === 'pos' && a.rf.isento && a.rf.cdiMult)
    return `${a.name} · isenta ≈ ${Math.round((a.rf.cdiMult / 0.85) * 100)}% do CDI bruto`
  return a.name
}
const allocation = computed(() => {
  if (total.value <= 0) return []
  const byClass = new Map<string, number>()
  for (const p of model.value) {
    const k = meta(p.ticker)?.klass ?? 'Ação'
    byClass.set(k, (byClass.get(k) ?? 0) + p.value)
  }
  return [...byClass.entries()]
    .map(([k, v]) => ({ klass: k, pct: (v / total.value) * 100, color: CLASS_COLOR[k] ?? 'var(--nu-sand)' }))
    .sort((a, b) => b.pct - a.pct)
})

// carteira agrupada por classe (feedback do dono, 25/08: tags em grupos,
// não lista) — mesma ordem da barra de alocação (maior classe primeiro)
const PLURAL: Record<string, string> = { 'Ação': 'Ações', 'FII': 'FIIs', 'ETF': 'ETFs', 'BDR': 'BDRs', 'Renda fixa': 'Renda fixa' }
const grouped = computed(() => {
  const byClass = new Map<string, SimPortfolioInput[]>()
  for (const p of model.value) {
    const k = meta(p.ticker)?.klass ?? 'Ação'
    if (!byClass.has(k)) byClass.set(k, [])
    byClass.get(k)!.push(p)
  }
  return [...byClass.entries()]
    .map(([k, items]) => ({
      klass: k,
      label: PLURAL[k] ?? k,
      color: CLASS_COLOR[k] ?? 'var(--nu-sand)',
      value: items.reduce((s, p) => s + p.value, 0),
      items,
    }))
    .sort((a, b) => b.value - a.value)
})
const fmt = fmtBRLFull

/* ——— modal de busca (padrão da casa) ——— */
const open = ref(false)
const cardRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
useModalA11y(cardRef, open)
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
}
watch(open, (o) => {
  if (!import.meta.client) return
  // fechar a busca NÃO devolve o scroll se o modal do what-if segue aberto
  document.documentElement.style.overflow = o || document.querySelector('.simw') ? 'hidden' : ''
  if (o) {
    document.addEventListener('keydown', onKey)
    search.value = ''
    nextTick(() => searchRef.value?.focus())
  }
  else {
    document.removeEventListener('keydown', onKey)
  }
})
onBeforeUnmount(() => {
  if (import.meta.client) {
    document.removeEventListener('keydown', onKey)
    if (open.value) document.documentElement.style.overflow = ''
  }
})
// Enter adiciona o primeiro resultado e limpa a busca — montar no teclado
function onSearchEnter() {
  const first = filtered.value.find((a) => !held.value.has(a.ticker)) ?? filtered.value[0]
  if (!first) return
  toggle(first.ticker)
  search.value = ''
}
</script>

<template>
  <div class="spb">
    <button type="button" class="spb__trigger nu-campo" @click="open = true; loadUniverse()">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.2-3.2" /></svg>
      <span class="spb__trigger-txt">Buscar ativo…</span>
    </button>

    <!-- a carteira montada -->
    <div v-if="model.length" class="spb__cart nu-cartao-b">
      <div class="spb__cart-head">
        <span class="spb__cart-title">Sua carteira</span>
        <span class="spb__cart-total">{{ fmt(total) }}</span>
      </div>

      <NuBarra class="spb__alloc" :altura="8" :fatias="allocation.map((a) => ({ valor: a.pct, cor: a.color, rotulo: a.klass }))" />

      <!-- containers lado a lado, um por classe, fundo tingido na cor do
           tipo (feedback do dono, 25/08) -->
      <div class="spb__groups">
        <div v-for="g in grouped" :key="g.klass" class="spb__group nu-painel">
          <div class="spb__group-head">
            <span class="spb__group-name"><i class="spb__group-dot" :style="{ background: g.color }" aria-hidden="true" />{{ g.label }}</span>
            <span class="spb__group-pct">{{ Math.round((g.value / total) * 100) }}%</span>
          </div>
          <div v-for="p in g.items" :key="p.ticker" class="spb__prow">
            <NuAssetLogo :ticker="p.ticker" :letter="p.ticker[0]!" :tile-bg="g.color" :tile-fg="fgDe(g.klass)" :size="26" :radius="8" />
            <!-- o ticker em cima; o peso e a bolsinha do IR embaixo (na mesma linha eles atropelavam o valor) -->
            <span class="spb__prow-main">
              <b class="spb__prow-ticker">{{ p.ticker }}</b>
              <span class="spb__prow-sub">
                <em class="spb__prow-weight">{{ weightPct(p) }}</em>
                <SimTaxMark v-if="meta(p.ticker) && taxTip(meta(p.ticker)!)" :text="taxTip(meta(p.ticker)!)!" />
              </span>
            </span>
            <label class="spb__prow-val" :title="`Editar o valor em ${p.ticker}`">
              <span class="spb__prow-rs">R$</span>
              <input
                class="spb__prow-input" type="text" inputmode="numeric"
                :value="p.value.toLocaleString('pt-BR')"
                :aria-label="`Valor em ${p.ticker}`"
                @change="setValue(p.ticker, ($event.target as HTMLInputElement).value)"
              >
              <svg class="spb__prow-pen" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>
            </label>
            <button type="button" class="spb__prow-del" aria-label="Remover" @click="remove(p.ticker)">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="spb__cart-actions">
      <button type="button" class="nu-botao nu-botao--p nu-botao--contorno" @click="loadExample">Carteira de exemplo</button>
    </div>

    <!-- ——— modal de busca ——— -->
    <Teleport to="body">
      <div v-if="open" class="spbm" role="presentation" @click.self="open = false">
        <div ref="cardRef" class="spbm__card" role="dialog" aria-modal="true" aria-label="Buscar ativo" tabindex="-1">
          <div class="spbm__search nu-campo">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.2-3.2" /></svg>
            <input
              ref="searchRef" v-model="search" type="text" class="spbm__search-input"
              placeholder="Buscar por ticker ou nome…" @keydown.enter.prevent="onSearchEnter"
            >
            <button type="button" class="spbm__close" aria-label="Fechar" @click="open = false">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>

          <div class="spbm__filters">
            <button
              v-for="c in CLASSES" :key="c" type="button"
              class="nu-pilula nu-pilula--contorno" :aria-pressed="klass === c"
              @click="klass = c"
            >{{ c === 'Todos' ? c : PLURAL[c] ?? c }}</button>
          </div>

          <div class="spbm__list">
            <button
              v-for="a in filtered" :key="a.ticker" type="button"
              class="spbm__asset" :class="{ 'spbm__asset--held': held.has(a.ticker) }"
              @click="toggle(a.ticker)"
            >
              <NuAssetLogo :ticker="a.ticker" :letter="a.ticker[0]!" :tile-bg="CLASS_COLOR[a.klass] ?? 'var(--nu-sand)'" :tile-fg="fgDe(a.klass)" :size="36" :radius="8" />
              <span class="spbm__asset-main">
                <span class="spbm__asset-row1">
                  <b class="spbm__asset-ticker">{{ a.ticker }}</b>
                  <SimTaxMark v-if="taxTip(a)" :text="taxTip(a)!" @click.stop />
                </span>
                <span class="spbm__asset-name">{{ assetSub(a) }}</span>
              </span>
              <span class="spbm__asset-act" :class="{ 'spbm__asset-act--held': held.has(a.ticker) }" aria-hidden="true">
                <svg v-if="held.has(a.ticker)" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l5 5L20 7" /></svg>
                <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
              </span>
            </button>
            <p v-if="!filtered.length" class="spbm__empty">Nada com "{{ search }}" neste protótipo.</p>
          </div>

          <div class="spbm__foot">
            <span class="spbm__count">{{ model.length }} na carteira</span>
            <NuBotaoSeta tamanho="m" @click="open = false">Pronto</NuBotaoSeta>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
/* A segunda passada (08/12/2026): o campo é o .nu-campo, a carteira é o cartão branco do canvas com a barra por
   classe (NuBarra) e cada classe no painel creme; os filtros da busca são a pílula de contorno do site. */
.spb { max-width: 880px; display: flex; flex-direction: column; gap: 16px; }

/* o gatilho da busca: a pílula do .nu-campo, que abre a folha */
.spb__trigger { display: flex; align-items: center; gap: 12px; max-width: 640px; color: var(--nu-gray); cursor: pointer; text-align: left; }
.spb__trigger:hover { border-color: var(--nu-botao-contorno-hover); }
.spb__trigger-txt { flex: 1; color: var(--nu-placeholder); }

.spb__cart { padding: 24px; animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) backwards; }
.spb__cart-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.spb__cart-title { color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.spb__cart-total { color: var(--nu-ink); font-size: 24px; font-weight: var(--nu-w-medio); letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.spb__alloc { margin-top: 16px; }
.spb__groups { margin-top: 20px; display: flex; gap: 12px; align-items: flex-start; flex-wrap: wrap; }
.spb__group { flex: 1 1 0; min-width: 244px; padding: 12px; }
.spb__group-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 2px 4px 10px; }
.spb__group-name { display: inline-flex; align-items: center; gap: 8px; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
/* o ponto liga a classe à cor dela na barra de cima */
.spb__group-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.spb__group-pct { color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.spb__prow { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 4px 2px 4px 10px; margin-top: 6px; background: var(--nu-white); border-radius: var(--nu-r-tag); }
.spb__prow:first-of-type { margin-top: 0; }
.spb__prow-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.spb__prow-ticker { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.spb__prow-sub { display: flex; align-items: center; gap: 5px; }
.spb__prow-weight { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); font-style: normal; font-variant-numeric: tabular-nums; }
/* o valor que se edita: o sublinhado tracejado do campo da marca, que acende no cobalto no hover e no foco */
.spb__prow-val { display: inline-flex; align-items: baseline; gap: 4px; border-bottom: 1px dashed var(--nu-botao-contorno); padding: 0 1px 2px; cursor: text; transition: border-color var(--nu-dur-media) var(--nu-ease-cor); }
.spb__prow-val:hover, .spb__prow-val:focus-within { border-color: var(--nu-blue); }
.spb__prow-val:hover .spb__prow-pen, .spb__prow-val:focus-within .spb__prow-pen { color: var(--nu-blue); }
.spb__prow-rs { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); }
.spb__prow-input { width: 58px; border: none; background: transparent; outline: none; text-align: right; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); font-family: inherit; font-variant-numeric: tabular-nums; }
.spb__prow-pen { color: var(--nu-botao-contorno); flex-shrink: 0; align-self: center; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
/* o X: alvo de 44px num desenho pequeno */
.spb__prow-del {
  width: 32px; height: 44px; margin: -4px 0; flex-shrink: 0; border: none; border-radius: var(--nu-r-tag);
  background: transparent; color: var(--nu-gray); cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
  transition: background var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.spb__prow-del:hover { background: var(--nu-red-bg); color: var(--nu-red-text); }
.spb__prow-del:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.spb__cart-actions { display: flex; }

/* ——— a folha da busca: cartão branco de raio 24 com a sombra de folha ——— */
.spbm {
  position: fixed; inset: 0; z-index: 120;
  display: flex; align-items: flex-start; justify-content: center; padding: clamp(18px, 8vh, 88px) 18px 18px;
  background: var(--nu-day-backdrop); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
  animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor) both;
}
.spbm__card {
  width: min(560px, 100%); max-height: min(660px, calc(100dvh - 36px)); display: flex; flex-direction: column;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); padding: 20px 20px 16px; box-shadow: var(--nu-cartao-sombra-folha);
  outline: none; animation: nu-subir var(--nu-dur-lenta) var(--nu-ease-saida) backwards;
}
.spbm__search { display: flex; align-items: center; gap: 10px; padding: 0 4px 0 18px; color: var(--nu-gray); }
.spbm__search:focus-within { outline-color: var(--nu-blue); border-color: var(--nu-blue); }
.spbm__search-input { flex: 1; min-width: 0; border: none; background: transparent; outline: none; color: var(--nu-ink); font-size: 16px; font-weight: var(--nu-w-texto); font-family: inherit; }
.spbm__search-input::placeholder { color: var(--nu-placeholder); }
.spbm__close {
  width: 40px; height: 40px; flex-shrink: 0; border: none; border-radius: 50%; background: transparent; color: var(--nu-ink); cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; transition: background var(--nu-dur-media) var(--nu-ease-cor);
}
.spbm__close:hover { background: var(--nu-painel); }
.spbm__close:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.spbm__filters { margin-top: 14px; display: flex; gap: 6px; flex-wrap: wrap; }

/* a lista: linhas de 56 com o fio do cartão; a escolhida é a linha marcada com o ✓ cobalto */
.spbm__list { margin-top: 12px; flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; }
.spbm__asset {
  display: flex; align-items: center; gap: 12px; text-align: left; min-height: 56px; padding: 8px 10px;
  background: transparent; border: 0; border-top: 1px solid var(--nu-cartao-fio); border-radius: 0; cursor: pointer; font-family: inherit;
  transition: background var(--nu-dur-media) var(--nu-ease-cor);
}
.spbm__asset:first-child { border-top: 0; }
.spbm__asset:hover { background: var(--nu-row-hover); }
.spbm__asset:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.spbm__asset--held, .spbm__asset--held:hover { background: var(--nu-linha-marcada); }
.spbm__asset-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.spbm__asset-row1 { display: flex; align-items: baseline; gap: 8px; }
.spbm__asset-ticker { color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }
.spbm__asset-name { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.spbm__asset-act {
  width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
  background: var(--nu-white); color: var(--nu-ink); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno);
  transition: background var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.spbm__asset-act--held { background: var(--nu-blue); color: var(--nu-white); box-shadow: none; }
.spbm__empty { margin: 14px 4px; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); }

.spbm__foot { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--nu-cartao-fio); display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.spbm__count { color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }

@media (max-width: 480px) {
  .spb__group { min-width: 100%; }
  .spb__cart { padding: 20px; }
}
</style>
