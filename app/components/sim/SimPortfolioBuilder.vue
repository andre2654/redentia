<script setup lang="ts">
// PROTÓTIPO /simulacao — montador de carteira v3 (feedback do dono, 25/08):
// a tela mostra só a CARTEIRA; um input-gatilho abre o modal de busca com os
// ativos (busca + pills de classe, toggle sem fechar — monta com vários
// toques). Modal no padrão da casa: Teleport + useModalA11y + Esc/scrim/X.
import { ASSET_CATALOG, EXAMPLE_PORTFOLIO, fmtBRLFull, type SimAsset, type SimPortfolioInput } from './simMock'

const example = defineModel<boolean>('example', { default: false })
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
const remoteAssets = useState<SimAsset[] | null>('simulacao:catalogo', () => null)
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
    const r = await publicFetch<{ data: { ticker: string, name: string, type?: string }[] }>('/tickers-full', { timeout: 12000, retry: 0 })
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
const ordemAoEditar = ref<string[]>([])
const editando = ref('')
const digitado = ref('')
function editar(ticker: string, input: HTMLInputElement) {
  ordemAoEditar.value = grouped.value.map(g => g.klass)
  editando.value = ticker
  digitado.value = input.value
  input.select()
}
function setValue(ticker: string, raw: string) {
  digitado.value = raw
  const entrada = raw.trim().replace(/^R\$\s*/, '')
  const valor = /^\d+\.\d{1,2}$/.test(entrada) ? entrada : entrada.replaceAll('.', '').replace(',', '.')
  const v = /^\d+(?:\.\d{0,2})?$/.test(valor) ? Number(valor) : 0
  model.value = model.value.map((p) => (p.ticker === ticker ? { ...p, value: Number.isFinite(v) ? v : 0 } : p))
}
function remove(ticker: string) {
  model.value = model.value.filter((p) => p.ticker !== ticker)
}
function loadExample() {
  example.value = true
  model.value = EXAMPLE_PORTFOLIO.map(p => ({ ...p }))
}

watch(() => model.value.length, n => { if (!n) example.value = false })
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
    .sort((a, b) => editando.value
      ? ordemAoEditar.value.indexOf(a.klass) - ordemAoEditar.value.indexOf(b.klass)
      : b.value - a.value)
})
const fmt = (n: number) => Number.isInteger(n) ? fmtBRLFull(n) : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/* ——— modal de busca (padrão da casa) ——— */
const open = ref(false)
const cardRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
useModalA11y(cardRef, open)
const janelaVisivel = useJanelaVisivel(open)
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
  const first = filtered.value.find(a => !held.value.has(a.ticker))
  if (!first) return
  toggle(first.ticker)
  search.value = ''
}
</script>

