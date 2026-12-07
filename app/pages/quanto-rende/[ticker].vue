<script setup lang="ts">
// /quanto-rende/{TICKER} — proventos dos últimos 12 meses aplicados a um valor.
// Mesmas fontes de /dividendos. Sem renda em 12 meses: 404 (noindex no error.vue).
// O valor padrão é R$ 1.000; o campo recalcula no cliente. Canonical sem query.
// Robustez (11/11/2026): a prosa e os cartões de "Continue a leitura" entram com
// o v-revelar; os cartões sobem e afundam nos tokens, com o anel de 3px no foco.

const TICKER_RE = /^[A-Z][A-Z0-9]{3}\d{1,2}$/

// Site novo (07/12/2026, ZPrecoTeto/C5Calc): o total de proventos vai grande no
// topo azul, o campo do valor no cartão encaixado, a conversa logo abaixo; a
// conta da lei e as perguntas ficam embaixo (a conta em sanfona fechada).
definePageMeta({
  azul: true,
  conversaPropria: true,
  middleware: [
    (to) => {
      // A mesma lista de app/utils/quanto-rende-valor.ts. O middleware extraído
      // não enxerga import da página, então a expressão fica aqui. O teste trava as duas.
      const slugValor = /^(?:1|5|10|20|50|100|200|300|500)-mil$|^1-milhao$|^(?:2|5)-milhoes$/i
      const raw = String(to.params.ticker ?? '')
      const lower = raw.toLowerCase()
      if (slugValor.test(lower)) {
        if (raw !== lower) {
          return navigateTo({ path: `/quanto-rende/${lower}`, query: to.query, hash: to.hash }, { redirectCode: 301, replace: true })
        }
        return
      }
      const upper = raw.toUpperCase()
      if (!TICKER_RE.test(upper)) {
        return abortNavigation(createError({ statusCode: 404, statusMessage: 'Ativo não encontrado' }))
      }
      if (raw !== upper) {
        return navigateTo({ path: `/quanto-rende/${upper}`, query: to.query, hash: to.hash }, { redirectCode: 301, replace: true })
      }
    },
  ],
})

const route = useRoute()
const brutoParam = String(route.params.ticker ?? '')
const entradaValor = valorPorSlug(brutoParam)
const ticker = brutoParam.toUpperCase()
// o sujeito dos cartões que vão ao chat ("P/L PETR4"): useSobreDoContexto
if (!entradaValor) proverSobreDoContexto(ticker)
const pacote = entradaValor ? null : await useQuantoRende(ticker)
const data = pacote?.data ?? ref(null)
const error = pacote?.error ?? ref(null)

if (!entradaValor) {
  const renamedTo = renamedTargetOfError(error.value)
  if (renamedTo) {
    const pagina = renamedRotaOfError(error.value) === 'asset' ? 'asset' : 'quanto-rende'
    await navigateTo(
      { path: `/${pagina}/${renamedTo}`, query: { ...route.query, de: ticker } },
      { redirectCode: 301, replace: true },
    )
  } else if (error.value || !data.value) {
    const err = error.value as { statusCode?: number, statusMessage?: string, data?: unknown } | null
    const status = err?.statusCode
    if (status === 410) {
      throw createError({
        statusCode: 410,
        statusMessage: err?.statusMessage || delistedMessage(ticker, null),
        data: err?.data ?? { ticker, delistedAt: null },
        fatal: true,
      })
    }
    throw createError({
      statusCode: status === 404 ? 404 : 503,
      statusMessage: status === 404
        ? (err?.statusMessage || `Sem proventos em 12 meses para ${ticker}`)
        : 'Dados temporariamente indisponíveis',
      fatal: true,
    })
  }
}

const qr = computed(() => data.value!)
const renamedFrom = data.value ? await useRenamedFrom(ticker) : computed(() => null)
const valor = ref(VALOR_PADRAO)

const conta = computed(() => quantoRendeProventos(valor.value, qr.value.preco, qr.value.proventoPorUnidade))

const cards = computed(() => {
  const c = conta.value
  const u = qr.value
  if (!c) return []
  return [
    {
      rotulo: `Quantidade a ${dinheiroFmt(u.preco)}`,
      valor: `${qtdFmt(c.quantidade)} ${u.unidadePlural}`,
      fonte: u.fontePreco,
    },
    {
      rotulo: 'Proventos em 12 meses',
      valor: dinheiroFmt(c.proventos),
      fonte: u.fonteProventos,
    },
    {
      rotulo: 'Rendimento sobre o valor',
      valor: rendimentoFmt(c.rendimentoPct),
      fonte: `${u.fonteProventos} ${u.fontePreco}`,
    },
  ]
})

