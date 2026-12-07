<script setup lang="ts">
// /quanto-rende/tesouro/{slug} — a taxa que /tesouro já mostra, aplicada a um
// valor. Bruto e, quando a conta fecha, líquido de IR pela tabela regressiva
// já descrita no site. Sem inflação futura inventada e sem líquido de cupom.
// Robustez (11/11/2026): os cartões de "Continue a leitura" entram com o
// v-revelar e sobem e afundam nos tokens, com o anel de 3px no foco.

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,80}$/

// Site novo (07/12/2026, ZPrecoTeto/C5Calc): o número principal da conta vai
// grande no topo azul, o campo do valor no cartão encaixado, a conversa logo
// abaixo. A conta é a mesma (contaTesouro).
definePageMeta({
  azul: true,
  conversaPropria: true,
  middleware: [
    (to) => {
      const raw = String(to.params.slug ?? '')
      const lower = raw.toLowerCase()
      if (!SLUG_RE.test(lower)) {
        return abortNavigation(createError({ statusCode: 404, statusMessage: 'Título não encontrado' }))
      }
      if (raw !== lower) {
        return navigateTo(`/quanto-rende/tesouro/${lower}`, { redirectCode: 301, replace: true })
      }
    },
  ],
})

const slug = String(useRoute().params.slug ?? '').toLowerCase()
const { data, error } = await useQuantoRendeTesouro(slug)

if (error.value || !data.value) {
  const status = (error.value as { statusCode?: number } | null)?.statusCode
  throw createError({
    statusCode: status === 404 ? 404 : 503,
    statusMessage: status === 404 ? 'Título não encontrado' : 'Dados temporariamente indisponíveis',
    fatal: true,
  })
}

const titulo = computed(() => data.value!)
const valor = ref(VALOR_PADRAO)
const classe = computed(() => classeDeTesouro({
  slug: titulo.value.slug,
  name: titulo.value.nome,
  indexer: titulo.value.indexer,
}))
const indice = computed(() => indiceDeClasse(titulo.value.indexer))

const conta = computed(() => {
  const c = classe.value
  if (!c) return null
  return contaTesouro({
    classe: c,
    valor: valor.value,
    taxaPct: titulo.value.taxaPct,
    selicPct: titulo.value.selicPct,
    spreadPct: titulo.value.spreadPct,
    hoje: titulo.value.hoje,
    vencimento: titulo.value.vencimento,
    anoConversao: titulo.value.anoConversao,
  })
})

const cards = computed(() => {
  const c = conta.value
  const u = titulo.value
  if (!c) return []
  const taxa: { rotulo: string; valor: string; fonte: string } = {
    rotulo: 'Taxa usada',
    valor: rendimentoFmt(c.taxaPct),
    fonte: c.tipo === 'selic' && u.fonteReferencia ? `${u.fonteTaxa} ${u.fonteReferencia}` : u.fonteTaxa,
  }
  if (c.liquido != null && c.montante != null && c.ganho != null && c.imposto != null && c.aliquota != null) {
    const prazo = c.tipo === 'selic' ? 'em 365 dias, se a taxa ficasse parada' : 'no vencimento'
    return [
      taxa,
      { rotulo: `Bruto ${prazo}`, valor: dinheiroFmt(c.montante), fonte: u.fonteTaxa },
      { rotulo: 'Rendimento bruto', valor: dinheiroFmt(c.ganho), fonte: u.fonteTaxa },
      { rotulo: `IR (${aliquotaFmt(c.aliquota)})`, valor: dinheiroFmt(c.imposto), fonte: 'Lei 11.033/2004, art. 1º, incisos I a IV. Incide sobre o rendimento.' },
      { rotulo: 'Líquido de IR', valor: dinheiroFmt(c.liquido), fonte: u.fonteTaxa },
    ]
  }
  if (c.ganhoReal != null) {
    return [
      taxa,
      {
        rotulo: indice.value ? `Ganho real acima do ${indice.value}` : 'Ganho real',
        valor: dinheiroFmt(c.ganhoReal),
        fonte: `${u.fonteTaxa} Não é um valor nominal em reais: a correção pelo índice do período não está nesta conta.`,
      },
    ]
  }
  return [taxa]
})

