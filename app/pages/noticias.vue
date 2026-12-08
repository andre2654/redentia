<script setup lang="ts">
// /noticias — feed editorial com a leitura do Atlas (PR3). Contrato de UX:
// docs/redentia-nu/designs/Redentia Noticias Nu.dc.html. O layout default já
// renderiza NuHeader + NuMarketTicker + NuFooter; aqui vive o miolo:
// hero creme (eyebrow + H1 + o trilho de filtro) → a lista de leitura (a
// primeira notícia em destaque, as demais em linhas) → carregar mais.
//
// SEO: SSR-first (a 1ª leva do feed vem do servidor via useAsyncData — HTML
// indexável com notícia real), canonical /noticias, JSON-LD BreadcrumbList +
// ItemList de NewsArticle. routeRules '/noticias' já cacheia no nuxt.config.
//
// Robustez (11/11/2026): a lista entra com a página (em --nu-dur-entrada
// --nu-ease-saida) e cada notícia que nasce abaixo da dobra entra ao rolar
// (v-revelar: uma por vez, conforme chega); as que o "Carregar mais" traz
// entram do mesmo jeito. O vazio é o cartão creme com a frase e o próximo passo.
import type { NoticiasTab } from '~/types/noticias'

const { items, filtered, tabs, tab, inCarteira, loadMore, loadingMore, exhausted, isAuthenticated } = await useNoticias()

// Empty-state: "Sua carteira" fica vazio na V1 (o cruzamento com posições é o
// PR8) — anônimo ganha CTA de login; logado, CTA de conexão da carteira.
// repasse (07/12/2026): "Sua carteira" acende de verdade para quem assina. Os
// papéis vêm do mesmo pedido da lateral (useCarteiraNoTopo, só no cliente,
// depois de montar); a notícia que cita um deles ganha o selo "Na sua
// carteira" e entra no filtro. Visitante e conta sem assinatura seguem com o
// vazio que diz o próximo passo (a carteira é de quem assina).
const { perfil } = useMoldura()
const { carteira, carregar } = useCarteiraNoTopo()
const montado = ref(false)
onMounted(() => { montado.value = true })
watch(perfil, (p) => { if (p === 'assinante') void carregar() }, { immediate: import.meta.client })
const meus = computed(() => (montado.value && perfil.value === 'assinante' ? new Set(carteira.value?.tickers ?? []) : new Set<string>()))
const naCarteira = (n: (typeof items.value)[number]) => inCarteira(n) || n.tickers.some((t) => meus.value.has(t.ticker))
const lista = computed(() => (tab.value === 'Sua carteira' ? items.value.filter(naCarteira) : filtered.value))

const emptyCarteira = computed(() => tab.value === 'Sua carteira' && lista.value.length === 0)
const emptyCat = computed(() => tab.value !== 'Sua carteira' && lista.value.length === 0)
const showLoadMore = computed(() => !exhausted.value && lista.value.length > 0)
definePageMeta({ azul: true })

function setTab(v: NoticiasTab) {
  tab.value = v
}
const opcoesDoTrilho = tabs.map((t) => ({ valor: t, rotulo: t }))

// JSON-LD ItemList com os itens REAIS da leva SSR (seed não entra — sem URL
// nem data, entrar seria poluir o índice).
const ldItems = items.value.filter((n) => n.url && n.publishedAt).slice(0, 8)
const structuredData: Record<string, unknown>[] = []
if (ldItems.length) {
  structuredData.push({
    '@type': 'ItemList',
    itemListElement: ldItems.map((n, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'NewsArticle',
        headline: n.titulo,
        url: n.url,
        datePublished: n.publishedAt,
        ...(n.image ? { image: n.image } : {}),
        publisher: { '@type': 'Organization', name: n.veiculo },
      },
    })),
  })
}

usePageSeo({
  title: 'Notícias do mercado hoje, lidas pela IA',
  description: 'As notícias que mexem com a B3, cada uma com a leitura da IA da Aportou: o que muda de verdade, para quais ativos e a direção do impacto em cada ticker. Ações, FIIs e macro, atualizado ao longo do pregão.',
  path: '/noticias',
  structuredData,
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Notícias', path: '/noticias' },
  ],
})
</script>