const notaInteiras = computed(() => {
  const c = conta.value
  const u = qr.value
  if (!c) return ''
  if (c.inteiras <= 0) {
    return `Este valor não compra uma ${u.unidade} inteira a ${dinheiroFmt(u.preco)}. Os três números são a parte proporcional do valor. Na B3 a negociação é por unidade inteira.`
  }
  if (c.sobra <= 0) {
    return `O valor fecha em ${c.inteiras} ${c.inteiras === 1 ? u.unidade : u.unidadePlural} inteiras. ${u.fontePreco}`
  }
  const palavra = c.inteiras === 1 ? u.unidade : u.unidadePlural
  return `Na B3 a negociação é por unidade inteira. Cabem ${c.inteiras} ${palavra} (${dinheiroFmt(c.inteiras * u.preco)}), e sobram ${dinheiroFmt(c.sobra)}. Essas unidades teriam recebido ${dinheiroFmt(c.proventosInteiras)}. Os três números acima aplicam o valor inteiro, na proporção do preço. ${u.fontePreco}`
})

const notaDy = computed(() => {
  const u = qr.value
  const c = conta.value
  if (!c || u.dyOficial == null) return ''
  if (u.dyMatchesSum) {
    return `Esse percentual fecha com o dividend yield oficial de 12 meses, ${rendimentoFmt(u.dyOficial)}.`
  }
  return `O dividend yield oficial de 12 meses é ${rendimentoFmt(u.dyOficial)}. A soma dos pagamentos, como foram pagos, dá ${rendimentoFmt(c.rendimentoPct)} sobre a cotação. Os números acima usam essa soma. A causa do afastamento varia, e a página não escolhe uma.`
})

const notaCapital = computed(() => {
  const u = qr.value
  if (!(u.cap12 > 0)) return ''
  return `No mesmo período houve ${dinheiroFmt(u.cap12)} por ${u.unidade} em amortização. Amortização devolve capital e fica fora desta conta. ${u.fonteProventos}`
})

const kind = computed(() => (qr.value.isFii ? 'rendimentos' : 'proventos'))

const trilha = [
  { name: 'Início', path: '/' },
  { name: ticker, path: `/asset/${ticker}` },
  { name: 'Quanto rende', path: `/quanto-rende/${ticker}` },
]
const veja = linksVejaTambem({ pagina: 'quanto-rende', ticker })

// ——— o número do azul e a conversa ———
const numeroDoAzul = computed(() => {
  const c = conta.value
  if (!c || !data.value) return null
  return {
    legenda: `${dinheiroFmt(valor.value)} em ${ticker} teriam recebido, em 12 meses,`,
    valor: dinheiroFmt(c.proventos),
    selo: `${rendimentoFmt(c.rendimentoPct)} sobre o valor`,
    explica: `${qtdFmt(c.quantidade)} ${qr.value.unidadePlural} a ${dinheiroFmt(qr.value.preco)}, com ${dinheiroFmt(qr.value.proventoPorUnidade)} por ${qr.value.unidade} em ${kind.value}.`,
  }
})
const perguntaDoAzul = computed(() => {
  const c = conta.value
  return c ? `De onde vêm os ${dinheiroFmt(c.proventos)} de ${kind.value} de ${ticker} em 12 meses?` : `Quanto ${ticker} pagou em 12 meses?`
})
const contextoDoAzul = computed(() => {
  const c = conta.value
  return contextoDaConta(`quanto-rende-${ticker}-${valor.value}`, `Quanto rende ${ticker}`, `/quanto-rende/${ticker}`, [
    `Quanto rende ${ticker} na Aportou: ${dinheiroFmt(valor.value)} aplicados na cotação de ${data.value ? dinheiroFmt(qr.value.preco) : ''}.`,
    c ? `Quantidade ${qtdFmt(c.quantidade)}; ${kind.value} de 12 meses ${dinheiroFmt(c.proventos)}; ${rendimentoFmt(c.rendimentoPct)} sobre o valor.` : '',
    'Rentabilidade passada não garante rentabilidade futura.',
  ])
})
const sugestoesDoAzul = [
  { texto: `Quando ${ticker} paga os próximos proventos?`, ticker },
  { texto: `E se ${ticker} pagar menos no ano que vem?`, ticker },
]

