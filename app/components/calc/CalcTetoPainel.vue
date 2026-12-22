<script setup lang="ts">
import type { PrecoTetoInputs } from '~/utils/preco-teto'

const props = defineProps<{
  ticker: string
  dados: PrecoTetoInputs
  nome?: string
  data?: string | null
  origem: 'exemplo' | 'mercado' | 'manual' | 'carregando' | 'indisponivel'
  link: string
  ativo?: boolean
  editando?: boolean
  semCobertura?: boolean
  podeExemplo?: boolean
  estimado?: boolean
}>()
const emit = defineEmits<{
  trocar: [ticker: string]
  ajustar: []
  exemplo: []
  repetir: []
}>()
// O convite logo abaixo do número (de volta em 21/12/2026). Em 17/12 ele saiu da página e o alerta foi
// para trás de um sino sem nome, e ninguém mais entrou por aqui: não tirar um nem outro sem medir.
// Quem já assina não vê. O `de` separa a calculadora geral da página de cada papel.
const { perfil } = useConvites()
const convite = computed(() => '/assinar?quiz=1&de=' + (props.ativo ? 'preco-teto-ativo' : 'preco-teto-resultado'))
const sugestoes = ['ITUB4', 'PETR4', 'VALE3', 'BBAS3', 'BBDC4', 'BBSE3']
interface AssetItem { id: string; label: string; suffix?: string }
const { data: assetsData, status: statusBusca, refresh: recarregar } = useAsyncData(
  'calc-teto-tickers-full',
  () => $fetch<unknown>('/api/backend/tickers-full', { headers: { Accept: 'application/json' } }),
  { server: false, immediate: false },
)

function prepararBusca() {
  if (statusBusca.value === 'idle') void recarregar({ dedupe: 'defer' })
}
// O número já chega no HTML. Se o primeiro toque anteceder a hidratação,
// abrir o seletor assim que o Vue assumir o botão. Nunca reenviar um formulário.
onPrehydrate(() => {
  const botao = document.querySelector('#teto .ctp__ativo .cfa__valor')
  if (botao instanceof HTMLButtonElement) botao.onclick = () => { botao.dataset.abrir = '1' }
})
// Nos links manuais o nome da empresa pode depender do catálogo.
onMounted(() => {
  if (!props.nome) prepararBusca()
  const botao = document.querySelector<HTMLButtonElement>('#teto .ctp__ativo .cfa__valor')
  if (!botao) return
  botao.onclick = null
  if (botao.dataset.abrir) {
    delete botao.dataset.abrir
    prepararBusca()
    if (botao.getAttribute('aria-expanded') !== 'true') botao.click()
  }
})
watch(() => props.nome, nome => { if (!nome && props.origem !== 'carregando') prepararBusca() })

const assetsLoading = computed(() => statusBusca.value === 'idle' || statusBusca.value === 'pending')

function unwrapArray(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload
  const p = payload as { data?: unknown } | null
  if (p && Array.isArray(p.data)) return p.data as Record<string, unknown>[]
  return []
}

const normalizedAssets = computed<AssetItem[]>(() =>
  unwrapArray(assetsData.value)
    .filter((a) => {
      // preço teto usa LPA/VPA/dividendos → ações (STOCK/FUND) e FIIs (REIT, via Bazin)
      const type = String(a.type ?? '').toUpperCase()
      return type === 'STOCK' || type === 'FUND' || type === 'REIT'
    })
    .map((a): AssetItem | null => {
      const ticker = (a.ticker || a.stock) as string | undefined
      return ticker ? { id: ticker, label: ticker, suffix: a.name as string | undefined } : null
    })
    .filter((a): a is AssetItem => Boolean(a))
    .sort((a, b) => a.label.localeCompare(b.label)),
)


const ativosDaBusca = computed(() => normalizedAssets.value.length || assetsLoading.value
  ? normalizedAssets.value : sugestoes.slice(0, 2).map(id => ({ id, label: id })))
