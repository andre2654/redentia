<script setup lang="ts">
// /dividendos/agenda — hub da agenda. Lista os meses cuja janela de avisos
// da B3 cobre o mês inteiro e tem ao menos um pagamento. Novembro e dezembro
// de 2026 entram por aí quando a base responde; se os dois feeds caem, os
// dois links seguem no hub e a página do mês é que responde 503.
//
// D1Dividendos (07/12/2026): o mesmo topo azul da página do mês, com o
// número de pagamentos do primeiro mês da lista e uma barra por mês; os
// meses em cartões brancos; as perguntas e as páginas irmãs nos cartões do
// quadro. A abertura, a nota e a fonte ficam em "Sobre esta agenda".
import { PATH_HUB, mesesDeAgora, type HubAgenda } from '~/utils/agendaDividendos'
import type { TopoAgenda } from '~/utils/agendaVisual'

definePageMeta({ azul: true })

const { data, error } = await useAsyncData(
  'agenda-dividendos',
  () => $fetch<HubAgenda>('/api/dividendos/agenda'),
)

if (error.value || !data.value) {
  throw createError({
    statusCode: 503,
    statusMessage: 'Dados temporariamente indisponíveis',
    fatal: true,
  })
}

const hub = computed(() => data.value!)
proverSobreDoContexto(hub.value.titulo)

usePageSeo({
  title: hub.value.titulo,
  description: hub.value.description,
  path: PATH_HUB,
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Agenda de dividendos', path: PATH_HUB },
  ],
})

const fmt = new Intl.NumberFormat('pt-BR')

// o mês corrente e o seguinte, com o nome inteiro na âncora (revisão de SEO, 10/12/2026)
const agora = computed(() => mesesDeAgora(hub.value))

/** o topo: os pagamentos do primeiro mês com contagem e uma barra por mês */
const topo = computed<TopoAgenda | null>(() => {
  const comTotal = hub.value.meses.filter((m) => m.total != null)
  const primeiro = comTotal[0]
  if (!primeiro || primeiro.total == null) return null
  const max = Math.max(...comTotal.map((m) => m.total ?? 0))
  const [nome, ano] = primeiro.rotulo.toLowerCase().split(' ')
  const barras = comTotal.map((m) => ({
    chave: m.slug,
    rotulo: m.rotulo.replace(/^(\S{3})\S*\s+\d{2}(\d{2})$/, '$1 $2').toLowerCase(),
    n: m.total ?? 0,
    altura: Math.max(8, Math.round(((m.total ?? 0) / Math.max(1, max)) * 92)),
    destaque: m === primeiro,
    selo: null,
  }))
  return {
    modo: 'mes',
    numero: primeiro.total,
    frase: [primeiro.total === 1 ? 'pagamento com data' : 'pagamentos com data', `em ${nome} de ${ano}.`],
    barras,
    rotulo: `Pagamentos anunciados por mês: ${comTotal.map((m) => `${m.rotulo}, ${fmt.format(m.total ?? 0)}`).join('; ')}.`,
  }
})

const veja = [
  { to: '/acoes-que-pagam-dividendos', titulo: 'Ações que pagam dividendos', texto: 'Ações do ranking de yield, com último pagamento e meses com provento. A agenda é o calendário do mês.' },
  { to: '/acoes-que-pagam-dividendos-mensais', titulo: 'Pagamentos em muitos meses', texto: 'Ações com pagamento de renda em 10 meses ou mais na janela de 12 meses. Não é a agenda.' },
  { to: '/ranking/maiores-dividend-yield', titulo: 'Maiores dividend yields', texto: 'O ranking de 12 meses. A agenda é o calendário do mês, outra conta.' },
  { to: '/fiis', titulo: 'Rankings de FIIs', texto: 'Dividend yield e P/VP dos fundos. Não é a lista de pagamentos do mês.' },
  { to: '/jcp', titulo: 'Juros sobre capital próprio', texto: 'O que é JCP, a diferença para o dividendo e a retenção de 17,5% desde 2026.' },
  { to: '/guias/data-com-e-data-ex', titulo: 'Data com e data ex', texto: 'O que cada data decide, e por que vender na data ex não tira o provento.' },
  { to: '/glossario/data-com', titulo: 'O que é data com', texto: 'O último pregão em que a compra ainda entra na lista do provento.' },
  { to: '/glossario/data-ex', titulo: 'O que é data ex', texto: 'O pregão sem o provento, e a conta do preço de referência.' },
]