if (data.value) {
  usePageSeo({
    title: qr.value.seo.title,
    description: qr.value.seo.description,
    path: `/quanto-rende/${ticker}`,
    dateModified: qr.value.dataDate,
    breadcrumbs: trilha,
  })
}
</script>

<template>
  <QuantoRendeValor v-if="entradaValor" :entrada="entradaValor" />
  <div v-else-if="data" class="qr-page">
    <!-- ============ O total no azul, o valor no cartão encaixado e a conversa ============ -->
    <CalcPaginaAzul
      section-id="aplique" :trilha="trilha" :numero="numeroDoAzul"
      :pergunta="perguntaDoAzul" :contexto="contextoDoAzul" :sugestoes="sugestoesDoAzul"
      titulo-conversa="Ficou com dúvida sobre os proventos? Pergunte."
    >
      <template #h1>Quanto rende {{ ticker }}.</template>
      <template #apoio>{{ `${qr.nome} · ${ticker}` }}. {{ `Os ${kind} dos últimos 12 meses aplicados a um valor, no preço de hoje.` }}</template>
      <template v-if="renamedFrom" #lado>
        <p class="qr-page__renamed">{{ renamedFrom }} agora negocia como {{ ticker }}.</p>
      </template>
      <template #frase>
        <h2 class="qr-page__h2">Aplique um valor.</h2>
        <p class="qr-page__dek">
          O padrão é R$ 1.000. A quantidade é o valor dividido pela cotação. Os proventos são essa quantidade vezes o que {{ ticker }} pagou por {{ qr.unidade }} nos últimos 12 meses. O percentual é essa soma dividida pelo valor.
        </p>
        <QuantoRendePainel v-model="valor" :cards="cards" aviso="Rentabilidade passada não garante rentabilidade futura." class="qr-page__painel">
          <p>{{ notaInteiras }}</p>
          <p v-if="notaDy">{{ notaDy }}</p>
          <p v-if="notaCapital">{{ notaCapital }}</p>
          <p>Não é recomendação de compra ou venda.</p>
        </QuantoRendePainel>
      </template>
    </CalcPaginaAzul>

    <div class="cpa-corpo">
      <!-- ============ A conta e a lei: fechadas, com o mesmo H2 ============ -->
      <div class="cpa-sanfonas">
        <CalcBand sanfona title="Como a conta é feita.">
          <div class="qr-page__prose">
            <p>
              Entram só proventos de renda com data com entre {{ diaCurto(qr.hoje) }} e um ano antes, as duas pontas inclusas. Foram {{ qr.count12 }} {{ qr.isFii ? (qr.count12 === 1 ? 'rendimento' : 'rendimentos') : qr.count12 === 1 ? 'provento' : 'proventos' }} no período, {{ dinheiroFmt(qr.proventoPorUnidade) }} por {{ qr.unidade }}. {{ qr.fonteProventos }}
            </p>
            <p>
              A cotação é {{ dinheiroFmt(qr.preco) }}. {{ qr.fontePreco }} A fração de {{ qr.unidade }} mostra a parte proporcional do valor. Quem compra na B3 compra unidade inteira, e a nota acima separa o que cabe inteiro do que sobra.
            </p>
            <p v-if="qr.isFii">
              Os valores são brutos, como informados à B3.
              Pelo <a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033compilado.htm" target="_blank" rel="noopener noreferrer">art. 3º, III, da Lei 11.033/2004</a>, o rendimento distribuído por fundo de investimento imobiliário com cotas admitidas à negociação exclusivamente em bolsa ou mercado de balcão organizado é isento de IR na fonte e na declaração da pessoa física.
              O § 1º, I, exige no mínimo 100 cotistas, na redação da <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14754.htm" target="_blank" rel="noopener noreferrer">Lei 14.754/2023</a>, e o § 1º, II, na redação da <a href="https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14130.htm" target="_blank" rel="noopener noreferrer">Lei 14.130/2021</a>, não dá o benefício a quem tem 10% ou mais das cotas ou dos rendimentos do fundo.
              O ganho na alienação ou no resgate da cota paga IR de 20%, pelo <a href="https://www.planalto.gov.br/ccivil_03/leis/l8668.htm" target="_blank" rel="noopener noreferrer">art. 18 da Lei 8.668/1993</a>, com a redação da Lei 9.779/1999.
            </p>
            <p v-else-if="qr.isBdr">
              A conta usa o valor por BDR informado à B3 e não calcula imposto em cima dele.
            </p>
            <p v-else>
              Os valores são brutos, como informados à B3.
              Pelo <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm" target="_blank" rel="noopener noreferrer">art. 10 da Lei 9.249/1995, na redação da Lei 15.270/2025</a>, o lucro ou dividendo pago por pessoa jurídica tributada pelo lucro real, presumido ou arbitrado não fica sujeito a IR na fonte nem entra na base do beneficiário domiciliado no País, ressalvados os arts. 6º-A e 16-A da Lei 9.250/1995.
              O <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm" target="_blank" rel="noopener noreferrer">art. 6º-A da Lei 9.250/1995, incluído pelo art. 2º da Lei 15.270/2025</a>, sujeita à retenção na fonte de 10% sobre o total do valor pago o montante superior a R$ 50.000 que uma mesma pessoa jurídica paga a uma mesma pessoa física residente no Brasil em um mesmo mês. O caput fixa esse marco a partir do mês de janeiro do ano-calendário de 2026. O art. 8º da Lei 15.270/2025 diz que a lei produzirá efeitos a partir de 1º de janeiro de 2026.
              JCP tem IR na fonte de 17,5% na data do pagamento ou do crédito, pelo § 2º do art. 9º da Lei 9.249/1995, com a redação do <a href="https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm" target="_blank" rel="noopener noreferrer">art. 8º da Lei Complementar 224/2025</a>. O art. 14, III, produzirá efeitos a partir de 1º de janeiro de 2026 em relação aos demais dispositivos, e o art. 8º está nesse grupo. O inciso I, alínea b, reserva o primeiro dia do quarto mês subsequente ao de sua publicação aos arts. 7º e 9º.
              A soma desta página não separa um líquido por investidor.
            </p>
          </div>
        </CalcBand>
      </div>

      <CalcPerguntas :items="qr.faq">
        <template #titulo>Perguntas sobre quanto rende {{ ticker }}.</template>
        <template #dek><p class="qr-page__faq-nota">As respostas usam R$ 1.000. O campo acima recalcula os três números.</p></template>
      </CalcPerguntas>

      <section class="cpa-secao cpa-fim">
        <h2 class="cpa-h2">Continue a leitura.</h2>
        <div class="cpa-cartoes">
          <NuxtLink :to="`/dividendos/${ticker}`" class="cpa-cartao">
            <h3 class="cpa-cartao__titulo">Dividendos de {{ ticker }}</h3>
            <p class="cpa-cartao__sub">Histórico, datas e o dividend yield na página de proventos.</p>
            <span class="qr-page__link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
          </NuxtLink>
          <NuxtLink :to="`/asset/${ticker}`" class="cpa-cartao">
            <h3 class="cpa-cartao__titulo">Página de {{ ticker }}</h3>
            <p class="cpa-cartao__sub">Cotação, fundamentos e o histórico de proventos no ativo.</p>
            <span class="qr-page__link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
          </NuxtLink>
        </div>
      </section>
      <NuVejaTambem :links="veja" class="cpa-fim" />
    </div>
  </div>
