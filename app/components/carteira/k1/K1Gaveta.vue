<script setup lang="ts">
// A gaveta do ativo (K1Carteira): abre ao lado da tabela no computador e vira
// folha de baixo no celular (K1Carteira_cel). Mostra o que a pessoa tem do
// ativo (o valor e o dia), o preço em 12 meses, o preço médio e o peso, os
// avisos do motor sobre ele (o texto e o limite são os do motor), duas
// perguntas prontas que abrem a conversa com o ativo anexado, e o link para a
// página do ativo.
// O preço de 12 meses é pedido no clique (GET /tickers/{t}/prices?mode=12mo),
// com cache por ticker; sem série (Tesouro, CDB, cripto) o bloco some.
// Sem botão de venda (nota do canvas): nada aqui sugere comprar ou vender.
import type { Aviso } from '~/types/carteiraVisao'
import { acaoFetchPrices } from '~/services/acao'
import { symbolShape } from '~/utils/tickerClass'
import { porcento, reais } from '~/utils/moldura'
import { contextoDoAtivo, pedeAtencao, perguntasDaGaveta, trilhaDaSerie, variacaoDaSerie, type LinhaDaTabela } from '~/utils/carteiraTabela'

const props = defineProps<{ linha: LinhaDaTabela; avisos: Aviso[] }>()
const emit = defineEmits<{ (e: 'fechar'): void; (e: 'aviso', id: string): void }>()

const { visiveis } = useValoresVisiveis()
const painel = useChatPainel()
const brl = (n: number) => (visiveis.value ? reais(n) : 'R$ ••••')
const temPagina = computed(() => symbolShape(props.linha.ticker) === 'b3')

/* ——— o preço em 12 meses ——— */
type Serie = { t: string; v: number }[]
const cache = useState<Record<string, Serie | 'sem'>>('carteira:gaveta-series', () => ({}))
const carregando = ref(false)
const serie = computed<Serie | null>(() => {
  const s = cache.value[props.linha.ticker.toUpperCase()]
  return Array.isArray(s) ? s : null
})
const semSerie = computed(() => !temPagina.value || cache.value[props.linha.ticker.toUpperCase()] === 'sem')
async function buscarSerie(ticker: string) {
  const t = ticker.toUpperCase()
  if (!import.meta.client || cache.value[t] || symbolShape(t) !== 'b3') return
  carregando.value = true
  try {
    const r = await acaoFetchPrices('/api/backend', t, '12mo')
    const pontos = (r.data ?? []).filter((p) => p.market_price != null).map((p) => ({ t: p.price_at, v: p.market_price as number }))
    cache.value = { ...cache.value, [t]: pontos.length >= 2 ? pontos : 'sem' }
  } catch {
    cache.value = { ...cache.value, [t]: 'sem' }
  } finally {
    if (props.linha.ticker.toUpperCase() === t) carregando.value = false
  }
}
onMounted(() => { void buscarSerie(props.linha.ticker) })
watch(() => props.linha.ticker, (t) => { carregando.value = false; void buscarSerie(t) })

const L = 348, A = 78
const trilha = computed(() => (serie.value ? trilhaDaSerie(serie.value, L, A) : null))
const variacao = computed(() => (serie.value ? variacaoDaSerie(serie.value) : null))
const idGradiente = useId()

/* ——— os números ——— */
const dia = computed(() => {
  const l = props.linha
  if (l.diaPct == null) return null
  const pct = porcento(l.diaPct)
  return { texto: l.diaValor != null ? `${pct} hoje (${visiveis.value ? reais(l.diaValor, true) : `${l.diaValor < 0 ? '−' : '+'}R$ ••••`})` : `${pct} hoje`, dir: l.diaPct < 0 ? 'queda' : l.diaPct > 0 ? 'alta' : 'igual' }
})

/* ——— as perguntas prontas ——— */
const perguntas = computed(() => perguntasDaGaveta(props.linha, variacao.value))
function perguntar(texto: string) {
  const l = props.linha
  painel.perguntar(texto, [{ id: `ativo:${l.ticker.toUpperCase()}`, tipo: 'ativo', rotulo: l.ticker.toUpperCase(), texto: contextoDoAtivo(l, reais), rota: '/carteira' }])
}

/* ——— o foco: entra no título ao abrir, Esc fecha ——— */
const caixa = ref<HTMLElement | null>(null)
defineExpose({ focar: () => caixa.value?.focus() })
const tituloId = useId()
</script>

