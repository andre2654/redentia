<script setup lang="ts">
// /ranking/[slug] — detalhe dos 22 rankings (PLANO-RANKINGS.md). Slugs
// ANTIGOS preservados verbatim (equity de SEO + conserta os 20 links das
// calculadoras) + tesouro-direto novo.
//
// Desenho novo (R1Rankings e R1Rankings_cel, 07/12/2026): o topo azul com o
// número do 1º e a régua dos papéis (RankAzul), o seletor que navega entre as
// páginas de verdade (RankSeletor), a tabela calma de dez linhas com "Ver os
// 50" (RankCalma, as 50 no HTML do servidor), a caixa de conversa, "Como o
// ranking é calculado" (RankComo), as perguntas e os rankings irmãos.
//
// DECISÃO DO DONO (07/12/2026): o desenho corta o texto, a página não. O
// title, o H1, os JSON-LD e TODO o texto de antes continuam no HTML: o que o
// quadro não mostra mora nas sanfonas fechadas do fim ("Mais sobre este
// ranking": a tabela com todas as colunas, as seções educacionais, a
// metodologia do score e as ferramentas relacionadas).
//
// Copy vazia (stub TODO(port)) → as seções educacionais somem graciosamente;
// a página continua servindo o topo + a tabela (o degrade é parte do contrato).
// ?type= deep-linkável ("já vir buscado"); backend fora → estado honesto.
import type { RankingCopy, RankingParagraph } from '~/types/rankings'
import type { LinhaCalma } from '~/utils/rankingCalmo'
import { RANKINGS } from '~/content/rankings/registry'
import { nomeDaEmpresa } from '~/utils/nomeB3'

definePageMeta({ azul: true, conversaPropria: true })

// type guards da união RankingParagraph (string | h3 | ul | link-prefixado)
const isH3 = (p: RankingParagraph): p is { h3: string } => typeof p === 'object' && 'h3' in p
const isUl = (p: RankingParagraph): p is { ul: string[] } => typeof p === 'object' && 'ul' in p
const isLinked = (p: RankingParagraph): p is { linkText: string; href: string; text: string } =>
  typeof p === 'object' && 'href' in p

const route = useRoute()
const slug = String(route.params.slug ?? '')
const meta = RANKINGS[slug]

// o sujeito das linhas que vão ao chat ("3º PETR4 · Maiores DY")
proverSobreDoContexto(() => meta?.title)
if (!meta) {
  throw createError({ statusCode: 404, statusMessage: 'Ranking não encontrado', fatal: true })
}

// ————— copy (lazy-import por slug: 1 chunk por ranking, SSR-safe) —————
const EMPTY_COPY: RankingCopy = { answerFirst: '', educationalSections: [], crossLinks: [], faqItems: [] }
const copyLoaders = import.meta.glob<{ default: RankingCopy }>('../../content/rankings/copy/*.ts')
const loader = copyLoaders[`../../content/rankings/copy/${slug}.ts`]
const copy: RankingCopy = loader ? (await loader()).default : EMPTY_COPY

// ————— dados (SSR, reativo a ?type=) —————
const {
  rows, tesouroRows, count, pending, unavailable, empty,
  leader, tesouroLeader, activeType, setType, isTesouro, columns,
} = useRanking(meta)

const isScore = slug === 'redentia-score'
// Graham e Bazin: a conta é educacional. Não há componente compartilhado de aviso;
// o parágrafo segue o mesmo papel do aviso da calculadora de preço teto.
const notaDaFormula = slug === 'mais-baratas-graham' || slug === 'mais-baratas-bazin'
  ? 'Estimativa educacional pela fórmula, não é recomendação de investimento.'
  : ''

