<script setup lang="ts">
// /calculadora/preco-teto/fii — arquivo estático, na frente de [metodo].vue.
// Preço-teto = rendimentos de 12 meses por cota ÷ yield desejado.
// O 6% só preenche o campo como exemplo. Ticker opcional, mesma base de
// /fiis e /dividendos/{T}. Sem a base, a conta segue manual.
import {
  FONTE_B3,
  FONTE_BAZIN,
  PRECO_TETO_FII_ATUALIZADO,
  PRECO_TETO_FII_DESCRIPTION,
  PRECO_TETO_FII_FAQ,
  PRECO_TETO_FII_H1,
  PRECO_TETO_FII_PATH,
  PRECO_TETO_FII_TITLE,
} from '~/content/seo/preco-teto-fii'
import {
  YIELD_EXEMPLO_PERCENTUAL,
  dataCurtaPt,
  lerFiiDaBase,
  precoTetoBazin,
  type LeituraFiiPrecoTeto,
  type MotivoSemLeituraFii,
} from '~/utils/preco-teto-fii'
import { symbolShape } from '~/utils/tickerClass'
import { spISODate } from '~/utils/format'

const trilha = [
  { name: 'Início', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Preço teto', path: '/calculadora/preco-teto' },
  { name: 'FII', path: PRECO_TETO_FII_PATH },
]

const vejaTambem = [
  { href: '/calculadora/preco-teto', label: 'Calculadora de preço teto' },
  { href: '/planilha/preco-teto', label: 'Planilha de preço-teto' },
  { href: '/calculadora/preco-teto/bazin', label: 'Preço teto de Bazin' },
  { href: '/glossario/preco-teto-bazin', label: 'Verbete de Bazin' },
  { href: '/glossario/fii', label: 'Fundo imobiliário' },
  { href: '/fiis', label: 'Fundos imobiliários' },
  { href: '/calculadora/dividend-yield', label: 'Calculadora de dividend yield' },
]

usePageSeo({
  title: PRECO_TETO_FII_TITLE,
  description: PRECO_TETO_FII_DESCRIPTION,
  path: PRECO_TETO_FII_PATH,
  dateModified: PRECO_TETO_FII_ATUALIZADO,
  breadcrumbs: trilha,
})

const ticker = ref('')
const rendimentosTexto = ref('1,20')
const exemplo = ref(true)
const cotacaoTexto = ref('')
const yieldTexto = ref(String(YIELD_EXEMPLO_PERCENTUAL))
const leitura = ref<LeituraFiiPrecoTeto | null>(null)
const aviso = ref('')
const carregando = ref(false)

const dinheiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const numero = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
const percentual = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

function campoNumero(texto: string): number | null {
  const limpo = texto.trim().replace(/\s/g, '').replace(/\.(?=\d{3}(?:\.\d{3})*,)/g, '').replace(',', '.')
  if (!limpo) return null
  const n = Number(limpo)
  return Number.isFinite(n) ? n : null
}

const rendimentos = computed(() => campoNumero(rendimentosTexto.value))
const cotacao = computed(() => campoNumero(cotacaoTexto.value))
const yieldPct = computed(() => campoNumero(yieldTexto.value))
const teto = computed(() => (
  rendimentos.value != null && yieldPct.value != null
    ? precoTetoBazin(rendimentos.value, yieldPct.value)
    : null
))
const yieldDecimal = computed(() => (yieldPct.value != null && yieldPct.value > 0 ? yieldPct.value / 100 : null))

const rendimentoDaBase = computed(() => {
  const l = leitura.value
  const n = rendimentos.value
  return !!l && n != null && Math.abs(n - l.rendimentos12m) < 0.001
})
const cotacaoDaBase = computed(() => {
  const l = leitura.value
  const n = cotacao.value
  return !!l && l.cotacao != null && n != null && Math.abs(n - l.cotacao) < 0.001
})

const distancia = computed(() => {
  const c = cotacao.value
  const t = teto.value
  if (c == null || !(c > 0) || t == null) return null
  return (c - t) / t
})

function textoDistancia(valor: number): string {
  if (Math.abs(valor) < 0.0005) return 'A cotação informada coincide com o preço-teto desta conta.'
  const lado = valor > 0 ? 'acima' : 'abaixo'
  return `A cotação informada está ${percentual.format(Math.abs(valor) * 100)}% ${lado} do preço-teto desta conta.`
}

const AVISO: Record<MotivoSemLeituraFii, string> = {
  formato: 'Confira o código do fundo. Exemplo de formato: ABCD11.',
  'nao-fii': 'Não identificamos esse fundo. Confira o código ou preencha os valores.',
  'sem-historico': 'Não foi possível consultar o fundo. Informe os rendimentos manualmente.',
  'sem-renda': 'A base não registrou rendimento de renda com data com nos últimos 12 meses. Amortização, quando existe, fica de fora da conta.',
}

watch(ticker, () => {
  aviso.value = ''
  if (leitura.value || exemplo.value) {
    leitura.value = null
    rendimentosTexto.value = ''
    cotacaoTexto.value = ''
    exemplo.value = false
  }
}, { flush: 'sync' })

const route = useRoute()
const link = computed(() => linkSimulacao(PRECO_TETO_FII_PATH, {
  ticker: symbolShape(ticker.value.toUpperCase()) === 'b3' ? ticker.value.toUpperCase() : null,
  renda: rendimentos.value, cotacao: cotacao.value, taxa: yieldPct.value, exemplo: exemplo.value ? 1 : 0,
}))
watch(() => route.query, (q) => {
  const renda = numeroSimulacao(q.renda)
  const taxa = numeroSimulacao(q.taxa)
  if (renda == null || !taxa) return
  const cot = numeroSimulacao(q.cotacao)
  if (typeof q.ticker === 'string' && symbolShape(q.ticker) === 'b3') ticker.value = q.ticker
  rendimentosTexto.value = String(renda).replace('.', ',')
  cotacaoTexto.value = cot == null ? '' : String(cot).replace('.', ',')
  yieldTexto.value = String(taxa).replace('.', ',')
  exemplo.value = q.exemplo === '1' && renda === 1.2
}, { immediate: true })

async function preencher() {
  if (carregando.value) return
  aviso.value = ''
  leitura.value = null
  const t = ticker.value.trim().toUpperCase()
  ticker.value = t
  if (symbolShape(t) !== 'b3') {
    aviso.value = AVISO.formato
    return
  }
  carregando.value = true
  try {
    const [quote, dividends] = await Promise.all([
      $fetch<{ data?: Record<string, unknown> }>(`/api/backend/tickers/${t}`).catch(() => null),
      $fetch<{ data?: unknown[] }>(`/api/backend/dividends/${t}`).catch(() => null),
    ])
    if (ticker.value !== t) return
    const hoje = spISODate()
    const lido = lerFiiDaBase({
      ticker: t,
      perfil: quote?.data ?? null,
      proventos: dividends == null ? null : (Array.isArray(dividends.data) ? dividends.data : []),
      hoje,
    })
    if (!lido.ok) {
      aviso.value = AVISO[lido.motivo]
      if (lido.motivo === 'sem-renda' && lido.amortizacao12m > 0) {
        aviso.value += ` Amortização na janela: ${dinheiro.format(lido.amortizacao12m)}. ${lido.fonteRendimentos}`
      }
      return
    }
    leitura.value = lido.leitura
    rendimentosTexto.value = numero.format(lido.leitura.rendimentos12m)
    cotacaoTexto.value = lido.leitura.cotacao != null ? numero.format(lido.leitura.cotacao) : ''
  } finally {
    carregando.value = false
  }
}

const cenarios = computed(() => {
  if (rendimentos.value == null || rendimentos.value <= 0) return []
  const renda = rendimentos.value
  return [4, 6, 8, 10].map(taxa => ({ taxa, valor: precoTetoBazin(renda, taxa) }))
})
const exemploTeto = precoTetoBazin(1.2, YIELD_EXEMPLO_PERCENTUAL)
</script>

<template>
  <div class="ptf">
    <CalcConta class="ptf__sim" conversa="fii" :detalhes="teto != null ? 'Ver cálculo' : undefined" :papeis="leitura?.ticker">
      <template #topo><CalcCompartilhar v-if="teto != null" :link="link" titulo="Preço teto de FII na Aportou" /></template>
      <template #title>{{ PRECO_TETO_FII_H1 }}</template>
      <template #frase>
        <form class="ptf__form" @submit.prevent="preencher">
          <div class="ptf__busca">
            <label class="ptf__campo">
              <span>Código do FII</span>
              <input v-model="ticker" type="text" maxlength="6" autocapitalize="characters" autocomplete="off"
                spellcheck="false" placeholder="Opcional" :readonly="carregando" />
            </label>
            <button class="ptf__botao" type="submit" :disabled="carregando">{{ carregando ? 'Buscando…' : 'Buscar FII' }}</button>
          </div>
          <p v-if="aviso" class="ptf__aviso" role="alert">{{ aviso }}</p>
          <label class="ptf__campo">
            <span>Renda por cota em 12 meses (R$)</span>
            <input v-model="rendimentosTexto" inputmode="decimal" placeholder="Informe a renda" :readonly="carregando" @input="exemplo = false" />
          </label>
          <label class="ptf__campo">
            <span>Yield desejado (%)</span>
            <input v-model="yieldTexto" inputmode="decimal" />
          </label>
          <label class="ptf__campo">
            <span>Cotação (R$)</span>
            <input v-model="cotacaoTexto" inputmode="decimal" placeholder="Opcional" :readonly="carregando" />
          </label>
        </form>
      </template>
      <template #resultado>
        <CalcNumero v-if="teto != null" :valor="dinheiro.format(teto)"
          :legenda="exemplo ? 'Preço teto por cota · Exemplo' : (leitura && rendimentoDaBase ? 'Preço teto por cota · ' + leitura.ticker : 'Preço teto por cota · Simulação')"
          :explica="distancia != null ? textoDistancia(distancia) : undefined" />
        <p v-else role="status">{{ carregando ? 'Consultando rendimentos…' : 'Informe renda e yield maiores que zero.' }}</p>
      </template>
      <template #grafico>
        <div v-if="cenarios.length" class="ptf__cenarios" role="group" aria-label="Simular outro yield">
          <div><span>Yield desejado</span><span>Teto por cota</span></div>
          <button v-for="c in cenarios" :key="c.taxa" type="button"
            :aria-pressed="yieldPct === c.taxa" @click="yieldTexto = String(c.taxa)">
            <span>{{ c.taxa }}%</span>
            <i aria-hidden="true"><i :style="{ width: 400 / c.taxa + '%' }" /></i>
            <span>{{ c.valor != null ? dinheiro.format(c.valor) : '—' }}</span>
          </button>
        </div>
      </template>
      <template #depois>
        <p v-if="teto != null && rendimentos != null && yieldDecimal != null" class="ptf__conta">
          {{ numero.format(rendimentos) }} ÷ {{ decimal.format(yieldDecimal) }} = {{ dinheiro.format(teto) }}
        </p>
        <p class="ptf__miudo">Yield de {{ YIELD_EXEMPLO_PERCENTUAL }}% no exemplo. Parâmetro seu, não é recomendação.</p>
      <div v-if="leitura && rendimentoDaBase" class="ptf__prosa">
        <p>
          {{ leitura.nome ? `${leitura.nome} (${leitura.ticker})` : leitura.ticker }}:
          {{ dinheiro.format(leitura.rendimentos12m) }} por cota em {{ leitura.eventos }} {{ leitura.eventos === 1 ? 'rendimento' : 'rendimentos' }} de renda, janela até {{ dataCurtaPt(leitura.hoje) }}.
          {{ leitura.fonteRendimentos }}
          A mesma soma está em <NuxtLink :to="`/dividendos/${leitura.ticker}`">/dividendos/{{ leitura.ticker }}</NuxtLink>.
        </p>
        <p v-if="leitura.amortizacao12m > 0">
          Amortização na mesma janela: {{ dinheiro.format(leitura.amortizacao12m) }} por cota. Fica fora do preço-teto. {{ leitura.fonteRendimentos }}
        </p>
        <p v-if="cotacaoDaBase && leitura.fonteCotacao">
          Cotação {{ dinheiro.format(leitura.cotacao!) }}, {{ leitura.fonteCotacao }}
          A lista de /fiis usa a mesma base de cotação e de proventos.
        </p>
      </div>
      <div v-else class="ptf__prosa">
        <p>
          Sem ticker, ou depois de editar o campo, a conta usa o número que está escrito. Ela não completa com cotação nem rendimento de nenhum fundo.
          Quando a leitura vem da base, a fonte dos rendimentos é a dos avisos de proventos da
          <a :href="FONTE_B3" target="_blank" rel="noopener noreferrer">B3</a>,
          pela data com, e a cotação cita Brapi (B3) com a data do pregão.
          Texto atualizado em {{ dataCurtaPt(PRECO_TETO_FII_ATUALIZADO) }}. A data de um fundo só aparece depois que a base responde por ele.
        </p>
      </div>

      </template>
    </CalcConta>

    <CalcGuia titulo="Guia de preço teto de FII" :temas="['Fórmula', 'Como calcular', 'Limitações']">
      <template #tema0>
        <CalcBand tone="white" title="A fórmula.">
          <CalcFormulaCard
            :terms="[
              { sym: 'Rendimentos', desc: 'Soma dos rendimentos de renda por cota, com data com nos últimos 12 meses. Amortização fica de fora.' },
              { sym: 'Yield', desc: 'Yield mínimo desejado, em decimal. É parâmetro seu. O 6% (0,06) é um exemplo, não é recomendação.' },
            ]"
          >
            preço-teto = rendimentos de 12 meses ÷ yield desejado
          </CalcFormulaCard>
          <div class="ptf__prosa">
            <p>
              A conta é a de Décio Bazin aplicada ao rendimento da cota: o preço em que esses rendimentos ainda equivalem ao yield que você escreveu.
              {{ FONTE_BAZIN }}. O livro fixou 6% ao ano como piso. Esta página não fixa o percentual. O campo começa em {{ YIELD_EXEMPLO_PERCENTUAL }}% para o exemplo ficar visível, e aceita outro número.
            </p>
            <p>
              O preço-teto é um parâmetro de estudo. Depende dos rendimentos e do yield que ficarem nos campos. Não é recomendação e não é promessa de rendimento.
            </p>
          </div>
          <div class="ptf__atalhos">
            <NuLinkSeta to="/calculadora/preco-teto">Calculadora de preço teto</NuLinkSeta>
            <NuLinkSeta to="/planilha/preco-teto">Planilha de preço-teto</NuLinkSeta>
            <NuLinkSeta to="/glossario/preco-teto-bazin">Verbete de Bazin</NuLinkSeta>
          </div>
        </CalcBand>
      </template>
      <template #tema1>
        <CalcBand tone="white" title="Como calcular preço-teto de um FII.">
          <ol class="ptf__passos">
            <li>Some os rendimentos de renda por cota com data com nos últimos 12 meses. Amortização não entra. É a janela de /dividendos: de hoje menos 365 dias até hoje.</li>
            <li>Escolha o yield mínimo desejado. O campo começa em {{ YIELD_EXEMPLO_PERCENTUAL }}% (0,06) como exemplo do piso de Bazin. O número da conta é o que você mantiver.</li>
            <li>Divida os rendimentos pelo yield em decimal. Preço-teto = rendimentos ÷ yield.</li>
            <li>Leia o resultado como parâmetro de estudo. Ele muda se o rendimento ou o yield mudarem. Não é recomendação.</li>
          </ol>
          <div class="ptf__prosa">
            <p>
              Exemplo hipotético, números redondos, não são de nenhum fundo.
              Rendimentos de 12 meses: R$ 1,20. Yield desejado: {{ YIELD_EXEMPLO_PERCENTUAL }}%, isto é, 0,06.
              Preço-teto = 1,20 ÷ 0,06 = {{ exemploTeto != null ? dinheiro.format(exemploTeto) : '' }}.
              A mesma divisão, com o 6% fixo da régua clássica, está na
              <NuxtLink to="/calculadora/preco-teto/bazin">página do método Bazin</NuxtLink>.
              A <NuxtLink to="/planilha/preco-teto">planilha de preço-teto</NuxtLink> repete a fórmula ao lado de Graham e do método projetivo.
            </p>
          </div>
        </CalcBand>
      </template>
      <template #tema2>
        <CalcBand tone="cream" title="O que a conta não faz.">
          <div class="ptf__prosa">
            <p>
              A conta olha os rendimentos já anunciados na janela. Não descreve o que o fundo vai distribuir depois, nem separa sozinha um rendimento que não se repete.
            </p>
            <p>
              Dois fundos com a mesma soma e o mesmo yield recebem o mesmo preço-teto. Vacância, contrato, taxa e dívida ficam fora da divisão.
            </p>
            <p>
              A fórmula de Graham, raiz de 22,5 × LPA × VPA, não entra aqui. Ela está na
              <NuxtLink to="/calculadora/preco-teto/graham">página de Graham</NuxtLink>
              e no <NuxtLink to="/glossario/graham">verbete de Graham</NuxtLink>.
              O que é um fundo imobiliário está no <NuxtLink to="/glossario/fii">glossário</NuxtLink> e em <NuxtLink to="/fiis">/fiis</NuxtLink>.
            </p>
          </div>
        </CalcBand>
      </template>
    </CalcGuia>

    <CalcDuvidas :total="PRECO_TETO_FII_FAQ.length">
      <NuFaqAccordion :items="PRECO_TETO_FII_FAQ" :default-open="-1" />
    </CalcDuvidas>

    <NuVejaTambem :links="vejaTambem" />
    <AssinaturaCenarios de="teto-fii-cenarios" fecho />
  </div>