</template>

<style scoped>
.qr-page__renamed {
  display: flex; width: fit-content; max-width: 100%; margin: 0; padding: 6px 12px;
  border-radius: var(--nu-r-pill); background: var(--nu-azul-botao); box-shadow: inset 0 0 0 1px var(--nu-azul-botao-fio);
  color: var(--nu-white); font-size: 13.5px; font-weight: var(--nu-w-medio);
}
.qr-page__h2 { margin: 0; color: var(--nu-ink); font-size: 22px; font-weight: var(--nu-w-display); letter-spacing: -0.02em; }
.qr-page__dek { margin: 8px 0 0; max-width: 760px; color: var(--nu-gray); font-size: 15px; line-height: 1.55; }
.qr-page__painel.qr { max-width: none; margin-top: 20px; }
.qr-page__prose { max-width: 72ch; }
.qr-page__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.65;
}
.qr-page__prose p:last-child { margin-bottom: 0; }
.qr-page__prose a {
  color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px;
  text-decoration-color: color-mix(in srgb, currentColor 35%, transparent); transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor);
}
.qr-page__prose a:hover { text-decoration-color: currentColor; }
.qr-page__faq-nota { margin: 0; color: var(--nu-gray); font-size: 13.5px; line-height: 1.5; }
.qr-page__link-ir { display: inline-flex; align-items: center; gap: 6px; margin-top: 8px; color: var(--nu-blue-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.qr-page__link-ir svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.cpa-cartao:hover .qr-page__link-ir svg { transform: translateX(3px); }
</style>