const ativoDaFrase = computed<AssetItem[]>({
  get: () => [{ id: props.ticker, label: props.ticker }],
  set: lista => {
    const ativo = lista.at(-1)
    if (ativo) emit('trocar', ativo.id)
  },
})
const nomeAtivo = computed(() => props.nome || normalizedAssets.value.find(a => a.id === props.ticker)?.suffix)
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const valor = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const calculo = computed(() => computeAll(props.dados))
const teto = computed(() => calculo.value?.consensus.averageFairPrice || 0)
const qtd = computed(() => {
  const c = calculo.value
  return c ? [c.graham, c.bazin, c.plSector, c.bookValue].filter(m => m.fairPrice > 0).length : 0
})
const margem = computed(() => {
  const fracao = calculo.value?.consensus.averageMargin ?? 0
  const pct = Math.abs(fracao * 100)
  const base = props.origem === 'mercado' ? ' da cotação' : ' do preço'
  if (pct < .05) return 'Teto próximo' + base
  return 'Teto ' + pct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) +
    (fracao > 0 ? '% acima' : '% abaixo') + base
})
const dataPreco = computed(() => props.data?.slice(0, 10).split('-').reverse().join('/'))
const rotulo = computed(() => dataPreco.value ? 'Fechamento de ' + dataPreco.value : 'Data da cotação indisponível')
</script>
<template>
  <section id="teto" class="ctp" :aria-busy="origem === 'carregando'">
    <div class="ctp__topo" :class="{ 'ctp__topo--busca': !ativo }">
      <div class="ctp__titulo">
        <NuxtLink :to="ativo ? '/calculadora/preco-teto' : '/calculadoras'"
          :aria-label="ativo ? 'Voltar à calculadora de preço teto' : 'Todas as calculadoras'">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m13 4-6 6 6 6" /></svg>
        </NuxtLink>
        <!-- os dois são texto de busca, iguais aos de antes do redesenho de 17/12/2026, que os tinha encurtado: mudar só a pedido do dono -->
        <h1 v-if="ativo" class="ctp__papel">Preço teto {{ ticker }} hoje</h1>
        <h1 v-else>Calculadora de Preço Teto e Preço Justo: <em>Graham, Bazin, P/L e VPA.</em></h1>
      </div>
      <div class="ctp__acoes">
        <CalcCompartilhar v-if="teto" :link="link" :titulo="'Preço teto de ' + ticker" />
      </div>
    </div>

    <div class="ctp__corpo">
      <div class="ctp__resultado">
        <div class="ctp__ativo" @pointerenter="prepararBusca" @pointerdown="prepararBusca" @focusin="prepararBusca" @click="prepararBusca">
          <CalcFraseAtivos v-model="ativoDaFrase" unico rotulo="Escolha o ativo" placeholder="Buscar ação ou FII"
            rotulo-sugeridos="Sugestões" :ativos="ativosDaBusca" :carregando="assetsLoading" :sugeridos="sugestoes" />
          <span v-if="nomeAtivo && nomeAtivo !== ticker" class="ctp__nome" :title="nomeAtivo">{{ nomeAtivo }}</span>
        </div>
        <button v-if="!assetsLoading && !normalizedAssets.length" type="button" class="ctp__repetir" @click="recarregar()">
          Busca limitada · Recarregar lista
        </button>

        <div v-if="teto" class="ctp__leitura" aria-live="polite" aria-atomic="true">
          <div class="ctp__fonte">
            {{ qtd > 1 ? 'Média de ' + qtd + ' métodos' : '1 método disponível' }}
            <span v-if="origem === 'manual' || origem === 'exemplo'">· {{ origem === 'manual' ? 'Simulação' : 'Exemplo ilustrativo' }}</span>
          </div>
          <div class="ctp__preco" :style="{ '--digitos': valor.format(teto).length + 1.8 }">
            <span>R$</span> {{ valor.format(teto) }}
          </div>
          <div class="ctp__cotacao">
            <span>{{ origem === 'mercado' ? 'Cotação' : 'Preço usado' }} <b>{{ brl.format(dados.price) }}</b></span>
            <span>{{ margem }}</span>
          </div>
          <p v-if="origem === 'mercado' || estimado" class="ctp__data">
            {{ rotulo }}<template v-if="estimado"> · Proventos estimados pelo DY</template>
          </p>
        </div>
        <div v-else-if="origem === 'carregando'" class="ctp__espera" role="status">
          <span>Consultando {{ ticker }}…</span><i /><i />
        </div>
        <div v-else role="status" class="ctp__vazio">
          <p v-if="semCobertura">Sem preço teto para {{ ticker }}.</p>
          <p v-else>{{ origem === 'indisponivel' ? 'Não conseguimos consultar ' + ticker + '.' : 'Faltam dados para calcular o teto.' }}</p>
          <span v-if="origem !== 'indisponivel'">{{ !dados.price ? 'Informe um preço maior que zero.' : 'Informe os proventos, o patrimônio ou o lucro e o P/L do setor.' }}</span>
          <span v-if="semCobertura">Confira o código ou escolha outro ativo.</span>
          <button v-if="!semCobertura && origem !== 'manual'" type="button" @click="emit('repetir')">Tentar novamente</button>
          <button v-if="podeExemplo" type="button" @click="emit('exemplo')">Usar exemplo ilustrativo</button>
        </div>

        <div v-if="perfil !== 'assinante' && (teto || origem === 'carregando')" class="ctp__convite">
          <NuBotaoSeta :to="convite" variante="creme" tamanho="m">Testar a minha carteira</NuBotaoSeta>
        </div>

        <div class="ctp__links">
          <button type="button" :aria-expanded="ativo ? undefined : editando" @click="emit('ajustar')">
            <svg v-if="editando" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14M3 10l6-6M3 10l6 6"/></svg>
            <svg v-else viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h3m4 0h7M3 14h7m4 0h3"/><circle cx="8" cy="6" r="2"/><circle cx="12" cy="14" r="2"/></svg>
            {{ editando ? (teto ? 'Ver métodos' : 'Fechar ajustes') : teto ? 'Ajustar valores' : 'Simular com meus dados' }}
          </button>
          <NuxtLink v-if="!semCobertura" :to="'/asset/' + ticker" :aria-label="'Análise de ' + ticker">
            Análise<span> de {{ ticker }}</span>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6" /></svg>
          </NuxtLink>
        </div>
      </div>

      <slot v-if="editando" name="editor" />
      <CalcTetoComparacao v-else-if="teto" :simulado="origem !== 'mercado'" :ticker="ticker" :dados="dados" />
      <div v-else-if="origem === 'carregando'" aria-hidden="true" class="ctp__linhas"><i v-for="i in 4" :key="i" /></div>
      <p v-else class="ctp__ajuda">Escolha outro ativo ou ajuste os valores para simular com os seus dados.</p>
    </div>
    <!-- na página do papel, o mesmo alerta já está aberto logo abaixo do cartão -->
    <CalcCapturaTeto v-if="!ativo" :ticker="ticker" :alvo="teto || null" />
    <p class="ctp__aviso">Estimativa educacional. Não prevê retornos nem recomenda compra ou venda.</p>
  </section>