// ————— SEO —————
// FAQPage JSON-LD é emitido pelo NuFaqAccordion (fonte única — não duplicar).
// ItemList: top 10 → /asset/<t> (só equity; tesouro não tem página de ativo).
// Vive num useHead REATIVO próprio: o usePageSeo serializa structuredData no
// setup, ANTES das rows resolverem — o computed garante o ItemList no SSR.
const rankingOrigin = useSiteOrigin()
const dataDate = computed(() => rankingDataDate(rows.value))
const itemListScript = computed(() => {
  const top = rows.value.slice(0, 10)
  if (!top.length) return []
  return [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${meta.title} - Top 10`,
      // baixas (side=bottom) emitiam Ascending na antiga — paridade JSON-LD.
      itemListOrder: meta.extraParams?.side === 'bottom'
        ? 'https://schema.org/ItemListOrderAscending'
        : 'https://schema.org/ItemListOrderDescending',
      numberOfItems: top.length,
      // Sinal de frescor: o pregão do preço mais recente ENTRE AS LINHAS
      // exibidas (price_date da API). Era `new Date()`, que dizia "hoje" até
      // com o preço parado (congelamento de 28/08 a 17/09/2026). Sem data, a
      // propriedade não sai.
      ...(dataDate.value ? { dateModified: dataDate.value } : {}),
      itemListElement: top.map((row, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: `${rankingTicker(row)}${rankingName(row) ? ` - ${rankingName(row)}` : ''}`,
        // URL ABSOLUTA: era relativa ("/asset/PETR4"). schema.org espera URL
        // resolvível, e o Google não garante resolução de caminho relativo em
        // JSON-LD — na prática os 10 itens de cada um dos 22 rankings viravam
        // referência morta. Maiúscula porque o canônico do ativo é maiúsculo
        // (asset/[ticker].vue:42 faz 301 de caixa).
        url: `${rankingOrigin}/asset/${rankingTicker(row).toUpperCase()}`,
      })),
    }),
  }]
})
useHead({ script: itemListScript })

usePageSeo({
  title: meta.metaTitle,
  description: meta.metaDescription,
  path: `/ranking/${slug}`,
  dateModified: dataDate,
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Rankings', path: '/rankings' },
    { name: meta.title, path: `/ranking/${slug}` },
  ],
  structuredData: [
    {
      '@type': 'WebApplication',
      name: `${meta.title} - ${MARCA.nome}`,
      applicationCategory: 'FinanceApplication',
      applicationSubCategory: 'Ranking de ativos',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      description: meta.metaDescription,
    },
  ],
})

// ————— a tabela calma: as linhas do ranking no desenho novo —————
const principal = RANKING_COLUMNS[meta.primaryMetric]
const metrica = isTesouro ? 'taxa' : meta.primaryMetric
// o nome cru da B3 vem em colunas ('GRENDENE    ON      NM'): nomeDaEmpresa corta nelas
const nomeDe = (bruto: string, ticker: string) => (bruto.trim() ? nomeDaEmpresa(bruto.trim()) : '') || ticker
const nfTaxa = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const nfPreco = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

const linhas = computed<LinhaCalma[]>(() => {
  if (isTesouro) {
    return tesouroRows.value.map((t) => ({
      ticker: t.slug, nome: t.name, href: `/tesouro/${t.slug}`, valor: t.rate, bruto: t.rateNumeric,
      preco: t.priceBuy != null ? nfPreco.format(t.priceBuy) : '—', sub: t.indexer, logo: false,
    }))
  }
  return rows.value.map((row) => {
    const ticker = rankingTicker(row)
    return {
      ticker, nome: nomeDe(String(row.name ?? ''), ticker), href: `/asset/${ticker}`,
      valor: principal.format(row), bruto: principal.raw(row), preco: rankingPrice(row), sub: ticker, logo: true,
    }
  })
})
const primeiro = computed(() => linhas.value[0] ?? null)
const rotuloDoNumero = computed(() => {
  if (isTesouro) return 'Taxa de compra'
  if (meta.primaryMetric === 'change' && meta.changeLabel) return `Variação em ${meta.changeLabel}`
  if (meta.primaryMetric === 'dy') return 'DY em 12 meses'
  return principal.label
})
const periodo = meta.changeLabel === '30d' ? '30 dias' : meta.changeLabel === '12m' ? '12 meses' : meta.changeLabel

/** o número gigante: o do 1º (no Tesouro, a taxa sem o indexador, que vai na frase) */
const numero = computed(() => {
  const p = primeiro.value
  if (!p) return null
  if (isTesouro && tesouroLeader.value) return partesDoNumero(`${nfTaxa.format(tesouroLeader.value.rateNumeric)}%`)
  return p.valor === '—' ? null : partesDoNumero(p.valor)
})
const frase = computed(() => {
  const p = primeiro.value
  if (!p) return null
  if (isTesouro) return `é a taxa de compra do ${p.nome}, a maior entre os títulos de hoje.`
  return fraseDoLider(meta.primaryMetric, p.nome, periodo)
})
const crescente = meta.extraParams?.side === 'bottom' || slug === 'menores-pl'
const regua = computed(() => {
  const valores = linhas.value.map((l) => l.bruto).filter((v): v is number => v != null)
  const p = primeiro.value
  if (valores.length < 2 || !p) return null
  return {
    valores,
    formato: formatoDaRegua(metrica),
    etiqueta: `${p.nome}, 1º · ${p.valor}`,
    etiquetaCurta: `${p.nome} · ${p.valor}`,
    incluir: meta.primaryMetric === 'score' ? [100] : undefined,
    faixa: meta.primaryMetric === 'dy' ? { de: 12, rotulo: 'acima de 12% pede cuidado' } : null,
    rotulo: `Os ${valores.length} ${isTesouro ? 'títulos' : 'papéis'} do ranking numa régua. ${p.nome} lidera com ${p.valor}.${meta.primaryMetric === 'dy' ? ' Acima de 12% o número pede cuidado.' : ''}`,
  }
})

const pregao = computed(() => pregaoPorExtenso(dataDate.value))
const universo = computed(() => (isTesouro
  ? 'Tesouro IPCA+, Prefixado e Selic.'
  : universoEmPalavras(activeType.value === 'todos' ? meta.types : [activeType.value])))
const pe = computed(() => [universo.value, pregao.value ? `Atualizado depois do pregão de ${pregao.value}.` : 'Atualizado depois de cada pregão.'].filter(Boolean).join(' '))

// ————— estados da lista (robustez, 11/11/2026) —————
// o esqueleto só na primeira chegada (navegação no cliente; o servidor manda a
// tabela pronta); numa troca de tipo fica a lista de antes, esmaecida
const chegando = computed(() => pending.value && !count.value)
// as colunas de número do esqueleto: a métrica, a cotação, as demais e o detalhe do score
const colunasDoEsqueleto = computed(() => (isTesouro ? 4 : columns.value.length + 1 + (isScore ? 1 : 0)))
/** erro: pede a lista de novo (o mesmo pedido do useRanking, pela chave dele) */
function tentarDeNovo() { void refreshNuxtData(`ranking-${slug}`) }

// ————— "Como o ranking é calculado" —————
const noun = substantivoDaMetrica(metrica === 'taxa' ? 'change' : meta.primaryMetric, periodo)
const comoIntro = copy.answerFirst || meta.lead
const comoItens = computed(() => {
  const itens: { termo: string; texto: string }[] = []
  itens.push({
    termo: 'A ordem',
    texto: isTesouro
      ? 'Pela taxa de compra do dia, da maior para a menor.'
      : `Pelo número da coluna "${rotuloDoNumero.value}", ${ordemEmPalavras(crescente)}, na ordem que a base devolve.`,
  })
  itens.push({
    termo: 'O que entra',
    texto: isTesouro
      ? 'Os títulos à venda no Tesouro Direto com taxa publicada.'
      : `${universo.value} Entra quem tem cotação e ${meta.primaryMetric === 'change' ? 'variação no período' : noun}.`,
  })
  if (count.value) itens.push({ termo: 'Quantos', texto: `Os ${count.value} primeiros. A tabela mostra 10 e abre os ${count.value} em "Ver os ${count.value}".` })
  if (pregao.value) itens.push({ termo: 'Preço', texto: `O fechamento do pregão de ${pregao.value}.` })
  return itens
})
const comoFecho = meta.primaryMetric === 'dy'
  ? 'O número olha para trás. Ele sobe quando o preço cai, mesmo sem provento novo, e um pagamento fora do comum infla o DY por um ano inteiro. Por isso a faixa acima de 12% aparece marcada no topo.'
  : null
const conta = isTesouro ? null : (CONTA_DA_METRICA[meta.primaryMetric] ?? null)
const formula = slug === 'mais-baratas-graham'
  ? 'Preço justo de Graham = √(22,5 × LPA × VPA).'
  : slug === 'mais-baratas-bazin'
    ? 'Preço justo de Bazin = dividendo médio anual ÷ 6%.'
    : null
const legenda = computed(() => {
  const p = primeiro.value
  if (!p || p.valor === '—') return null
  return {
    logo: p.logo ? p.ticker : null,
    forte: `${p.nome}, ${p.valor}${p.preco !== '—' ? ` a ${p.preco}` : ''}.`,
    texto: pregao.value ? `É o 1º da lista no pregão de ${pregao.value}.` : 'É o 1º da lista de hoje.',
  }
})

// ————— a conversa: o ranking vai junto da pergunta —————
const contextoDaConversa = computed(() => ({
  rotulo: 'Este ranking',
  icone: 'rankings' as const,
  chat: {
    id: `ranking:${slug}`,
    tipo: 'ranking',
    rotulo: rotuloCurto(`Ranking · ${meta.title}`),
    texto: `${meta.title}. ${linhas.value.slice(0, 10).map((l, i) => `${i + 1}º ${l.sub} (${l.nome}) ${l.valor}`).join('; ')}.`,
    rota: `/ranking/${slug}`,
  },
}))
const exemplos = computed(() => [
  'Pergunte sobre este ranking',
  ...(primeiro.value ? [`Por que ${primeiro.value.nome} está em 1º?`] : []),
  ...(copy.faqItems[1] ? [copy.faqItems[1].q] : []),
].slice(0, 3))
const sugestoes = computed(() => {
  const q = copy.faqItems[1]?.q ?? copy.faqItems[0]?.q
  return q ? [{ texto: q }] : false as const
})

// ————— os irmãos —————
const mesmoTema = Object.values(RANKINGS).filter((m) => m.tema === meta.tema).map((m) => m.slug)
const irmaos = irmaosDoRanking(slug, mesmoTema)
const temSobre = !!copy.answerFirst
</script>

<template>
  <div class="rks">
    <RankAzul
      :rotulo="`O primeiro do ranking ${meta.title}`"
      :trilha="[{ rotulo: 'Rankings', to: '/rankings' }, { rotulo: paginaDoRanking(slug)?.rotulo ?? meta.title }]"
      :titulo="meta.h1"
      :numero="numero"
      :rotulo-numero="primeiro ? `${primeiro.valor}, ${primeiro.nome}` : undefined"
      :logo="primeiro?.logo ? primeiro.ticker : null"
      :frase="frase"
      :regua="regua"
      :carregando="chegando"
    />

    <div class="rks__corpo">
      <!-- ============ o seletor (links de verdade) e o filtro de classe ============ -->
      <RankSeletor :atual="slug" class="rks__seletor">
        <template v-if="meta.types.length > 1" #lado>
          <RankTypeTabs
            :types="meta.types" :model-value="activeType" :ocupado="pending"
            @update:model-value="setType"
          />
        </template>
      </RankSeletor>

      <!-- ============ a tabela calma ============ -->
      <div class="rks__lista">
        <Transition name="rks-troca" mode="out-in">
          <!-- loading é sempre esqueleto (contrato da Aportou): a forma da tabela -->
          <MercadoEsqueleto
            v-if="chegando" key="esqueleto"
            :colunas="colunasDoEsqueleto" :logo="!isTesouro" rotulo="Carregando o ranking"
          />
          <!-- backend fora (ou tesouro sem nenhum indexador vivo — o fetch
               parcial engole erro, então vazio ≈ indisponível lá) -->
          <MercadoEstado v-else-if="unavailable || (isTesouro && empty)" key="erro" tipo="erro" titulo="Dados indisponíveis agora.">
            O conteúdo abaixo continua valendo.
            <template #acao><NuLinkSeta @click="tentarDeNovo">Tentar de novo</NuLinkSeta></template>
          </MercadoEstado>
          <!-- vazio legítimo (ex.: filtro ?type= sem dado) — estado que não muda
               sozinho: o próximo passo é a lista completa -->
          <MercadoEstado v-else-if="empty" key="vazio" titulo="Nenhum ativo com dados pra esse filtro no momento.">
            <template #acao><NuLinkSeta @click="setType('todos')">Ver a lista completa</NuLinkSeta></template>
          </MercadoEstado>
          <RankCalma
            v-else key="tabela" :linhas="linhas" :rotulo="rotuloDoNumero" :pe="pe" :ocupada="pending"
            :titulo="`O ranking ${meta.title}`"
          >
            <template v-if="meta.primaryMetric === 'dy'" #topo>
              <span class="rks__pergunta">
                <span aria-hidden="true" class="rks__sino"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3v4M16 3v4M4 10h16" /></svg></span>
                Quer saber quando eles pagam?
              </span>
              <NuxtLink to="/dividendos/agenda" class="rks__agenda">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3v4M16 3v4M4 10h16" /></svg>
                Ver a agenda de dividendos
              </NuxtLink>
            </template>
          </RankCalma>
        </Transition>
        <!-- a ferramenta que continua a lista (só nos rankings que declaram
             linkDaLista; ex.: maiores baixas → calculadora de preço teto) -->
        <p v-if="meta.linkDaLista" class="rks__seguir">
          <NuLinkSeta :to="meta.linkDaLista.to">{{ meta.linkDaLista.texto }}</NuLinkSeta>
        </p>
      </div>

      <!-- ============ a conversa, em uma linha, com uma sugestão ao lado ============ -->
      <NuConversa
        class="rks__conversa" variante="linha" :contexto="contextoDaConversa"
        :exemplos="exemplos" :sugestoes="sugestoes" placeholder="Pergunte sobre este ranking"
      />

      <!-- ============ como a conta é feita ============ -->
      <RankComo
        class="rks__bloco"
        :intro="comoIntro" :itens="comoItens" :fecho="comoFecho" :nota="notaDaFormula || null"
        :conta="conta" :formula="formula" :legenda="legenda"
      />

      <!-- ============ perguntas (o FAQ de sempre, com o FAQPage) ============ -->
      <RankPerguntas v-if="copy.faqItems.length" class="rks__bloco" :titulo="copy.faqTitle || 'Perguntas sobre este ranking'">
        <NuFaqAccordion :items="copy.faqItems" surface="white" />
      </RankPerguntas>

      <!-- ============ rankings irmãos ============ -->
      <RankIrmaos class="rks__bloco" :itens="irmaos" />

      <!-- ============ o texto de sempre, em sanfonas fechadas ============ -->
      <section class="rks__bloco rks__mais" aria-label="Mais sobre este ranking">
        <p class="rks__mais-titulo">Mais sobre este ranking</p>
        <div class="rks__mais-cartao">
          <RankSanfona v-if="temSobre" titulo="Sobre a lista">
            <p>{{ meta.lead }}</p>
            <div v-if="meta.chips.length" class="rks__chips">
              <NuSelo v-for="c in meta.chips" :key="c" tom="contorno" tamanho="p">{{ c }}</NuSelo>
            </div>
          </RankSanfona>

          <RankSanfona v-if="count" :titulo="isTesouro ? 'A tabela com vencimento e preço' : 'A tabela com todas as colunas'">
            <RankTesouroTable v-if="isTesouro" :rows="tesouroRows" />
            <RankTable
              v-else :rows="rows" :columns="columns" :change-label="meta.changeLabel"
              :breakdown="isScore" :primary="meta.primaryMetric" :ocupada="pending"
            />
          </RankSanfona>

          <!-- metodologia (extra do redentia-score) -->
          <RankSanfona v-if="isScore && copy.methodologySteps?.length" titulo="Como o score é calculado">
            <p v-for="(p, i) in copy.methodologyIntro ?? []" :key="i">{{ p }}</p>
            <div class="rks__steps">
              <div v-for="s in copy.methodologySteps" :key="s.title" class="rks__step">
                <h3 class="rks__h3">{{ s.title }}</h3>
                <p>{{ s.body }}</p>
              </div>
            </div>
            <p v-if="copy.methodologyFormula" class="rks__formula"><code>{{ copy.methodologyFormula }}</code></p>
          </RankSanfona>

          <!-- seções educacionais -->
          <RankSanfona v-for="section in copy.educationalSections" :key="section.h2" :titulo="section.h2">
            <div class="rks__prose">
              <template v-for="(para, pIdx) in section.paragraphs" :key="pIdx">
                <h3 v-if="isH3(para)" class="rks__h3">{{ para.h3 }}</h3>
                <ul v-else-if="isUl(para)" class="rks__ul">
                  <li v-for="item in para.ul" :key="item">{{ item }}</li>
                </ul>
                <p v-else-if="isLinked(para)"><NuxtLink :to="para.href" class="rks__prose-link">{{ para.linkText }}</NuxtLink>{{ para.text }}</p>
                <p v-else>{{ para }}</p>
              </template>
            </div>
          </RankSanfona>

          <!-- ferramentas relacionadas -->
          <RankSanfona v-if="copy.crossLinks.length" titulo="Ferramentas relacionadas">
            <ul class="rks__ferramentas">
              <li v-for="link in copy.crossLinks" :key="link.href">
                <NuxtLink :to="link.href" class="rks__prose-link">{{ link.title }}</NuxtLink>
                <span>{{ link.desc }}</span>
              </li>
            </ul>
          </RankSanfona>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* o corpo do quadro: a coluna de 1080, 28px do azul ao seletor, 16 até a
   tabela, 28 até a conversa e 76 entre os blocos */
.rks { background: var(--nu-page); }
.rks__corpo { display: flex; flex-direction: column; padding: 28px var(--nu-coluna) clamp(56px, 6vw, 80px); }
.rks__lista { margin-top: 16px; display: flex; flex-direction: column; gap: 16px; }
.rks__conversa { margin-top: 28px; }
.rks__bloco { margin-top: 76px; }
.rks__seguir { margin: 0; font-size: 16px; }
.rks-troca-enter-active { animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor); }

/* o cabeçalho do cartão do DY: a pergunta e a agenda */
.rks__pergunta { display: flex; align-items: center; gap: 12px; font-size: 16px; font-weight: var(--nu-w-texto); color: var(--nu-ink); }
.rks__sino { flex: none; width: 34px; height: 34px; border-radius: 999px; display: flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--nu-blue) 10%, var(--nu-white)); color: var(--nu-blue); }
.rks__agenda {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 42px; padding: 0 18px 0 14px; border-radius: var(--nu-r-pill);
  background: var(--nu-blue); color: var(--nu-white); font-size: 14.5px; font-weight: var(--nu-w-forte); white-space: nowrap;
  box-shadow: 0 10px 22px -12px rgba(37, 99, 235, .9), inset 0 1px 0 rgba(255, 255, 255, .2);
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.rks__agenda:hover { background: var(--nu-blue-text); }
.rks__agenda:active { transform: scale(.97); }
.rks__agenda:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }

/* "Mais sobre este ranking": as sanfonas num cartão branco */
.rks__mais-titulo { margin: 0 0 18px; font-size: 26px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.rks__mais-cartao { background: var(--nu-white); border-radius: 20px; box-shadow: var(--nu-cartao-sombra); overflow: hidden; }
.rks__mais-cartao > :first-child { border-top: 0; }
.rks__mais-cartao :deep(.rsf__corpo p) { margin: 0 0 14px; }
.rks__mais-cartao :deep(.rsf__corpo p:last-child) { margin-bottom: 0; }
.rks__chips { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 4px; }
.rks__mais-cartao :deep(.rkt), .rks__mais-cartao :deep(.rtt) { max-width: none; }
.rks__h3 { margin: 22px 0 8px; color: var(--nu-ink); font-size: 17px; font-weight: var(--nu-w-forte); letter-spacing: -0.01em; line-height: 1.25; }
.rks__prose .rks__h3:first-child { margin-top: 0; }
.rks__ul { margin: 0 0 14px; padding-left: 22px; }
.rks__ul li { margin: 0 0 6px; }
.rks__ul li::marker { color: var(--nu-blue); }
.rks__prose-link {
  color: var(--nu-blue-text); font-weight: var(--nu-w-medio);
  text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px; text-decoration-color: color-mix(in srgb, currentColor 40%, transparent);
  transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor);
}
.rks__prose-link:hover { text-decoration-color: currentColor; }
.rks__ferramentas { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.rks__ferramentas li { display: flex; flex-direction: column; gap: 2px; }
.rks__ferramentas span { color: var(--nu-gray); font-size: 14.5px; }
.rks__steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 20px 28px; margin-top: 8px; }
.rks__step { padding-top: 14px; border-top: 2px solid var(--nu-ink); }
.rks__step .rks__h3 { margin-top: 0; }
.rks__formula code {
  display: inline-block; background: var(--nu-ink); border-radius: 12px; padding: 12px 18px; color: var(--nu-white);
  font-family: inherit; font-size: 15px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums;
}

@media (max-width: 1023px) {
  .rks__corpo { padding-top: 16px; }
  .rks__bloco { margin-top: 56px; }
  .rks__mais-titulo { font-size: 22px; margin-bottom: 14px; }
}
@media (max-width: 760px) {
  .rks__agenda { height: 48px; font-size: 15.5px; }
  .rks__pergunta { font-size: 16.5px; }
  .rks__sino { display: none; }
}
</style>