const formula = computed(() => {
  const c = conta.value
  if (!c) return ''
  if (c.tipo === 'selic') {
    return `A ilustração usa um ano de 365 dias: montante = valor × (1 + taxa de hoje) ^ (365 ÷ 365). A Selic muda. Este número não é o valor no vencimento${titulo.value.vencimentoFmt ? `, marcado para ${titulo.value.vencimentoFmt}` : ''}.`
  }
  if (c.fase === 'conversao') {
    const n = c.parcelas === 60 ? '60 parcelas, cerca de 5 anos' : '240 parcelas, cerca de 20 anos'
    return `O ano no nome (${c.anoConversao}) é o ano em que os pagamentos começam, não um vencimento com valor único. A fase de conversão paga ${n}. A API não traz o valor da parcela, então a página não projeta um número mensal.`
  }
  if (c.fase === 'acumulacao' && c.dias != null && c.anoConversao != null) {
    return `Até 1º de janeiro de ${c.anoConversao} são ${c.dias} dias corridos. Ganho real = valor × ((1 + taxa) ^ (${c.dias} ÷ 365) − 1), acima do IPCA. Não é o bolo em reais no fim, e não é a soma das parcelas.`
  }
  if (c.dias == null) return ''
  const base = `Até ${titulo.value.vencimentoFmt || 'o vencimento'} são ${c.dias} dias corridos. Montante = valor × (1 + taxa) ^ (${c.dias} ÷ 365).`
  if (c.tipo === 'cupom-prefixado' || c.tipo === 'indice-cupom') {
    return `${base} O título paga juros semestrais. Esse montante só vale se os juros forem reinvestidos à mesma taxa. A agenda de cupons não vem na API, então não há um líquido único: cada pagamento usa a alíquota do prazo desde a compra.`
  }
  if (c.tipo === 'indice') {
    return `${base} A taxa é real, acima do ${indice.value || 'índice'}. O resultado é poder de compra, não reais nominais. O IR incide sobre o rendimento nominal, que inclui a correção pelo índice. Sem o índice do período, o líquido em reais não fecha.`
  }
  if (c.aliquota != null && c.liquido != null) {
    return `${base} IR = rendimento × ${aliquotaFmt(c.aliquota)}. Líquido = montante − IR. O imposto incide sobre o rendimento, não sobre o valor aplicado.`
  }
  return base
})

const trilha = computed(() => [
  { name: 'Início', path: '/' },
  { name: 'Tesouro Direto', path: '/tesouro' },
  { name: titulo.value.nome, path: `/tesouro/${slug}` },
  { name: 'Quanto rende', path: `/quanto-rende/tesouro/${slug}` },
])
const veja = linksVejaTambem({ pagina: 'tesouro' })

// ——— o número do azul e a conversa: o último cartão da conta (o líquido, o ganho real ou a taxa) ———
const numeroDoAzul = computed(() => {
  const principal = cards.value[cards.value.length - 1]
  if (!principal) return null
  return {
    legenda: `${dinheiroFmt(valor.value)} no ${titulo.value.nome}. ${principal.rotulo}:`,
    valor: principal.valor,
    selo: `Taxa de hoje: ${titulo.value.taxaRotulo}`,
    explica: principal.fonte,
  }
})
const perguntaDoAzul = computed(() => `Como funciona a conta do ${titulo.value.nome} com ${dinheiroFmt(valor.value)}?`)
const contextoDoAzul = computed(() => contextoDaConta(
  `quanto-rende-tesouro-${slug}-${valor.value}`,
  `Quanto rende o ${titulo.value.nome}`,
  `/quanto-rende/tesouro/${slug}`,
  [
    `Quanto rende o ${titulo.value.nome} na Aportou: ${dinheiroFmt(valor.value)}, taxa de hoje ${titulo.value.taxaRotulo}.`,
    cards.value.map((c) => `${c.rotulo}: ${c.valor}`).join('; ') + '.',
    formula.value,
  ],
))
const sugestoesDoAzul = [
  { texto: 'Como o IR muda com o prazo?' },
  { texto: 'O que acontece se eu vender antes do vencimento?' },
]

if (data.value) {
  usePageSeo({
    title: titulo.value.seo.title,
    description: titulo.value.seo.description,
    path: `/quanto-rende/tesouro/${slug}`,
    dateModified: titulo.value.dataDate,
    breadcrumbs: trilha,
  })
}
</script>