</template>

<style scoped>
.ctp {
  --lateral: max(16px, calc(var(--nu-coluna) - 8px));
  margin: 8px; border-radius: 16px; color: #fafaff; scroll-margin-top: 80px;
  background: radial-gradient(ellipse 74% 110% at 94% -12%, #365aca 0%, #1c327c 35%, transparent 82%),
              radial-gradient(ellipse 72% 110% at 55% 0%, #192658, transparent 94%), #080c1b;
  padding: 22px var(--lateral) 25px;
}
.ctp__topo, .ctp__titulo, .ctp__acoes, .ctp__ativo, .ctp__links, .ctp__cotacao { display: flex; align-items: center; }
.ctp__topo { justify-content: space-between; gap: 10px; }
.ctp__titulo { gap: 4px; }
.ctp h1 {
  font: 300 clamp(30px, 3.25vw, 48px)/1.04 var(--nu-hn-serifa); margin: 5px 0 0; letter-spacing: -.035em;
}
/* o título inteiro cabe em dois tons: a frase na serifa e os métodos na linha de baixo, para a conta seguir na primeira tela */
.ctp__topo--busca, .ctp__topo--busca .ctp__titulo { align-items: flex-start; }
.ctp__topo--busca .ctp__titulo a { flex: none; }
.ctp__topo--busca h1 { margin-top: calc((44px - 1.08em) / 2); font-size: clamp(22px, 13px + 1.75vw, 40px); line-height: 1.08; text-wrap: balance; }
.ctp__topo--busca em { display: block; margin-top: 7px; color: #c6d7ff; font: 500 clamp(13px, 1.15vw, 16px)/1.4 var(--nu-font); letter-spacing: 0; }
.ctp__titulo a { margin-left: -14px; width: 42px; height: 44px; display: grid; place-items: center; color: #c9d4ee; }
.ctp__titulo svg, .ctp__links svg { width: 18px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.ctp__acoes { gap: 8px; }
.ctp__acoes :deep(.ccp), .ctp__ativo :deep(.cfa__valor) {
  color: #fff; border: 1px solid #f2f6ff24; background: #e2eaff17;
}
.ctp__acoes :deep(.ccp--feito), .ctp__acoes :deep(button:hover), .ctp__ativo :deep(.cfa__valor:hover),
.ctp__ativo :deep(.cfa__valor--on), .ctp__links button:hover { background: #deebff30; }
.ctp__corpo {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.17fr); gap: clamp(28px, 6vw, 96px);
  align-items: start; margin-block: clamp(22px, 2.3vw, 40px) 20px;
}
.ctp__resultado { container-type: inline-size; min-width: 0; }
.ctp__ativo { gap: 14px; }
.ctp__ativo :deep(.cfa__valor) { font: 550 19px var(--nu-font); border-radius: 30px; padding: 0 13px 0 8px; gap: 8px; }
.ctp__nome { font-size: 16px; color: #d5def4; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
.ctp__leitura, .ctp__vazio, .ctp__espera { margin-top: 26px; }
.ctp__fonte { font-size: clamp(15px, 1.25vw, 18px); color: #e6ecff; }
.ctp__fonte span { color: #becfff; }
.ctp__preco {
  display: flex; gap: .14em; align-items: flex-start; white-space: nowrap; margin: 10px 0 2px;
  font: 300 min(21cqi, 98px, calc(151cqi / var(--digitos)))/1.04 var(--nu-hn-serifa);
  font-variant-numeric: lining-nums tabular-nums; letter-spacing: -.045em;
}
.ctp__preco span { font-size: .45em; line-height: 1.4; color: #d5dff7; letter-spacing: -.03em; }
.ctp__cotacao { flex-wrap: wrap; gap: 5px 14px; font-size: clamp(15px,1.24vw,18px); font-variant-numeric: tabular-nums; }
.ctp__cotacao span + span { color: #c6d7ff; border-left: 1px solid #c6d7ff50; padding-left: 14px; }
.ctp__cotacao b { font-weight: 600; white-space: nowrap; }
.ctp__data, .ctp__aviso { color: #b6c0d7; margin: 7px 0 0; font-size: 13px; line-height: 1.45; }
.ctp__convite { display: flex; margin-top: 20px; }
.ctp__convite :deep(.nbs) { border-radius: 9px; }
.ctp__links { gap: 4px 22px; margin-top: 14px; flex-wrap: wrap; }
.ctp__links a, .ctp__links button, .ctp__vazio button, .ctp__repetir {
  display: inline-flex; align-items: center; min-height: 44px; color: white; cursor: pointer; background: none;
  font: 550 15px/1.25 var(--nu-font); padding: 0; text-decoration: none; border: none; gap: 7px;
}
.ctp__links button { background: #f1f5ff18; border-radius: 9px; padding: 0 15px; }
.ctp__links a { display: inline; line-height: 44px; }
.ctp__links a svg { vertical-align: middle; margin-left: 5px; }
.ctp__links a:hover, .ctp__titulo a:hover { color: #bbcdff; }
.ctp :is(a,button):focus-visible, .ctp :deep(.cfa__valor:focus-visible), .ctp__acoes :deep(button:focus-visible) { outline: 2px solid white; outline-offset: 3px; }
.ctp__vazio > span { display: block; }
.ctp__vazio p { margin: 0 0 6px; font: 300 30px/1.1 var(--nu-hn-serifa); }
.ctp__vazio button, .ctp__repetir { margin-right: 12px; text-decoration: underline; text-underline-offset: 4px; }
.ctp__ajuda { max-width: 36ch; color: #cbd7f8; font-size: 18px; line-height: 1.5; align-self: center; }
.ctp__espera i, .ctp__linhas i { display: block; background: #eef2ff20; border-radius: 8px; margin-top: 16px; height: 26px; }
.ctp__espera i:first-of-type { width: 72%; height: 80px; }
.ctp__linhas i { margin-block: 34px; height: 16px; }
@media (prefers-reduced-motion:no-preference) {
  .ctp__espera i, .ctp__linhas i { animation: espera 1s ease-in-out infinite alternate; }
  @keyframes espera { to { opacity: .42; } }
  .ctp__links button, .ctp__links a { transition: color .2s, background .2s; }
}
@container (max-width: 370px) {
  .ctp__links { gap: 4px 14px; }
  .ctp__links a, .ctp__links button { font-size: 14px; }
  .ctp__links button { padding: 0 10px; }
  .ctp__cotacao { gap: 4px 10px; font-size: 14px; }
}
@container (max-width: 320px) { .ctp__links a span { display: none; } }
@media (max-width: 840px) {
  .ctp { --lateral: clamp(16px, 5vw, 46px); padding-block: 14px 18px; }
  .ctp__corpo { grid-template-columns: minmax(0,1fr); gap: 19px; margin-block: 15px; }
  .ctp__leitura, .ctp__vazio, .ctp__espera { margin-top: 18px; }
  .ctp__preco { font-size: min(21cqi, 80px, calc(151cqi / var(--digitos))); }
  .ctp__links { margin-top: 14px; }
  .ctp__nome { font-size: 15px; }
  .ctp__ativo :deep(.cfa__valor) { font-size: 17px; }
  .ctp__aviso { font-size: 12px; }
  .ctp__titulo { gap: 0; }
  .ctp__ajuda { display: none; }
  .ctp__linhas { min-height: 213px; }
}
@media (max-width: 480px) {
  .ctp { margin: 5px; --lateral: 16px; border-radius: 14px; }
  /* o título do papel ("Preço teto BPAC11 hoje") numa linha só */
  .ctp h1.ctp__papel { font-size: clamp(22px, 6.5vw, 30px); }
  .ctp__acoes { gap: 6px; }
  .ctp__cotacao { font-size: 14px; }
}
@container (max-width: 420px) {
  .ctp__cotacao span + span { padding: 0; border: 0; }
}
@media (max-width: 540px) and (max-height: 760px) {
  .ctp { padding-block: 9px 12px; }
  .ctp__corpo { margin-block: 9px; gap: 10px; }
  .ctp__leitura, .ctp__links { margin-top: 10px; }
  .ctp__preco { margin-top: 6px; font-size: min(18cqi, calc(150cqi / var(--digitos))); }
  .ctp__data { margin-top: 3px; }
}
</style>
