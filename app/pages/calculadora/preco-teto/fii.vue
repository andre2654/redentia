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
const rendimentosTexto = ref('')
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
  const limpo = texto.trim().replace(/\s/g, '').replace(',', '.')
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
  formato: 'Informe um código da B3. Sem esse formato, a base não é consultada e os campos seguem manuais.',
  'nao-fii': 'Este código não está como fundo imobiliário na base usada por /fiis e /dividendos. Os campos seguem manuais.',
  'sem-historico': 'A base não respondeu com o cadastro ou com os proventos. Nenhum número foi preenchido. Informe os rendimentos manualmente.',
  'sem-renda': 'A base não registrou rendimento de renda com data com nos últimos 12 meses. Amortização, quando existe, fica de fora da conta.',
}

async function preencher() {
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

const exemploTeto = precoTetoBazin(1.2, YIELD_EXEMPLO_PERCENTUAL)

// ——— site novo (07/12/2026, ZPrecoTeto/C5Calc) ———
// O preço-teto desta conta vai grande no topo azul; o formulário fica no
// cartão encaixado; a conversa logo abaixo. A conta é a mesma (precoTetoBazin).
// Sem rendimentos no campo (o estado do HTML do servidor), o azul mostra o
// pedido de sempre no lugar do número.
definePageMeta({ azul: true, conversaPropria: true })
const numeroDoAzul = computed(() => (teto.value != null
  ? {
      legenda: 'Preço-teto desta conta',
      valor: dinheiro.format(teto.value),
      selo: rendimentos.value != null && yieldDecimal.value != null ? `${numero.format(rendimentos.value)} ÷ ${decimal.format(yieldDecimal.value)} = ${dinheiro.format(teto.value)}` : undefined,
      explica: distancia.value != null ? `${textoDistancia(distancia.value)} A distância descreve a régua com as premissas destes campos. Não é recomendação.` : undefined,
    }
  : null))
const perguntaDoAzul = computed(() => (teto.value != null
  ? `De onde vem o preço-teto de ${dinheiro.format(teto.value)}${ticker.value ? ` de ${ticker.value}` : ''}?`
  : 'Como calcular o preço-teto de um FII?'))
const contextoDoAzul = computed(() => contextoDaConta(
  `preco-teto-fii-${ticker.value}-${rendimentosTexto.value}-${yieldTexto.value}`,
  ticker.value ? `Preço-teto de ${ticker.value}` : 'Preço-teto de FII',
  PRECO_TETO_FII_PATH,
  [
    `Calculadora de preço-teto de FII da Aportou: rendimentos de 12 meses por cota ${rendimentos.value != null ? dinheiro.format(rendimentos.value) : 'não informados'}, yield desejado ${yieldTexto.value}%, cotação ${cotacao.value != null ? dinheiro.format(cotacao.value) : 'não informada'}.`,
    teto.value != null ? `Preço-teto desta conta: ${dinheiro.format(teto.value)}.` : '',
  ],
))
const sugestoesDoAzul = [
  { texto: 'Por que amortização fica fora da conta?' },
  { texto: 'O que muda entre FII de tijolo e de papel?' },
]
</script>

<template>
  <div class="ptf">
    <!-- ============ O preço-teto no azul, o formulário no cartão encaixado e a conversa (CalcPaginaAzul) ============ -->
    <CalcPaginaAzul
      section-id="calcule" :trilha="trilha" :numero="numeroDoAzul"
      :pergunta="perguntaDoAzul" :contexto="contextoDoAzul" :sugestoes="sugestoesDoAzul"
      titulo-conversa="Ficou com dúvida sobre o preço-teto? Pergunte."
    >
      <template #h1>{{ PRECO_TETO_FII_H1 }}</template>
      <template #apoio>Calculadora · Preço-teto de um FII: rendimentos de 12 meses por cota divididos pelo yield que você escolher. O 6% começa no campo como exemplo.</template>
      <template #numero-vazio>
        <p class="ptf__rotulo ptf__rotulo--azul">Preço-teto desta conta</p>
        <p class="ptf__teto ptf__teto--azul">Preencha os rendimentos e o yield.</p>
      </template>
      <template #lado>
        <div class="ptf__atalhos">
          <NuLinkSeta to="/calculadora/preco-teto" tom="claro">Calculadora de preço teto</NuLinkSeta>
          <NuLinkSeta to="/planilha/preco-teto" tom="claro">Planilha de preço-teto</NuLinkSeta>
          <NuLinkSeta to="/glossario/preco-teto-bazin" tom="claro">Verbete de Bazin</NuLinkSeta>
        </div>
      </template>

      <template #frase>
        <!-- a fórmula (o primeiro H2 de sempre), fechada no alto do cartão -->
        <CalcBand sanfona title="A fórmula.">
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
        </CalcBand>

        <h2 class="ptf__h2">Calcule.</h2>
        <p class="ptf__dek">
          O ticker é opcional. Quando a base responde, ela preenche os rendimentos de 12 meses e a cotação, com data e fonte. Os dois campos continuam editáveis.
        </p>

        <form class="ptf__form" @submit.prevent="preencher">
          <label class="ptf__campo">
            <span>Ticker do FII, opcional</span>
            <input
              v-model="ticker"
              type="text"
              maxlength="6"
              autocapitalize="characters"
              autocomplete="off"
              spellcheck="false"
              placeholder="Código da B3"
            />
          </label>
          <div class="ptf__acoes">
            <button class="ptf__botao" type="submit" :disabled="carregando">
              {{ carregando ? 'Consultando a base…' : 'Preencher com a base' }}
            </button>
          </div>
          <p v-if="aviso" class="ptf__aviso">{{ aviso }}</p>

          <label class="ptf__campo">
            <span>Rendimentos dos últimos 12 meses por cota (R$)</span>
            <input v-model="rendimentosTexto" type="text" inputmode="decimal" autocomplete="off" placeholder="Informe o valor" />
          </label>
          <label class="ptf__campo">
            <span>Cotação (R$), opcional, só para comparar</span>
            <input v-model="cotacaoTexto" type="text" inputmode="decimal" autocomplete="off" placeholder="Informe a cotação" />
          </label>
          <label class="ptf__campo">
            <span>Yield mínimo desejado (%). Parâmetro seu, não é recomendação. O {{ YIELD_EXEMPLO_PERCENTUAL }}% é exemplo.</span>
            <input v-model="yieldTexto" type="text" inputmode="decimal" autocomplete="off" />
          </label>
        </form>
      </template>

      <template #depois>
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
            O texto desta página é de {{ dataCurtaPt(PRECO_TETO_FII_ATUALIZADO) }}. A data de um fundo só aparece depois que a base responde por ele.
          </p>
        </div>
      </template>
    </CalcPaginaAzul>

    <div class="cpa-corpo">
      <div class="cpa-sanfonas">
        <CalcBand sanfona title="Como calcular preço-teto de um FII.">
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

        <CalcBand sanfona title="O que a conta não faz.">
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
      </div>

      <CalcPerguntas :items="PRECO_TETO_FII_FAQ">
        <template #titulo>Perguntas frequentes.</template>
      </CalcPerguntas>

      <!-- o convite de conectar a carteira saiu de perto do resultado (n_num_calc, item 2) -->
      <CtaConectarCarteira
        class="cpa-fim ptf__conectar"
        titulo="Compare com o que a sua carteira rendeu"
        corpo="Esta página calcula um preço-teto com as premissas dos campos. Conecte a carteira pelo Open Finance, só leitura, para ver o que os seus investimentos fizeram, com os seus números."
        to="/assinar?quiz=1&de=preco-teto"
      />

      <NuVejaTambem :links="vejaTambem" class="cpa-fim" />
    </div>
  </div>
</template>

<style scoped>
/* ——— site novo (07/12/2026): o cartão encaixado e o azul ——— */
.ptf__h2 { margin: 28px 0 0; color: var(--nu-ink); font-size: 22px; font-weight: var(--nu-w-display); letter-spacing: -0.02em; }
.ptf__dek { margin: 8px 0 18px; max-width: 720px; color: var(--nu-gray); font-size: 15px; line-height: 1.55; }
.ptf__rotulo--azul.ptf__rotulo { color: var(--nu-azul-apoio); font-size: 15px; }
.ptf__teto--azul.ptf__teto { color: var(--nu-white); font-size: clamp(26px, 3vw, 36px); }
/* no cartão, o formulário e o texto ficam na coluna da esquerda (a régua do cartão) */
.ptf__form.ptf__form, .ptf__prosa.ptf__prosa { margin-left: 0; margin-right: 0; }
.ptf__atalhos--azul, .ptf :deep(.ptf__atalhos) { gap: 4px 20px; }
.ptf__conectar { margin-top: 48px; max-width: 760px; }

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
.ptf__form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  max-width: 720px;
  margin: clamp(24px, 3vw, 32px) auto 0;
  min-width: 0;
}
.ptf__campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; max-width: 100%; }
.ptf__campo span {
  color: var(--nu-gray-2);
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
  /* repasse da identidade (07/12/2026): o campo do canvas, pílula de 48 com o fio creme */
  min-height: 48px;
  border: 1px solid var(--nu-botao-contorno);
  border-radius: var(--nu-r-pill);
  background: var(--nu-white);
  color: var(--nu-ink);
  font-size: 16px;
  line-height: 1.3;
  padding: 12px 18px;
}
.ptf__acoes { display: flex; flex-wrap: wrap; gap: 12px; min-width: 0; }
.ptf__botao {
  appearance: none;
  border: 0;
  border-radius: 999px;
  background: var(--nu-ink);
  color: var(--nu-white);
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
  color: var(--nu-gray-3);
  font-size: var(--nu-fs-md);
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.ptf__resultado {
  max-width: 720px;
  margin: clamp(24px, 3vw, 32px) auto 0;
  min-width: 0;
  background: var(--nu-painel);
  border-radius: var(--nu-r-cartao-p);
  padding: 20px 22px;
  box-shadow: inset 0 0 0 1px var(--nu-painel-fio);
}
.ptf__rotulo {
  margin: 0;
  color: var(--nu-gray-2);
  font-size: 13px;
  font-weight: var(--nu-w-medio);
}
.ptf__teto {
  margin: 8px 0 0;
  color: var(--nu-ink);
  font-size: clamp(28px, 4vw, 36px);
  font-weight: var(--nu-w-display);
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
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
