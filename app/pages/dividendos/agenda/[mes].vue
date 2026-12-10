<script setup lang="ts">
// /dividendos/agenda/{mês-ano} — pagamentos daquele mês, agrupados pela data
// de pagamento. Slug inválido é 404 antes do fetch. Mês sem lista publicável
// também é 404. Feed fora ou cortado é 503, para não indexar uma lista pela metade.
//
// D1Dividendos (07/12/2026): o topo azul com os pagamentos da semana e as
// barras por dia, a caixa de conversa encaixada, o mês inteiro numa tabela
// (todas as linhas no HTML do servidor, as fechadas escondidas por classe),
// as três datas com um provento de verdade, "Quando paga, papel por papel",
// as perguntas, "Veja também" e os outros meses. O que a página tinha e o
// quadro não mostra (a abertura, a nota e a fonte longa) fica no fim, em
// "Sobre esta agenda", fechado num <details>.
import { h1DoMes, parseMesAgenda, pathDoMes, type PaginaMes } from '~/utils/agendaDividendos'
import { topoDaAgenda } from '~/utils/agendaVisual'

definePageMeta({ azul: true })

const route = useRoute()
const raw = String(route.params.mes ?? '')
const alvo = parseMesAgenda(raw)
if (!alvo) {
  throw createError({ statusCode: 404, statusMessage: 'Mês não encontrado', fatal: true })
}
if (raw !== alvo.slug) {
  await navigateTo(
    { path: pathDoMes(alvo.slug), query: route.query, hash: route.hash },
    { redirectCode: 301, replace: true },
  )
}

const { data, error } = await useAsyncData(
  `agenda-dividendos:${alvo.slug}`,
  () => $fetch<PaginaMes>(`/api/dividendos/agenda/${alvo.slug}`),
)

if (error.value || !data.value) {
  const err = error.value as { statusCode?: number, status?: number } | null
  const status = err?.statusCode ?? err?.status
  throw createError({
    statusCode: status === 404 ? 404 : 503,
    statusMessage: status === 404 ? 'Sem agenda para este mês' : 'Dados temporariamente indisponíveis',
    fatal: true,
  })
}

const pagina = computed(() => data.value!)
proverSobreDoContexto(pagina.value.titulo)

usePageSeo({
  title: pagina.value.titulo,
  description: pagina.value.description,
  path: pagina.value.path,
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Agenda de dividendos', path: '/dividendos/agenda' },
    { name: `${pagina.value.nomeTitulo} ${pagina.value.ano}`, path: pagina.value.path },
  ],
})

const topo = computed(() => topoDaAgenda(pagina.value.dias, pagina.value.hoje, { nome: pagina.value.nome, ano: pagina.value.ano, inicio: alvo.inicio, fim: alvo.fim }))

/** a troca de mês do topo: o anterior e o seguinte que têm página, sem o ano (como no quadro) */
const meses = computed(() => {
  const p = pagina.value
  const antes = [...p.outros].reverse().find((m) => ordemDoSlug(m.slug) < ordemDoSlug(p.slug))
  const depois = p.outros.find((m) => ordemDoSlug(m.slug) > ordemDoSlug(p.slug))
  const semAno = (r: string) => r.replace(/\s+\d{4}$/, '')
  return [
    ...(antes ? [{ rotulo: semAno(antes.rotulo), to: antes.path, atual: false }] : []),
    { rotulo: p.nomeTitulo, to: p.path, atual: true },
    ...(depois ? [{ rotulo: semAno(depois.rotulo), to: depois.path, atual: false }] : []),
  ]
})
function ordemDoSlug(slug: string): number {
  const a = parseMesAgenda(slug)
  return a ? a.ano * 12 + a.mes : 0
}

// a conversa mora no lançador do canto (ChatCanto): a agenda vai junto quando ela abre
useChatDaPagina(() => ({
  sugestoes: [
    pagina.value.exemplo ? `Quando a ${pagina.value.exemplo.ticker === 'PETR4' ? 'Petrobras' : pagina.value.exemplo.ticker} paga o próximo provento?` : 'Quem paga dividendos nesta semana?',
    `Quais fundos pagam em ${pagina.value.nome}?`,
    'O que é a data com?',
  ],
}))

const veja = [
  { to: '/acoes-que-pagam-dividendos', titulo: 'Ações que pagam dividendos', texto: 'Último pagamento e meses com provento.' },
  { to: '/acoes-que-pagam-dividendos-mensais', titulo: 'Pagamentos em muitos meses', texto: 'Quem pagou em 10 meses ou mais.' },
  { to: '/ranking/maiores-dividend-yield', titulo: 'Maiores dividend yields', texto: 'Quem mais pagou em 12 meses.' },
  { to: '/fiis', titulo: 'Rankings de FIIs', texto: 'Fundos imobiliários lado a lado.' },
  { to: '/guias/data-com-e-data-ex', titulo: 'Data com e data ex', texto: 'O guia das quatro datas do provento.' },
  { to: '/calculadora/acoes', titulo: 'Simulador de ações e dividendos', texto: 'Quanto uma carteira teria recebido.' },
]

