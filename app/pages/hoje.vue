<script setup lang="ts">
// /hoje: a página do dia. É para onde vão o antigo /mercado e quem quer só saber
// como está a bolsa. Pública, igual para todo mundo e inteira no HTML do servidor.
// As frases são contas de utils/paginaDoDia.ts sobre uma leitura só (/api/hoje);
// o que não veio some da tela, e a página fica de pé mesmo sem leitura nenhuma.
// A lista de pagamentos é a exceção: ela avisa, porque sumir pareceria que ninguém paga.
// Fora do menu do topo de propósito: o menu é desenho do dono.
import { RENOVA_MS } from '~/composables/useReguaDaBolsa'
import {
  agendaDoMes,
  amanhaNaBolsa,
  dataDaPagina,
  estadoDaBolsaHoje,
  fraseDoIbovespa,
  ibovMaisNovo,
  quandoFoiOTexto,
  quandoPorExtenso,
  quandoSaiOTexto,
  relogioDaPagina,
  type PaginaDoDia,
} from '~/utils/paginaDoDia'
import { agoraEmSP } from '~/utils/pregao'

const cacheDaResposta = import.meta.server ? useResponseHeader('cache-control') : null
// a hora do servidor atravessa no payload: as frases nascem iguais nos dois lados
const agora = useState('hoje:agora', () => Date.now())
let lidoEm = 0
let relogio: ReturnType<typeof setInterval> | undefined

// A aba que fica aberta acompanha o dia: relê a cada 2 minutos à vista e ao voltar para a tela.
async function conferir() {
  agora.value = Date.now()
  if (document.visibilityState !== 'visible' || agora.value - lidoEm < RENOVA_MS) return
  lidoEm = agora.value
  const nova = await $fetch<PaginaDoDia>('/api/hoje').catch(() => null)
  if (!nova) return
  const antes = pagina.value
  // leitura pela metade não apaga a inteira do mesmo dia; o Ibovespa, sozinho, fica sempre com o número mais novo
  const fica = nova.parcial && !antes.parcial && nova.hoje === antes.hoje ? antes : nova
  data.value = { ...fica, ibov: ibovMaisNovo(nova.ibov, antes.ibov, relogioDaPagina(nova.hoje, agora.value)) }
}
onMounted(() => {
  void conferir()
  relogio = setInterval(conferir, 30_000)
  document.addEventListener('visibilitychange', conferir)
})
onBeforeUnmount(() => {
  clearInterval(relogio)
  document.removeEventListener('visibilitychange', conferir)
})

const { data } = await useAsyncData('pagina-do-dia', () => {
  agora.value = Date.now()
  return $fetch<PaginaDoDia>('/api/hoje')
})
// a hora da leitura, também quando ela veio no HTML: página guardada relê ao abrir
lidoEm = agora.value

const pagina = computed<PaginaDoDia>(() => data.value ?? {
  hoje: agoraEmSP(new Date(agora.value)).iso, ibov: null, texto: null, pagamentos: { hoje: [], inteira: false, proximaData: null, depois: null }, parcial: true,
})
// leitura que falhou não fica na borda
if (cacheDaResposta && pagina.value.parcial) cacheDaResposta.value = 'private, no-store'

const hora = computed(() => relogioDaPagina(pagina.value.hoje, agora.value))
const estado = computed(() => estadoDaBolsaHoje(hora.value))
const ibov = computed(() => fraseDoIbovespa(pagina.value, hora.value))
const amanha = computed(() => amanhaNaBolsa(pagina.value.hoje))
const texto = computed(() => pagina.value.texto)
const textoNovo = computed(() => quandoSaiOTexto(pagina.value.hoje, texto.value))
const pagamentos = computed(() => pagina.value.pagamentos)
const agenda = computed(() => agendaDoMes(pagina.value.hoje))

usePageSeo({
  title: 'Bolsa hoje: Ibovespa e o que mexeu no mercado',
  description: 'O Ibovespa de hoje com a hora do dado, o que mexeu na bolsa, quem paga dividendos hoje e quando é o próximo pregão da B3.',
  path: '/hoje',
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'A bolsa hoje', path: '/hoje' },
  ],
  dateModified: () => [pagina.value.ibov?.data, texto.value?.data].filter((d) => !!d && d <= pagina.value.hoje).sort().at(-1),
})
</script>