<template>
  <div v-if="data && conta">
    <!-- ============ O número da conta no azul, o valor no cartão encaixado e a conversa ============ -->
    <CalcPaginaAzul
      section-id="aplique" :trilha="trilha" :numero="numeroDoAzul"
      :pergunta="perguntaDoAzul" :contexto="contextoDoAzul" :sugestoes="sugestoesDoAzul"
      titulo-conversa="Ficou com dúvida sobre o título? Pergunte."
    >
      <template #h1>Quanto rende o {{ titulo.nome }}.</template>
      <template #apoio>Tesouro Direto · {{ `Taxa de hoje: ${titulo.taxaRotulo}. ${titulo.fonteTaxa}` }}</template>
      <template #frase>
        <h2 class="qrt__h2">Aplique um valor.</h2>
        <p class="qrt__dek">O padrão é R$ 1.000. A conta usa a taxa anual do título e o prazo em dias corridos dividido por 365. Não é o preço unitário.</p>
        <QuantoRendePainel v-model="valor" :cards="cards" aviso="A conta descreve a taxa de hoje. Não é recomendação de compra ou venda." class="qrt__painel">
          <p>{{ formula }}</p>
          <p v-if="titulo.precoCompraFmt">
            O preço unitário de compra é {{ titulo.precoCompraFmt }}. Ele não entra nesta conta. {{ titulo.fonteTaxa }}
          </p>
          <p v-if="titulo.referenciaFmt && titulo.referenciaRotulo && conta.tipo !== 'selic'">
            {{ titulo.referenciaRotulo }}: {{ titulo.referenciaFmt }}. A página não projeta esse índice para a frente. {{ titulo.fonteReferencia }}
          </p>
          <p class="qrt__lei">
            O IR incide sobre o rendimento, não sobre o valor aplicado, pelas alíquotas do <a href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033compilado.htm" target="_blank" rel="noopener noreferrer">art. 1º da Lei 11.033/2004</a>: 22,5% até 180 dias, 20% de 181 a 360 dias, 17,5% de 361 a 720 dias e 15% acima de 720 dias.
            O IOF do resgate, da cessão ou da repactuação de renda fixa segue o prazo e fica limitado ao rendimento, pela tabela do anexo do <a href="https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm" target="_blank" rel="noopener noreferrer">art. 32 do Decreto 6.306/2007</a>.
            Esta página não aplica essa tabela do IOF. A custódia da B3 não entra na conta.
          </p>
        </QuantoRendePainel>
      </template>
    </CalcPaginaAzul>

    <div class="cpa-corpo">
      <CalcPerguntas :items="titulo.faq">
        <template #titulo>Perguntas sobre este título.</template>
        <template #dek><p class="qrt__nota">As respostas usam R$ 1.000. O campo acima recalcula os números.</p></template>
      </CalcPerguntas>

      <section class="cpa-secao cpa-fim">
        <h2 class="cpa-h2">Continue a leitura.</h2>
        <div class="cpa-cartoes">
          <NuxtLink :to="`/tesouro/${slug}`" class="cpa-cartao">
            <h3 class="cpa-cartao__titulo">{{ titulo.nome }}</h3>
            <p class="cpa-cartao__sub">Taxa, preço de compra e de venda, e o histórico do título.</p>
            <span class="qrt__link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
          </NuxtLink>
          <NuxtLink to="/tesouro" class="cpa-cartao">
            <h3 class="cpa-cartao__titulo">Tesouro Direto hoje</h3>
            <p class="cpa-cartao__sub">As taxas de todos os títulos, da mesma fonte.</p>
            <span class="qrt__link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
          </NuxtLink>
        </div>
      </section>
      <NuVejaTambem :links="veja" class="cpa-fim" />
    </div>
  </div>
</template>

<style scoped>
.qrt__h2 { margin: 0; color: var(--nu-ink); font-size: 22px; font-weight: var(--nu-w-display); letter-spacing: -0.02em; }
.qrt__dek { margin: 8px 0 0; max-width: 760px; color: var(--nu-gray); font-size: 15px; line-height: 1.55; }
.qrt__painel.qr { max-width: none; margin-top: 20px; }
.qrt__lei {
  margin: 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto);
  line-height: 1.55; max-width: 72ch; overflow-wrap: anywhere;
}
.qrt__lei a {
  color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px;
  text-decoration-color: color-mix(in srgb, currentColor 35%, transparent); transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor);
}
.qrt__lei a:hover { text-decoration-color: currentColor; }
.qrt__nota { margin: 0; color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.qrt__link-ir { display: inline-flex; align-items: center; gap: 6px; margin-top: 8px; color: var(--nu-blue-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.qrt__link-ir svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.cpa-cartao:hover .qrt__link-ir svg { transform: translateX(3px); }
</style>