<template>
  <aside id="k1-gaveta" ref="caixa" class="k1g" role="dialog" :aria-labelledby="tituloId" tabindex="-1" data-clarity-mask="true" @keydown.esc.stop="emit('fechar')">
    <span class="k1g__alca" aria-hidden="true" />
    <div class="k1g__cab">
      <NuAssetLogo :ticker="linha.ticker" :letter="linha.ticker.charAt(0)" tile-bg="var(--nu-band)" tile-fg="var(--nu-ink)" :size="44" :radius="12" decorativo class="k1g__logo" />
      <div class="k1g__nomes">
        <h2 :id="tituloId" class="k1g__nome">{{ linha.nome }}</h2>
        <span class="k1g__ticker">{{ linha.ticker }}<template v-if="linha.instituicao"> · {{ linha.instituicao }}</template></span>
      </div>
      <button type="button" class="k1g__fechar" aria-label="Fechar o detalhe do ativo" @click="emit('fechar')">
        <span><MolduraIcone nome="fechar" :tamanho="16" /></span>
      </button>
    </div>

    <div class="k1g__valor-bloco">
      <p class="k1g__valor">{{ brl(linha.valor) }}</p>
      <p v-if="dia" class="k1g__dia" :class="`k1g__dia--${dia.dir}`"><small v-if="dia.dir !== 'igual'" aria-hidden="true">{{ dia.dir === 'queda' ? '▼' : '▲' }}</small>{{ dia.texto }}</p>
    </div>

    <div v-if="!semSerie" class="k1g__grafico">
      <svg v-if="trilha" class="k1g__svg nu-t4-draw" style="animation-delay: .1s; animation-duration: 1.2s" :viewBox="`0 0 ${L} ${A}`" preserveAspectRatio="none" role="img" :aria-label="`Preço de ${linha.ticker} em 12 meses${variacao != null ? `: ${porcento(variacao, 1)}` : ''}`">
        <defs>
          <linearGradient :id="idGradiente" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--nu-blue)" stop-opacity=".16" /><stop offset="1" stop-color="var(--nu-blue)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path :d="trilha.area" :fill="`url(#${idGradiente})`" />
        <path :d="trilha.linha" fill="none" stroke="var(--nu-blue)" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" class="k1g__linha" />
      </svg>
      <NuSkeleton v-else width="100%" :height="`${A}px`" radius="card" />
      <p class="k1g__legenda">Preço em 12 meses<template v-if="variacao != null"> · {{ porcento(variacao, 1) }}</template></p>
    </div>

    <dl class="k1g__numeros">
      <div v-if="linha.precoMedio != null"><dt>Preço médio</dt><dd>{{ brl(linha.precoMedio) }}</dd></div>
      <div><dt>Peso na carteira</dt><dd>{{ porcento(linha.pct, 1, false) }}</dd></div>
    </dl>

    <ul v-if="avisos.length" class="k1g__avisos">
      <li v-for="a in avisos" :key="a.id">
        <button type="button" class="k1g__aviso" :class="{ 'k1g__aviso--calmo': !pedeAtencao(a) }" aria-haspopup="dialog" @click="emit('aviso', a.id)">
          <span class="k1g__aviso-ponto" aria-hidden="true" /><span>{{ a.curto || a.titulo }}</span>
        </button>
      </li>
    </ul>

    <div class="k1g__perguntas">
      <div class="k1g__perguntas-dentro">
        <p class="k1g__perguntas-t">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z" /><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" /></svg>
          Pergunte à Aportou
        </p>
        <button v-for="q in perguntas" :key="q" type="button" class="k1g__pergunta" @click="perguntar(q)">
          {{ q }}<MolduraIcone nome="seta" :tamanho="16" />
        </button>
      </div>
    </div>

    <NuxtLink v-if="temPagina" :to="`/asset/${linha.ticker.toUpperCase()}`" class="k1g__link" data-sem-espiar>
      Abrir a página de {{ linha.ticker.toUpperCase() }}<MolduraIcone nome="seta-fora" :tamanho="14" />
    </NuxtLink>
  </aside>
</template>