<template>
  <div class="spb">
    <button type="button" class="spb__trigger" @click="open = true; loadUniverse()">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.2-3.2" /></svg>
      <span class="spb__trigger-txt">Buscar ativo…</span>
      <span class="spb__trigger-add" aria-hidden="true">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
      </span>
    </button>

    <!-- a carteira montada -->
    <div v-if="model.length" class="spb__cart" data-clarity-mask="true">
      <div class="spb__cart-head">
        <span class="spb__cart-title">{{ example ? 'Carteira de exemplo' : 'Carteira simulada' }}</span>
        <span class="spb__cart-total">{{ fmt(total) }}</span>
      </div>

      <p v-if="!example" class="spb__ajuste">Cada novo ativo começa com {{ fmt(DEFAULT_VALUE) }}. Selecione o valor para ajustar.</p>
      <div v-if="total > 0" class="spb__alloc" aria-hidden="true">
        <i v-for="a in allocation" :key="a.klass" :style="{ flexGrow: a.pct, background: a.color }" :title="`${a.klass} ${Math.round(a.pct)}%`" />
      </div>

      <!-- containers lado a lado, um por classe, fundo tingido na cor do
           tipo (feedback do dono, 25/08) -->
      <div class="spb__groups">
        <div
          v-for="g in grouped" :key="g.klass" class="spb__group"
        >
          <div class="spb__group-head">
            <span class="spb__group-name"><i class="spb__group-dot" :style="{ background: g.color }" aria-hidden="true" />{{ g.label }}</span>
            <span class="spb__group-pct">{{ total > 0 ? Math.round((g.value / total) * 100) + '%' : '—' }}</span>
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
                class="spb__prow-input" type="text" inputmode="decimal"
                :value="editando === p.ticker ? digitado : p.value.toLocaleString('pt-BR')"
                @focus="editar(p.ticker, $event.target as HTMLInputElement)"
                @blur="editando = ''"
                @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
                :aria-label="`Valor em ${p.ticker}`"
                @input="setValue(p.ticker, ($event.target as HTMLInputElement).value)"
              >
              <svg class="spb__prow-pen" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>
            </label>
            <button type="button" class="spb__prow-del" :aria-label="`Remover ${p.ticker}`" @click="remove(p.ticker)">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="spb__cart-actions">
      <button type="button" class="spb__ghost" @click="loadExample">Carteira de exemplo</button>
    </div>

    <!-- ——— modal de busca ——— -->
    <Teleport to="body">
      <div v-if="open" class="spbm" :style="janelaVisivel" role="presentation" @click.self="open = false">
        <div ref="cardRef" class="spbm__card" role="dialog" aria-modal="true" aria-label="Buscar ativo" tabindex="-1">
          <div class="spbm__search">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.2-3.2" /></svg>
            <input
              ref="searchRef" v-model="search" type="text" class="spbm__search-input"
              aria-label="Buscar por código ou nome" placeholder="Código ou nome…" @keydown.enter.prevent="onSearchEnter"
            >
            <button type="button" class="spbm__close" aria-label="Fechar" @click="open = false">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>

          <div class="spbm__filters">
            <button
              v-for="c in CLASSES" :key="c" type="button"
              class="spbm__filter" :aria-pressed="klass === c" :class="{ 'spbm__filter--on': klass === c }"
              @click="klass = c"
            >{{ c === 'Todos' ? c : PLURAL[c] ?? c }}</button>
          </div>

          <p v-if="loadingAssets" class="spbm__info" role="status">Carregando a lista completa…</p>
          <p v-else-if="!remoteAssets" class="spbm__info" role="status">
            Lista parcial. <button type="button" @click="loadUniverse">Tentar de novo</button>
          </p>
          <div class="spbm__list">
            <button
              v-for="a in filtered" :key="a.ticker" type="button"
              class="spbm__asset" :aria-pressed="held.has(a.ticker)" :class="{ 'spbm__asset--held': held.has(a.ticker) }"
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
            <p v-if="!loadingAssets && !filtered.length" class="spbm__empty" role="status">
              Nenhum ativo encontrado{{ klass !== 'Todos' ? ' nesta categoria' : '' }}.
              <button type="button" @click="search = ''; klass = 'Todos'; searchRef?.focus()">Limpar busca e filtros</button>
            </p>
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
/* 880px = mesma largura do grid de choques (passo 2); o gatilho de busca
   fica mais curto pra não virar um campo comprido demais */
.spb { max-width: 880px; display: flex; flex-direction: column; gap: 14px; }
.spb__trigger { max-width: 640px; }

/* input-gatilho: o campo da marca (58px, borda 1,5px, raio 16), abre o modal */
.spb__trigger {
  display: flex; align-items: center; gap: 12px; width: 100%; min-height: 58px;
  background: var(--nu-white); border: 1.5px solid var(--nu-borda-campo); border-radius: var(--nu-r-input);
  padding: 0 10px 0 18px; cursor: pointer; font-family: inherit;
  color: var(--nu-gray);
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.spb__trigger:hover { border-color: var(--nu-blue); box-shadow: 0 0 0 3px var(--nu-blue-tint); }
.spb__trigger-txt { flex: 1; text-align: left; font-size: 17px; font-weight: var(--nu-w-texto); color: var(--nu-placeholder); }
.spb__trigger-add {
  width: 38px; height: 38px; border-radius: 50%; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--nu-blue); color: var(--nu-white);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida);
}
.spb__trigger:hover .spb__trigger-add { transform: rotate(90deg); }