<template>
  <div>
    <NuPageHero eyebrow="Mercado">
      <template #title>A bolsa hoje<span class="nu-sr">, </span><time class="hj__data" :datetime="pagina.hoje">{{ dataDaPagina(pagina.hoje) }}</time></template>
      <p v-if="ibov" class="hj__ibov">{{ ibov.antes }}<span v-if="ibov.variacao" :class="`hj__${ibov.sentido}`">{{ ibov.variacao }}</span>{{ ibov.depois }}</p>
      <p v-if="estado || ibov?.nota" class="hj__estado"><template v-if="estado">{{ estado.texto }}. </template>{{ ibov?.nota }}</p>
    </NuPageHero>

    <div class="hj__dia" :class="{ 'hj__dia--uma': !texto }">
      <section v-if="texto" aria-labelledby="hj-mexeu">
        <h2 id="hj-mexeu" class="hj__h2">O que mexeu</h2>
        <p class="hj__quando">{{ quandoFoiOTexto(texto.data, pagina.hoje) }}</p>
        <p class="hj__manchete">{{ texto.manchete }}</p>
        <dl v-if="texto.partes.length" class="hj__partes">
          <div v-for="(x, i) in texto.partes" :key="i">
            <dt>{{ x.rotulo }}</dt>
            <dd>{{ x.texto }}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="hj-paga">
        <h2 id="hj-paga" class="hj__h2">Quem paga hoje</h2>
        <HojePagamentos v-if="pagamentos.hoje.length" class="hj__lista" :itens="pagamentos.hoje" />
        <template v-if="!pagamentos.inteira">
          <p v-if="pagamentos.hoje.length" class="hj__apoio">A lista de hoje não carregou inteira. Podem faltar nomes.</p>
          <p v-else class="hj__frase">A lista de pagamentos não carregou.</p>
          <NuLinkSeta :to="agenda.to" class="hj__ir">{{ agenda.rotulo }}</NuLinkSeta>
        </template>
        <NuLinkSeta v-else-if="pagamentos.hoje.length" :to="agenda.to" class="hj__ir">{{ agenda.rotulo }}</NuLinkSeta>
        <template v-else>
          <p class="hj__frase">Nenhum pagamento anunciado para hoje.<template v-if="pagamentos.proximaData"> O próximo é {{ quandoPorExtenso(pagamentos.proximaData) }}.</template></p>
          <NuLinkSeta v-if="pagamentos.proximaData" :to="agendaDoMes(pagamentos.proximaData).to" class="hj__ir">{{ agendaDoMes(pagamentos.proximaData).rotulo }}</NuLinkSeta>
        </template>
      </section>
    </div>

    <section class="hj__amanha" :class="{ 'hj__amanha--uma': !pagamentos.depois || !(amanha || textoNovo) }" aria-label="Amanhã">
      <div v-if="amanha || textoNovo">
        <h2 class="hj__h2">Amanhã</h2>
        <p v-if="amanha" class="hj__frase">{{ amanha }}</p>
        <p v-if="textoNovo" class="hj__apoio">{{ textoNovo }}</p>
      </div>
      <div v-if="pagamentos.depois">
        <h3 class="hj__h3">Quem paga {{ quandoPorExtenso(pagamentos.depois.data) }}</h3>
        <HojePagamentos :itens="pagamentos.depois.pagadores" />
      </div>
      <p class="hj__aviso">É uma leitura dos dados, não uma recomendação.</p>
    </section>

    <MercadoFecho integrado :primary="{ label: 'Receber o resumo', gesto: 'resumo', comConta: '/conta#notificacoes' }" />
  </div>
</template>

<style scoped>
.hj__data {
  display: block; margin-top: 12px; color: var(--nu-hn-cinza);
  font: 400 clamp(16px, 1.4vw, 19px)/1.4 var(--nu-font); letter-spacing: 0;
}
.hj__data::first-letter { text-transform: uppercase; }
.hj__ibov {
  margin: clamp(26px, 2.8vw, 40px) 0 0; max-width: 30ch; color: var(--nu-hn-tinta); text-wrap: balance;
  font: 300 clamp(27px, 3.1vw, 44px)/1.18 var(--nu-hn-serifa); letter-spacing: -.02em;
}
.hj__alta { color: var(--nu-green-text); }
.hj__queda { color: var(--nu-red-text); }
.hj__estado { margin: 16px 0 0; color: var(--nu-hn-cinza); font-size: var(--nu-fs-md); line-height: 1.5; }

.hj__h2 { margin: 0; color: var(--nu-hn-tinta); font: 300 clamp(28px, 2.5vw, 36px)/1.12 var(--nu-hn-serifa); letter-spacing: -.035em; }
.hj__h3 { margin: 0 0 14px; color: var(--nu-hn-tinta); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); line-height: 1.35; }
.hj__frase { margin: 16px 0 0; max-width: 44ch; color: var(--nu-hn-tinta); font-size: var(--nu-fs-lg); line-height: 1.5; text-wrap: pretty; }
.hj__apoio, .hj__quando { margin: 10px 0 0; color: var(--nu-hn-cinza); font-size: var(--nu-fs-sm); line-height: 1.5; }

.hj__dia {
  display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: clamp(40px, 6vw, 96px); align-items: start;
  padding: clamp(28px, 3.4vw, 52px) var(--nu-coluna) clamp(48px, 5.4vw, 84px);
}
.hj__dia--uma { grid-template-columns: minmax(0, 720px); }
.hj__manchete { margin: 14px 0 0; color: var(--nu-hn-tinta); font: 300 clamp(20px, 1.8vw, 25px)/1.38 var(--nu-hn-serifa); letter-spacing: -.01em; text-wrap: pretty; }
.hj__partes { margin: 26px 0 0; border-top: 1px solid var(--nu-hn-fio); }
.hj__partes > div { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 7fr); gap: 6px 24px; padding: 18px 0; border-bottom: 1px solid var(--nu-hn-fio); }
.hj__partes dt { color: var(--nu-hn-tinta); font-size: var(--nu-fs-md); font-weight: 500; line-height: 1.4; }
.hj__partes dd { margin: 0; color: var(--nu-hn-cinza-2); font-size: var(--nu-fs-md); line-height: 1.55; }
.hj__lista { margin-top: 18px; }
.hj__ir { margin-top: 8px; font-size: 15px; }

.hj__amanha {
  display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 36px clamp(40px, 6vw, 96px); align-items: start;
  padding: clamp(44px, 5vw, 76px) var(--nu-coluna) clamp(28px, 3vw, 44px); background: var(--nu-band);
}
.hj__amanha--uma { grid-template-columns: minmax(0, 720px); }
.hj__aviso { grid-column: 1 / -1; margin: 0; color: var(--nu-hn-cinza); font-size: var(--nu-fs-dense); line-height: 1.45; }

@media (max-width: 900px) {
  .hj__dia, .hj__amanha { grid-template-columns: minmax(0, 1fr); }
  .hj__dia { gap: 48px; }
}
@media (max-width: 560px) {
  .hj__partes > div { grid-template-columns: minmax(0, 1fr); padding: 16px 0; }
}
</style>