<template>
  <div>
    <!-- o topo azul curto (repasse 07/12): o rótulo de sempre na trilha, o H1 e o dek de antes -->
    <LeituraTopo
      rotulo="Notícias"
      :trilha="[{ rotulo: 'Início', to: '/' }, { rotulo: 'Notícias' }]"
      dek="Toda notícia chega com a leitura da nossa IA: o que muda de verdade, para quais ativos e para a sua carteira."
    >
      <template #titulo>O mercado,<br> lido pela IA.</template>
    </LeituraTopo>

    <section class="nof">
      <div class="nof__filtro">
        <NuTrilho :opcoes="opcoesDoTrilho" :model-value="tab" rotulo="Filtrar notícias" @update:model-value="setTab" />
      </div>
      <!-- a lista de leitura: a primeira em destaque, as demais em linhas com fio -->
      <!-- a chave da aba: trocar de aba refaz a entrada da lista (não pula) -->
      <div v-if="lista.length" :key="tab" class="nof__stack">
        <NoticiasFeedRow
          v-for="(n, i) in lista" :key="n.id" v-revelar
          :item="n" :destaque="i === 0" :na-carteira="naCarteira(n)"
        />
      </div>

      <!-- Estado vazio de "Sua carteira" (V1: cruzamento com posições é o PR8) -->
      <div v-else-if="emptyCarteira" class="nof__empty nu-cartao-b">
        <template v-if="perfil === 'assinante' && montado">
          <div class="nof__empty-title">Nenhuma notícia desta leva fala dos seus ativos.</div>
          <div class="nof__empty-sub">Carregue mais notícias ou volte para "Tudo". Quando sair algo sobre um papel seu, ele aparece aqui com o selo "Na sua carteira".</div>
        </template>
        <template v-else>
          <div class="nof__empty-title">As notícias da sua carteira aparecem aqui.</div>
          <div class="nof__empty-sub">
            {{ isAuthenticated
              ? 'Conecte sua corretora para filtrar o feed pelos seus ativos: só o que afeta o seu dinheiro.'
              : 'Entre na sua conta e conecte a carteira para ver só o que afeta os seus ativos.' }}
          </div>
          <NuBotaoSeta :to="isAuthenticated ? '/carteira' : '/login?redirect=/noticias'" variante="carvao" tamanho="m" class="nof__empty-cta">
            {{ isAuthenticated ? 'Conectar carteira' : 'Entrar na Aportou' }}
          </NuBotaoSeta>
        </template>
      </div>
      <div v-else-if="emptyCat" class="nof__empty nu-cartao-b">
        <div class="nof__empty-title">Nada por aqui agora.</div>
        <div class="nof__empty-sub">Nenhuma notícia nesta categoria na leva atual. Carregue mais ou volte para "Tudo".</div>
      </div>

      <div v-if="showLoadMore" class="nof__more">
        <NuBotaoSeta variante="contorno" tamanho="m" sem-seta :loading="loadingMore" @click="loadMore">Carregar mais notícias</NuBotaoSeta>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Aportou: o feed corre sobre o creme da página (não há faixa branca) */
.nof {
  background: var(--nu-page);
  padding: 24px var(--nu-coluna) var(--nu-respiro-secao);
}
.nof__filtro { margin-bottom: 16px; }
/* a lista entra com a página (e de novo a cada troca de aba) */
.nof__stack { display: flex; flex-direction: column; animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) both; }
.nof__more { text-align: center; margin-top: 0; padding-top: clamp(40px, 4vw, 56px); border-top: 1px solid var(--nu-painel-fio); }

/* estado vazio: o cartão branco do canvas, com o próximo passo; a troca de aba não pula */
.nof__empty {
  text-align: center;
  padding: clamp(40px, 6vw, 72px) clamp(24px, 5vw, 64px);
  animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor) both;
}
.nof__empty-title {
  color: var(--nu-ink); font-size: var(--nu-fs-bloco);
  font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3;
}
.nof__empty-sub {
  color: var(--nu-gray); font-size: 16px; font-weight: var(--nu-w-texto); line-height: 1.55;
  margin: 16px auto 0; max-width: 460px;
}
.nof__empty-cta { margin-top: 24px; }
@media (prefers-reduced-motion: reduce) { .nof__stack, .nof__empty { animation: none; } }
</style>