const lidoEm = computed(() => pagina.value.hoje.split('-').reverse().join('/'))
const gestos = useGestoDaPagina()

// a sanfona "Sobre esta agenda": o "+" vira "−" ao abrir
const sobreAberto = ref(false)
</script>

<template>
  <div class="agm">
    <AgendaAzul
      :rotulo="`Pagamentos de ${pagina.nome} de ${pagina.ano}`"
      :trilha="[{ rotulo: 'Dividendos', to: '/acoes-que-pagam-dividendos' }, { rotulo: 'Agenda', to: '/dividendos/agenda' }, { rotulo: `${pagina.nomeTitulo} ${pagina.ano}` }]"
      :titulo="h1DoMes(pagina.nome, pagina.ano)"
      :atualizado="pagina.hoje"
      :meses="meses"
      :topo="topo"
    />

    <div class="agm__miolo">
      <AgendaLista :dias="pagina.dias" :contagens="pagina.contagens" :hoje="pagina.hoje" :nome="pagina.nome" :ano="pagina.ano" :path="pagina.path" />

      <AgendaDatas :exemplo="pagina.exemplo" class="agm__bloco" />

      <AgendaQuandoPaga :itens="pagina.destaques" :nome="pagina.nome" class="agm__bloco" />

      <div class="agm__fim agm__bloco">
        <AgendaPerguntas :itens="pagina.faq" />
        <AgendaVeja :links="veja" />
      </div>

      <nav v-if="pagina.outros.length" class="agm__outros" aria-label="Outros meses da agenda">
        <span class="agm__outros-rot">Outros meses</span>
        <NuFiltro
          como="link" :rola="false" rotulo="Outros meses da agenda"
          :opcoes="[...pagina.outros.map((mes) => ({ valor: mes.slug, rotulo: mes.rotulo, to: mes.path })), { valor: 'todos', rotulo: 'Todos os meses', to: '/dividendos/agenda' }]"
        />
      </nav>

      <NuAcordeao v-model:aberto="sobreAberto" cartao class="agm__sobre">
        <template #titulo>Sobre esta agenda</template>
        <div class="agm__sobre-corpo">
          <p class="agm__olho">Proventos da B3</p>
          <p>{{ pagina.lead }}</p>
          <p>Agrupados pela data de pagamento. O valor é o do aviso, por ação, cota ou BDR.</p>
          <p>{{ pagina.nota }}</p>
          <p>{{ pagina.fonte }}</p>
        </div>
      </NuAcordeao>

      <NuPeMeta class="agm__rodape" :fontes="[`Fonte: avisos de proventos da B3, lidos em ${lidoEm}. Valores brutos.`]" aviso="A Aportou não é corretora e não recomenda compra ou venda." fim />
    </div>

    <!-- preso no pé no celular: o lançador da conversa (ChatCanto) sobe acima dele -->
    <div class="agm__fixo" data-preso-no-pe>
      <button type="button" class="nu-botao nu-botao--m nu-botao--largo" @click="gestos.pedir('resumo', '/avisos')">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></svg>
        Receber o resumo diário
      </button>
    </div>
  </div>
</template>

<style scoped>
/* Segunda passada (08/12/2026): respiro pelos tokens (do azul ao 1º bloco e
   entre blocos de dados), "Outros meses" no NuFiltro, a sanfona "Sobre esta
   agenda" no NuAcordeao de cartão e o pé no NuPeMeta. */
.agm__miolo { display: flex; flex-direction: column; padding: calc(var(--nu-respiro-bloco) / 2) var(--nu-coluna) 0; }
.agm__bloco { margin-top: var(--nu-respiro-bloco); }
.agm__fim { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--nu-respiro-bloco); }

.agm__outros { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: var(--nu-respiro-bloco); }
.agm__outros-rot { font-size: 15px; font-weight: var(--nu-w-medio); color: var(--nu-ink); }

.agm__sobre { margin-top: var(--nu-respiro-bloco); }
.agm__sobre-corpo { max-width: 720px; padding-bottom: 12px; }
.agm__sobre-corpo p { margin: 0 0 12px; font-size: 17px; line-height: 1.6; color: var(--nu-gray); }
.agm__olho { font-size: 13px !important; font-weight: var(--nu-w-medio); color: var(--nu-ink) !important; }
.agm__fixo { display: none; }

@media (max-width: 1023px) {
  .agm__fim { grid-template-columns: minmax(0, 1fr); gap: var(--nu-respiro-bloco); }
  .agm__outros-rot { flex-basis: 100%; }
  .agm__fixo {
    display: block; position: sticky; bottom: calc(64px + env(safe-area-inset-bottom, 0px)); z-index: 5;
    padding: 10px var(--nu-coluna); background: color-mix(in srgb, var(--nu-page) 92%, transparent); border-top: 1px solid var(--nu-cream-line);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  }
}
</style>