</template>

<style scoped>
.ptf { background: var(--nu-page); overflow-wrap: anywhere; overflow-x: clip; max-width: 100%; min-width: 0; }
.ptf :deep(.cfc),
.ptf :deep(.cfc__formula),
.ptf :deep(.cfc__desc) { max-width: 100%; min-width: 0; overflow-wrap: anywhere; }
.ptf :deep(.nph__title),
.ptf :deep(.nph__sub) { overflow-wrap: anywhere; max-width: 100%; }
.ptf__atalhos { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 4px 28px; max-width: 720px; }
.ptf__atalhos :deep(.nls) { margin: 0; max-width: 100%; }
.ptf__prosa {
  max-width: 72ch;
  margin: clamp(24px, 3vw, 32px) auto 0;
  color: var(--nu-gray-3);
  font-size: var(--nu-fs-md);
  font-weight: var(--nu-w-texto);
  line-height: 1.55;
}
.ptf__prosa p { margin: 0 0 16px; }
.ptf__prosa p:last-child { margin-bottom: 0; }
.ptf__prosa a {
  color: var(--nu-blue-text);
  font-weight: var(--nu-w-forte);
  text-decoration: underline;
  text-underline-offset: 0.15em;
  overflow-wrap: anywhere;
}
.ptf :deep(.nph) { padding-block: 14px 0; }
.ptf :deep(.nph__title) { font-size: clamp(30px, 4vw, 54px); margin-top: 6px; }
.ptf__cenarios { font-size: 15px; font-variant-numeric: tabular-nums; }
.ptf__cenarios div { display: flex; justify-content: space-between; margin-bottom: 5px; color: #cad8f6; font-size: 14px; }
.ptf__cenarios button {
  display: grid; grid-template-columns: 42px 1fr minmax(95px,auto); gap: 12px; align-items: center;
  width: calc(100% + 16px); margin-inline: -8px; min-height: 44px; background: transparent; border: 0;
  padding: 0 8px; border-radius: 8px; color: white; font: inherit; cursor: pointer; text-align: left;
}
.ptf__cenarios button:hover, .ptf__cenarios button[aria-pressed=true] { background: #dce7ff17; }
.ptf__cenarios button span:last-child { text-align: right; font-weight: 550; }
.ptf__cenarios i { display: block; background: #e8efff26; height: 3px; border-radius: 4px; }
.ptf__cenarios i i { background: #adbef9; }
.ptf__cenarios [aria-pressed=true] i i { background: #fff; box-shadow: 0 0 8px #a3b9ff; }
.ptf__busca { display: flex; align-items: end; gap: 10px; }
.ptf__busca label { flex: 1; }
.ptf__form .ptf__campo input:focus { outline: 2px solid #adcbff; outline-offset: 2px; }
.ptf__form > .ptf__aviso { grid-column: 1/-1; order: 1; }
.ptf__form {
  display: grid; align-items: end;
  grid-template-columns: minmax(245px,1.35fr) minmax(210px,1fr) repeat(2,minmax(0,.8fr));
  gap: 12px; margin: 0; min-width: 0;
}
@media (max-width: 940px) {
  .ptf__form { grid-template-columns: repeat(2,minmax(0,1fr)); }
}
@media (max-width: 600px) {
  .ptf__busca, .ptf__form > label:first-of-type { grid-column: 1/-1; }
}
.ptf__campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; max-width: 100%; }
.ptf__campo span {
  color: #d2defc;
  font-size: 13px;
  font-weight: var(--nu-w-medio);
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.ptf__campo input {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  border: 1px solid #cbdcff45;
  border-radius: 12px;
  background: #f4faff10;
  color: white;
  font-size: 16px;
  line-height: 1.3;
  padding: 12px 14px;
}
.ptf__acoes { display: flex; flex-wrap: wrap; gap: 12px; min-width: 0; }
.ptf__botao {
  appearance: none;
  border: 0;
  border-radius: 10px;
  background: #ebefff;
  color: #101831;
  font-size: 16px;
  font-weight: var(--nu-w-medio);
  line-height: 1.2;
  min-height: 44px;
  padding: 12px 18px;
  max-width: 100%;
  cursor: pointer;
}
.ptf__botao:disabled { opacity: 0.6; cursor: progress; }
.ptf__botao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.ptf__aviso {
  margin: 0;
  color: #ffe2c6;
  font-size: var(--nu-fs-md);
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.ptf__campo input::placeholder { color: #b9c6e7; }
.ptf__botao:hover { background: white; }
.ptf__conta,
.ptf__miudo {
  margin: 8px 0 0;
  color: var(--nu-gray-2);
  font-size: 13px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.ptf__passos {
  max-width: 72ch;
  margin: clamp(24px, 3vw, 32px) auto 0;
  padding: 0 0 0 1.25rem;
  color: var(--nu-gray-3);
  font-size: var(--nu-fs-md);
  line-height: 1.55;
}
.ptf__passos li { margin: 0 0 8px; }
.ptf__faq { max-width: 760px; margin: clamp(24px, 3vw, 32px) auto 0; min-width: 0; }
</style>
