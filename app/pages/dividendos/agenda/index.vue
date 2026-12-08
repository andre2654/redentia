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
import { PATH_HUB, type HubAgenda } from '~/utils/agendaDividendos'
import type { TopoAgenda } from '~/utils/agendaVisual'

definePageMeta({ azul: true, conversaPropria: true })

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
    <NuAzul v-else rotulo="Agenda de dividendos" topo-no-celular>
      <template #linha-topo><NuxtLink to="/acoes-que-pagam-dividendos">Dividendos</NuxtLink> › Agenda</template>
      <h1 class="agh__h1">{{ hub.titulo }}</h1>
    </NuAzul>
    <div class="agh__conversa">
      <NuConversa
        encaixada
        :contexto="{ rotulo: 'Esta agenda', icone: 'mercado' }"
        :exemplos="['Quem paga dividendos este mês?', 'O que muda entre data com e data ex?']"
        :sugestoes="[{ texto: 'O que é a data com?', icone: 'calendario' }, { texto: 'Quais fundos pagam este mês?', icone: 'mercado' }]"
      />
    </div>

    <div class="agh__miolo">
      <section aria-labelledby="agh-meses">
        <h2 id="agh-meses" class="nu-secao__titulo agh__h2">Meses com pagamento anunciado.</h2>
        <p class="agh__lead">{{ hub.fonte }}</p>
        <p v-if="hub.indisponivel" class="agh__aviso">A contagem por mês não carregou agora. Os links de novembro e dezembro de 2026 continuam aqui.</p>
        <ul class="agh__meses">
          <li v-for="mes in hub.meses" :key="mes.slug">
            <NuxtLink :to="mes.path" class="agh__mes">
              <h3 class="agh__mes-titulo">{{ mes.rotulo }}</h3>
              <p v-if="mes.total != null" class="agh__mes-p">{{ mes.total }} {{ mes.total === 1 ? 'pagamento' : 'pagamentos' }}<template v-if="mes.fiis"> · {{ mes.fiis }} {{ mes.fiis === 1 ? 'FII' : 'FIIs' }}</template></p>
              <p v-else class="agh__mes-p">Abre a lista do mês</p>
              <span class="agh__ir">
                <span>Ver a agenda</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
              </span>
            </NuxtLink>
          </li>
        </ul>
      </section>

      <div class="agh__fim">
        <AgendaPerguntas :itens="hub.faq" titulo="Dúvidas sobre a agenda de dividendos" />
        <AgendaVeja :links="veja" />
      </div>

      <details class="agh__sobre" @toggle="sobreAberto = ($event.target as HTMLDetailsElement).open">
        <summary>Sobre esta agenda<NuMais :tamanho="32" :aberto="sobreAberto" class="agh__sobre-mais" /></summary>
        <div class="agh__sobre-corpo">
          <p class="agh__olho">Proventos da B3</p>
          <p>{{ hub.lead }}</p>
          <p>{{ hub.nota }}</p>
        </div>
      </details>

      <div class="agh__rodape">
        <span>Fonte: avisos de proventos da B3. Valores brutos.</span>
        <span>A Aportou não é corretora e não recomenda compra ou venda.</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.agh__h1 { margin: 22px 0 0; font-size: 18px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); }
.agh__conversa { padding: 0 var(--nu-coluna); }
.agh__miolo { display: flex; flex-direction: column; padding: 44px var(--nu-coluna) 0; }
.agh__h2 { margin: 0; }
.agh__lead { margin: 8px 0 0; max-width: 720px; font-size: var(--nu-fs-secao-dek); line-height: 1.6; color: var(--nu-gray); }
.agh__aviso { margin: 12px 0 0; font-size: 15px; color: var(--nu-gray-3); }
.agh__meses { list-style: none; margin: var(--nu-respiro-titulo) 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.agh__meses li { display: flex; min-width: 0; }
.agh__mes {
  flex: 1; display: flex; flex-direction: column; padding: 24px 24px 20px; border-radius: var(--nu-r-cartao-g); background: var(--nu-white);
  color: var(--nu-ink); text-decoration: none;
  box-shadow: var(--nu-cartao-sombra);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.agh__mes:hover { transform: translateY(-2px); box-shadow: 0 0 0 1px rgba(17, 24, 39, .08), 0 18px 36px -18px rgba(12, 21, 36, .26); }
.agh__mes:active { transform: scale(.99); }
.agh__mes:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.agh__mes-titulo { margin: 0; font-size: 22px; font-weight: var(--nu-w-medio); letter-spacing: -0.025em; }
.agh__mes-p { margin: 4px 0 0; font-size: 14px; color: var(--nu-gray-3); }
.agh__ir {
  display: flex; align-items: center; justify-content: space-between; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--nu-cartao-fio);
  font-size: 14px; font-weight: var(--nu-w-forte);
}
.agh__ir svg { color: var(--nu-placeholder); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.agh__mes:hover .agh__ir svg { transform: translateX(2px); color: var(--nu-ink); }
.agh__fim { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 28px; align-items: start; margin-top: 64px; }
/* "Sobre esta agenda": a linha da sanfona de base (RankSanfona), no cartão do FAQ */
.agh__sobre { margin-top: 64px; padding: 4px 28px; background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra); }
.agh__sobre summary {
  position: relative; display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 68px; padding: 20px 0; cursor: pointer; list-style: none;
  font-size: 18px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; color: var(--nu-ink); -webkit-tap-highlight-color: transparent;
  transition: color var(--nu-dur-media) var(--nu-ease-cor);
}
.agh__sobre summary::-webkit-details-marker { display: none; }
.agh__sobre summary:hover { color: var(--nu-blue-text); }
.agh__sobre summary:hover .agh__sobre-mais { background-color: var(--nu-band); }
.agh__sobre summary:focus-visible { outline: none; }
.agh__sobre summary:focus-visible::after { content: ''; position: absolute; inset: 8px -8px; border-radius: var(--nu-r-chip); pointer-events: none; outline: 3px solid var(--nu-blue); }
.agh__sobre-mais { flex: none; }
.agh__sobre-corpo { max-width: 720px; padding-bottom: 12px; }
.agh__sobre-corpo p { margin: 0 0 12px; font-size: 17px; line-height: 1.6; color: var(--nu-gray); }
.agh__olho { font-size: 13px !important; font-weight: var(--nu-w-forte); color: var(--nu-ink) !important; }
.agh__rodape {
  display: flex; justify-content: space-between; gap: 24px; margin: 24px 0 40px; padding-top: 18px; border-top: 1px solid var(--nu-cream-line);
  font-size: 13px; color: var(--nu-gray-3);
}
@media (max-width: 1023px) {
  .agh__miolo { padding-top: 32px; }
  .agh__meses { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .agh__fim { grid-template-columns: minmax(0, 1fr); gap: 44px; margin-top: 44px; }
  .agh__rodape { flex-direction: column; gap: 4px; font-size: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .agh__mes, .agh__ir svg { transition: none; }
  .agh__mes:hover, .agh__mes:hover .agh__ir svg { transform: none; }
}
</style>