<style scoped>
.k1g {
  box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; padding: 20px 22px;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); color: var(--nu-ink); font-variant-numeric: tabular-nums;
  /* a folha do canvas (identidade-nova.md): a sombra longa das folhas e dos balões */
  box-shadow: var(--nu-cartao-sombra-folha);
  animation: k1g-entra .5s cubic-bezier(.2, .8, .2, 1) both;
}
.k1g:focus { outline: none; }
/* o foco chega à caixa por código ao abrir (para o leitor de tela): sem anel no cartão inteiro */
.k1g:focus-visible { outline: none; }
.k1g__alca { display: none; }
.k1g__cab { display: flex; align-items: center; gap: 12px; }
.k1g__logo { flex: none; box-shadow: 0 0 0 1px var(--nu-cartao-fio); }
.k1g__nomes { display: flex; flex-direction: column; flex: 1; min-width: 0; line-height: 1.3; }
.k1g__nome { margin: 0; font-size: 18px; font-weight: var(--nu-w-medio); letter-spacing: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.k1g__ticker { font-size: 13.5px; color: var(--nu-gray); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.k1g__fechar {
  width: 36px; height: 36px; flex: none; display: grid; place-items: center; padding: 0; border-radius: 50%;
  border: 1px solid var(--nu-cartao-fio); background: var(--nu-white); color: var(--nu-gray); cursor: pointer;
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor), color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.k1g__fechar span { display: grid; place-items: center; }
.k1g__fechar:hover { background: var(--nu-painel); color: var(--nu-ink); }
.k1g__fechar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.k1g__valor-bloco p { margin: 0; }
.k1g__valor { font-size: 34px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.05; }
.k1g__dia { margin-top: 6px !important; font-size: 14.5px; font-weight: var(--nu-w-texto); }
.k1g__dia small { font-size: 11px; margin-right: 4px; }
.k1g__dia--alta { color: var(--nu-green-text); }
.k1g__dia--queda { color: var(--nu-red-text); }
.k1g__dia--igual { color: var(--nu-gray); }
.k1g__svg { display: block; width: 100%; height: 78px; overflow: hidden; }
.k1g__legenda { margin: 8px 0 0; font-size: 13px; color: var(--nu-gray); }
.k1g__numeros { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 0; padding: 14px 16px; border-radius: var(--nu-r-cartao-p); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); }
.k1g__numeros div { display: flex; flex-direction: column; gap: 3px; }
.k1g__numeros dt { font-size: 13px; color: var(--nu-gray); white-space: nowrap; }
.k1g__numeros dd { margin: 0; font-size: 16px; font-weight: var(--nu-w-texto); }
.k1g__avisos { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
.k1g__aviso {
  display: flex; gap: 10px; align-items: flex-start; width: 100%; padding: 12px 14px; border: 0; border-radius: var(--nu-r-cartao-p);
  background: var(--nu-amber-bg); color: var(--nu-amber-text); font: inherit; font-size: 14px; line-height: 1.4; font-weight: var(--nu-w-texto); text-align: left; cursor: pointer;
  transition: filter var(--nu-dur-rapida) var(--nu-ease-cor);
}
.k1g__aviso:hover { filter: brightness(.97); }
.k1g__aviso:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.k1g__aviso-ponto { width: 8px; height: 8px; border-radius: 50%; background: var(--nu-amber-fill); flex: none; margin-top: 6px; }
.k1g__aviso--calmo { background: var(--nu-painel); color: var(--nu-ink); }
.k1g__aviso--calmo .k1g__aviso-ponto { background: var(--nu-blue); }
.k1g__perguntas { padding: 1.5px; border-radius: var(--nu-r-cartao-p); background: var(--nu-anel); }
.k1g__perguntas-dentro { display: flex; flex-direction: column; gap: 8px; padding: 14px; border-radius: calc(var(--nu-r-cartao-p) - 1.5px); background: var(--nu-white); }
.k1g__perguntas-t { display: flex; align-items: center; gap: 8px; margin: 0 0 2px; font-size: 15px; font-weight: var(--nu-w-medio); }
.k1g__perguntas-t svg { color: var(--nu-blue); }
.k1g__pergunta {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; padding: 10px 14px;
  border: 0; border-radius: var(--nu-r-tag); background: var(--nu-page); color: var(--nu-ink); font: inherit; font-size: 14.5px; line-height: 1.35; font-weight: var(--nu-w-texto); text-align: left; cursor: pointer;
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.k1g__pergunta :deep(svg) { color: var(--nu-blue); flex: none; }
.k1g__pergunta:hover { background: var(--nu-linha-marcada); }
.k1g__pergunta:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.k1g__link { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-blue-text); border-radius: var(--nu-r-tag); }
.k1g__link:hover { text-decoration: underline; text-underline-offset: 3px; }
.k1g__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
@keyframes k1g-entra { from { opacity: 0; transform: translateX(28px); } to { opacity: 1; transform: none; } }
@keyframes k1g-sobe { from { opacity: 0; transform: translateY(60px); } to { opacity: 1; transform: none; } }

/* no celular a gaveta vira folha de baixo, presa em cima da barra da moldura */
@media (max-width: 1023px) {
  .k1g {
    position: fixed; left: 0; right: 0; bottom: calc(64px + env(safe-area-inset-bottom)); z-index: 60;
    max-height: calc(100dvh - 64px - env(safe-area-inset-bottom) - 72px); overflow-y: auto; overscroll-behavior: contain;
    padding: 8px 20px 18px; border-radius: var(--nu-r-cartao-g) var(--nu-r-cartao-g) 0 0;
    box-shadow: var(--nu-cartao-sombra-folha);
    animation-name: k1g-sobe;
  }
  .k1g__alca { display: block; width: 38px; height: 5px; border-radius: var(--nu-r-pill); background: var(--nu-line); align-self: center; flex: none; }
  .k1g__logo { width: 40px !important; height: 40px !important; }
  .k1g__nome { font-size: 17px; }
  .k1g__ticker { font-size: 13px; }
  .k1g__fechar { width: 44px; height: 44px; margin-right: -6px; border: 0; background: transparent; }
  .k1g__fechar span { width: 32px; height: 32px; border-radius: 50%; background: var(--nu-painel); }
  .k1g__fechar:hover { background: transparent; }
  .k1g__valor { font-size: 30px; }
  .k1g__dia { margin-top: 5px !important; font-size: 14px; }
  .k1g__grafico, .k1g__numeros { display: none; }
  .k1g__perguntas { padding: 0; background: none; }
  .k1g__perguntas-dentro { padding: 0; }
  .k1g__pergunta { min-height: 46px; font-size: 15px; }
}
@media (prefers-reduced-motion: reduce) { .k1g { animation: none; } }
</style>