/* carteira: cartão branco dentro do painel */
.spb__cart { background: var(--nu-white); border-radius: var(--nu-r-panel); padding: clamp(16px, 2.4vw, 24px); box-shadow: var(--nu-shadow-branco); animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) backwards; }
.spb__cart-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.spb__cart-title { color: var(--nu-ink); font-size: 13.5px; font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-caixa); text-transform: uppercase; }
.spb__cart-total { color: var(--nu-ink); font-size: var(--nu-fs-2xl); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); font-variant-numeric: tabular-nums; }
/* a barra empilhada da marca: 26px, vão de 4px, pontas redondas só nos extremos */
.spb__alloc { margin: 14px 0 0; height: 26px; display: flex; gap: 4px; }
.spb__alloc i { display: block; height: 100%; flex-basis: 0; min-width: 6px; border-radius: 5px; }
.spb__alloc i:first-child { border-top-left-radius: 13px; border-bottom-left-radius: 13px; }
.spb__alloc i:last-child { border-top-right-radius: 13px; border-bottom-right-radius: 13px; }
/* containers horizontais por classe, fundo tingido na cor do tipo */
.spb__groups { margin-top: 16px; display: flex; gap: 10px; align-items: flex-start; flex-wrap: wrap; }
.spb__group {
  flex: 1 1 274px; min-width: min(100%, 274px);
  padding: 0;
}
.spb__group-head { display: flex; align-items: center; justify-content: space-between; gap: 7px; padding: 2px 4px 10px; }
.spb__group-name { display: inline-flex; align-items: center; gap: 8px; color: var(--nu-ink); font-size: 13px; font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-caixa); text-transform: uppercase; }
.spb__group-dot { width: 11px; height: 11px; border-radius: 50%; flex-shrink: 0; }
.spb__group-pct { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.spb__prow {
  display: flex; align-items: center; gap: 8px;
  background: var(--nu-white); border-radius: var(--nu-r-chip);
  padding: 7px 2px 7px 8px; margin-top: 6px;
}
.spb__prow:first-of-type { margin-top: 0; }
.spb__prow-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.spb__prow-ticker { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); letter-spacing: 0.02em; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.spb__prow-sub { display: flex; align-items: center; gap: 5px; }
.spb__prow-weight { color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); font-style: normal; font-variant-numeric: tabular-nums; }
/* valor editável SUAVE: sublinhado pontilhado + lápis discreto, acende no hover */
.spb__prow-val {
  display: inline-flex; align-items: baseline; gap: 4px;
  border-bottom: 1.5px dashed var(--nu-borda-campo);
  padding: 0 1px 2px;
  cursor: text; transition: border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.spb__prow-val:hover, .spb__prow-val:focus-within { border-color: var(--nu-blue); }
.spb__prow-val:hover .spb__prow-pen, .spb__prow-val:focus-within .spb__prow-pen { color: var(--nu-blue); }
.spb__prow-rs { color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); }
.spb__prow-input {
  width: 78px; border: none; background: transparent; outline: none; text-align: right;
  color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); font-family: inherit; font-variant-numeric: tabular-nums;
}
.spb__prow-pen { color: var(--nu-borda-campo); flex-shrink: 0; align-self: center; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
/* o X: alvo de 44px num desenho pequeno */
.spb__prow-del {
  width: 44px; height: 44px; margin: -7px 0; flex-shrink: 0; border: none; border-radius: var(--nu-r-chip);
  background: transparent; color: var(--nu-gray); cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
  transition: background var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.spb__prow-del:hover { background: var(--nu-red-bg); color: var(--nu-red-text); }

.spb__cart-actions { display: flex; }
/* chip de sugestão */
.spb__ghost {
  min-height: 44px; border: none; border-radius: var(--nu-r-pill);
  background: var(--nu-cream-2); color: var(--nu-ink);
  padding: 0 18px; font-size: 14.5px; font-weight: var(--nu-w-medio); cursor: pointer; font-family: inherit;
  transition: background var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.spb__ghost:hover { background: var(--nu-line-2); }
.spb__ghost:active { transform: scale(.98); }

/* ——— modal de busca: o fundo surge, a folha sobe ——— */
.spbm {
  position: fixed; inset: 0; z-index: 120;
  display: flex; align-items: flex-start; justify-content: center; padding: clamp(18px, 8vh, 88px) 18px 18px;
  background: var(--nu-day-backdrop);
  backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
  animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor) both;
}
.spbm__card {
  width: min(560px, 100%); max-height: min(660px, calc(100dvh - 36px));
  display: flex; flex-direction: column;
  background: var(--nu-page); border-radius: var(--nu-r-card-lg);
  padding: 18px 18px 16px; box-shadow: var(--nu-shadow-day-modal);
  outline: none; animation: nu-subir var(--nu-dur-lenta) var(--nu-ease-saida) backwards;
}
/* o campo da marca */
.spbm__search {
  display: flex; align-items: center; gap: 10px; min-height: 56px;
  background: var(--nu-white); border: 1.5px solid var(--nu-borda-campo); border-radius: var(--nu-r-input);
  padding: 0 6px 0 16px; color: var(--nu-gray);
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.spbm__search:focus-within { border-color: var(--nu-blue); box-shadow: 0 0 0 1px var(--nu-blue); }
.spbm__search-input {
  flex: 1; min-width: 0; border: none; background: transparent; outline: none;
  color: var(--nu-ink); font-size: 17px; font-weight: var(--nu-w-texto); font-family: inherit;
}
.spbm__search-input::placeholder { color: var(--nu-placeholder); }
.spbm__close {
  width: 44px; height: 44px; flex-shrink: 0; border: none; border-radius: 50%;
  background: transparent; color: var(--nu-ink); cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
  transition: background var(--nu-dur-media) var(--nu-ease-cor);
}
.spbm__close:hover { background: var(--nu-cream-2); }

.spbm__filters { margin-top: 12px; display: flex; gap: 6px; flex-wrap: wrap; }
.spbm__filter {
  min-height: 44px; border: none; border-radius: var(--nu-r-pill); background: var(--nu-cream-2);
  color: var(--nu-ink); padding: 0 15px; font-size: 14px; font-weight: var(--nu-w-medio);
  cursor: pointer; font-family: inherit; transition: background var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.spbm__filter:hover { background: var(--nu-line-2); }
.spbm__filter--on, .spbm__filter--on:hover { background: var(--nu-ink); color: var(--nu-white); }

.spbm__list { margin-top: 12px; flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding-right: 2px; }
.spbm__asset {
  display: flex; align-items: center; gap: 12px; text-align: left; min-height: 56px;
  background: var(--nu-card); border: 1.5px solid transparent; border-radius: var(--nu-r-tile);
  padding: 9px 12px; cursor: pointer; font-family: inherit;
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), background var(--nu-dur-media) var(--nu-ease-cor);
}
.spbm__asset:hover { border-color: var(--nu-borda-campo); background: var(--nu-white); }
.spbm__asset--held, .spbm__asset--held:hover { background: var(--nu-blue-bg); border-color: var(--nu-blue); }
.spbm__asset-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.spbm__asset-row1 { display: flex; align-items: baseline; gap: 8px; }
.spbm__asset-ticker { color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-forte); letter-spacing: 0.02em; }
.spbm__asset-name { color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-texto); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.spbm__asset-act {
  width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--nu-white); color: var(--nu-ink); box-shadow: inset 0 0 0 1px var(--nu-line);
  transition: background var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.spbm__asset-act--held { background: var(--nu-blue); color: var(--nu-white); box-shadow: none; }
.spbm__empty { margin: 14px 4px; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); }

.spbm__foot { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--nu-line); display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.spbm__count { color: var(--nu-gray); font-size: 14.5px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }

@media (max-width: 480px) {
  .spb__group { min-width: 100%; }
}
.spb__cart { box-shadow: none; background: var(--nu-hn-painel); border-radius: 14px; }
.spb__cart-head { flex-wrap: wrap; }
.spb__cart-title, .spb__group-name { font: 500 16px var(--nu-font); text-transform: none; letter-spacing: 0; }
.spb__cart-total { font: 300 36px/1 var(--nu-hn-serifa); }
.spb__prow { background: none; margin: 0; padding-left: 0; gap: 6px; }
.spb__prow-input { font-size: 16px; }
.spb__alloc { height: 16px; mask-image: repeating-linear-gradient(90deg,black 0 5px,transparent 5px 8px); }
.spbm { align-items: center; padding: 12px; }
.spbm__card { max-height: min(660px,100%); border-radius: 18px; }
.spbm__info { font-size: 14px; margin: 10px 0 0; color: var(--nu-hn-cinza); }
.spbm__info button, .spbm__empty button { color: var(--nu-blue-text); background: none; border: none; font: inherit; cursor: pointer; min-height: 40px; }
.spbm__asset { flex-shrink: 0; }
.spbm__list { overscroll-behavior: contain; }
@media(max-width:600px), (max-height:560px) {
  .spbm { padding: 0; align-items: end; }
  .spbm__card { height: min(660px,100%); padding: 12px 14px calc(10px + env(safe-area-inset-bottom)); border-radius: 18px 18px 0 0; }
  .spbm__filters { flex-wrap: nowrap; overflow-x: auto; flex: none; }
  .spbm__filter { white-space: nowrap; min-height: 44px; }
  .spbm__foot { margin-top: 4px; padding-top: 6px; }
  .spbm__info { margin: 0; }
  .spbm__list { margin-top: 4px; }
  .spb__prow-pen { display: none; }
  .spb__prow-val { min-height: 36px; align-items: center; }
  .spb__prow { gap: 4px; }
  .spb__cart { padding: 14px 10px; }
}
@media(max-height:420px) { .spbm__filters { margin-top: 4px; } .spbm__card { overflow: auto; } .spbm__list { min-height: 74px; } }
.spb__ajuste { margin: 6px 0 0; color: var(--nu-hn-cinza); font: 400 14px/1.4 var(--nu-font); }
</style>