// a sanfona "Sobre esta agenda": o "+" vira "−" ao abrir
const sobreAberto = ref(false)
// a conversa mora no lançador do canto (ChatCanto): a agenda vai junto quando ela abre
useChatDaPagina(() => ({
  sugestoes: ['Quem paga dividendos este mês?', 'O que é a data com?', 'Quais fundos pagam este mês?'],
}))
</script>

<template>
  <div class="agh">
    <AgendaAzul
      v-if="topo"
      rotulo="Agenda de dividendos"
      :trilha="[{ rotulo: 'Dividendos', to: '/acoes-que-pagam-dividendos' }, { rotulo: 'Agenda' }]"
      :titulo="hub.titulo"
      :meses="[]"
      :topo="topo"
    />
    <NuAzul v-else rotulo="Agenda de dividendos" :encaixe="false" topo-no-celular>
      <template #linha-topo><NuxtLink to="/acoes-que-pagam-dividendos">Dividendos</NuxtLink> › Agenda</template>
      <h1 class="agh__h1">{{ hub.titulo }}</h1>
    </NuAzul>

    <div class="agh__miolo">
      <section aria-labelledby="agh-meses">
        <h2 id="agh-meses" class="nu-secao__titulo agh__h2">Meses com pagamento anunciado.</h2>
        <p class="agh__lead">{{ hub.fonte }}</p>
        <ul v-if="agora.length" class="agh__agora" aria-label="Este mês e o próximo">
          <li v-for="m in agora" :key="m.to">
            <NuLinhaLink :to="m.to" :rotulo="m.rotulo" :apoio="m.apoio" icone="cal" />
          </li>
        </ul>
        <p v-if="hub.indisponivel" class="agh__aviso">A contagem por mês não carregou agora. Os links de novembro e dezembro de 2026 continuam aqui.</p>
        <ul class="nu-grade-cartoes agh__meses">
          <li v-for="mes in hub.meses" :key="mes.slug">
            <NuCartaoLink
              :to="mes.path" :titulo="mes.rotulo" tag="h3" acao="Ver a agenda"
              :texto="mes.total != null ? `${mes.total} ${mes.total === 1 ? 'pagamento' : 'pagamentos'}${mes.fiis ? ` · ${mes.fiis} ${mes.fiis === 1 ? 'FII' : 'FIIs'}` : ''}` : 'Abre a lista do mês'"
            />
          </li>
        </ul>
      </section>

      <div class="agh__fim">
        <AgendaPerguntas :itens="hub.faq" titulo="Dúvidas sobre a agenda de dividendos" />
        <AgendaVeja :links="veja" />
      </div>

      <NuAcordeao v-model:aberto="sobreAberto" cartao class="agh__sobre">
        <template #titulo>Sobre esta agenda</template>
        <div class="agh__sobre-corpo">
          <p class="agh__olho">Proventos da B3</p>
          <p>{{ hub.lead }}</p>
          <p>{{ hub.nota }}</p>
        </div>
      </NuAcordeao>

      <NuPeMeta :fontes="['Fonte: avisos de proventos da B3. Valores brutos.']" aviso="A Aportou não é corretora e não recomenda compra ou venda." fim />
    </div>
  </div>
</template>

<style scoped>
/* Segunda passada (08/12/2026): os meses no NuCartaoLink (grade da base), a
   sanfona no NuAcordeao de cartão, o pé no NuPeMeta, respiro pelos tokens. */
.agh__h1 { margin: 22px 0 0; font-size: 18px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); }
.agh__miolo { display: flex; flex-direction: column; padding: var(--nu-respiro-topo) var(--nu-coluna) 0; }
.agh__h2 { margin: 0; }
.agh__lead { margin: 8px 0 0; max-width: 720px; font-size: var(--nu-fs-secao-dek); line-height: 1.6; color: var(--nu-gray); }
.agh__agora { list-style: none; max-width: 720px; margin: var(--nu-respiro-titulo) 0 0; padding: 0; }
.agh__aviso { margin: 12px 0 0; font-size: 15px; color: var(--nu-gray-3); }
.agh__meses { list-style: none; margin-top: var(--nu-respiro-titulo); padding: 0; }
.agh__fim { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--nu-respiro-bloco); margin-top: var(--nu-respiro-bloco); }
.agh__sobre { margin-top: var(--nu-respiro-bloco); }
.agh__sobre-corpo { max-width: 720px; padding-bottom: 12px; }
.agh__sobre-corpo p { margin: 0 0 12px; font-size: 17px; line-height: 1.6; color: var(--nu-gray); }
.agh__olho { font-size: 13px !important; font-weight: var(--nu-w-medio); color: var(--nu-ink) !important; }
@media (max-width: 1023px) {
  .agh__fim { grid-template-columns: minmax(0, 1fr); gap: var(--nu-respiro-bloco); }
}
</style>
