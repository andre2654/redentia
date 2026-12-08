<script setup lang="ts">
// O mês inteiro numa tabela só (D1Dividendos, 07/12/2026): um <tbody> por
// dia de pagamento, com o cabeçalho do dia ("Segunda, 07/12 · amanhã ·
// Ver os 49") e as linhas com ativo, tipo, valor, data com, data ex e
// "Avisar". Com a lista fechada ficam à mostra seis dias e duas ou três
// linhas em cada um; o resto continua no HTML do servidor, escondido por
// classe (nunca v-if nem carga no clique): o Google lê as ~400 linhas e o
// link para a página de proventos de cada papel.
//
// Até 800 px (antes) a página tinha duas marcações, tabela e cartões, e cada
// linha saía duas vezes no HTML. Agora é uma só: no celular (< 1024 px,
// o corte da moldura) a mesma linha vira o cartão do D1Dividendos_cel
// (logo, código e nome, valor, "Dividendo · com 30/11 · ex 01/12" e o sino).
//
// Avisar: não existe endpoint de aviso de data com. O sino segue o papel
// (useWatchlist): o resumo das 19h dos ativos seguidos é o aviso que já
// existe. Sem conta, sobe a folha de cadastro com o gesto "seguir" do papel.
// O botão grande abre a folha com o gesto "resumo" (o resumo diário); quem já
// tem conta vai para /avisos. Repasse de 07/12/2026: ele dizia "Me avise antes
// da data com", que é o que o Avisar da linha faz, não ele (não há aviso solto
// de data com, cadastro.ts); agora diz o que entrega, e a frase ao lado aponta
// o Avisar da linha.
import type { ClasseAgenda, DiaAgenda, EventoAgenda } from '~/utils/agendaDividendos'
import { diaMesAgenda, seloDaAgenda, tituloCurtoDoDia, verOsN, vistaDaAgenda, type FiltroAgenda } from '~/utils/agendaVisual'

const props = defineProps<{
  dias: DiaAgenda[]
  contagens: Record<ClasseAgenda, number>
  hoje: string
  /** 'dezembro' */
  nome: string
  ano: number
  path: string
}>()

const filtro = ref<FiltroAgenda>('todos')
const tudo = ref(false)
const diasAbertos = ref<Set<string>>(new Set())

const filtros = computed(() => {
  const base: { id: FiltroAgenda, rotulo: string, n: number }[] = [
    { id: 'todos', rotulo: 'Todos', n: props.dias.reduce((n, d) => n + d.eventos.length, 0) },
    { id: 'acao', rotulo: 'Ações', n: props.contagens.acao },
    { id: 'fii', rotulo: 'FIIs', n: props.contagens.fii },
    { id: 'bdr', rotulo: 'BDRs', n: props.contagens.bdr },
  ]
  if (props.contagens.outro > 0) base.push({ id: 'outro', rotulo: 'Outros', n: props.contagens.outro })
  return base.filter((f) => f.id === 'todos' || f.n > 0)
})
const totalDoFiltro = computed(() => filtros.value.find((f) => f.id === filtro.value)?.n ?? 0)

const vista = computed(() => vistaDaAgenda(props.dias, props.hoje, filtro.value, tudo.value, diasAbertos.value))
const algum = computed(() => vista.value.some((v) => v.n > 0))

/** primeira e última linha à mostra de cada dia: os cantos do cartão no celular */
const pontas = computed(() => vista.value.map((v) => {
  const idx = v.linhas.map((l, i) => (l.aMostra ? i : -1)).filter((i) => i >= 0)
  return { primeira: idx[0] ?? -1, ultima: idx[idx.length - 1] ?? -1, escondidas: v.linhas.filter((l) => l.noFiltro && !l.aMostra).length }
}))

function escolher(f: FiltroAgenda) {
  filtro.value = f
  diasAbertos.value = new Set()
}

function alternarDia(data: string) {
  const s = new Set(diasAbertos.value)
  if (s.has(data)) s.delete(data)
  else s.add(data)
  diasAbertos.value = s
}

/** no celular a data com cabe sem o ano ("30 nov"): o ano está na coluna do computador */
const semAno = (t: string) => t.replace(/\s\d{4}$/, '')

const rotuloUnidade: Record<ClasseAgenda, string> = { acao: 'ação', fii: 'cota', bdr: 'BDR', outro: 'unidade' }

/* ——— avisar: seguir o papel (o aviso que já existe) ——— */
const wl = useWatchlist()
const { isAuthenticated } = useAuthState()
const { authFetch } = useApi()
const folha = useCadastroFolha()
const gestos = useGestoDaPagina()
const retorno = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

function dizer(texto: string) {
  clearTimeout(timer)
  retorno.value = texto
  if (texto) timer = setTimeout(() => { retorno.value = '' }, 4000)
}
onBeforeUnmount(() => clearTimeout(timer))

const montado = ref(false)
onMounted(() => { montado.value = true })
/** só depois de montar: o HTML do servidor é o mesmo para todos (borda cacheia) */
const segue = (t: string) => montado.value && wl.isFollowing(t)

async function avisar(e: EventoAgenda) {
  const t = e.ticker
  if (!isAuthenticated.value) {
    folha.abrir({ gesto: 'seguir', ticker: t }, async () => {
      await wl.load()
      if (!wl.isFollowing(t)) {
        const r = await wl.follow(t)
        if (!r.ok) return false
      }
      await authFetch('/me/notification-preferences', { method: 'PUT', body: { topic: 'watchlist', email: true, whatsapp: false } }, { redirectOnAuthError: false }).catch(() => null)
      dizer(`Você está seguindo ${t}. O aviso chega no resumo das 19h.`)
      return true
    }, props.path)
    return
  }
  if (wl.isPending(t)) return
  const quer = !wl.isFollowing(t)
  const r = quer ? await wl.follow(t) : await wl.unfollow(t)
  if (r.ok) dizer(quer ? `Você está seguindo ${t}. O aviso chega no resumo das 19h.` : `Você deixou de seguir ${t}.`)
  else if (!r.auth) dizer(r.message)
}

function aviseMe() {
  void gestos.pedir('resumo', '/avisos')
}

defineExpose({ aviseMe })
</script>

<template>
  <div class="agl">
    <NuFiltro
      :model-value="filtro" :opcoes="filtros.map((f) => ({ valor: f.id, rotulo: f.rotulo }))" rotulo="Filtrar a agenda"
      @update:model-value="escolher($event as FiltroAgenda)"
    />

    <NuTabelaCartao densa :mais="false" :rotulo-tabela="`Pagamentos de ${nome} por dia`" class="agl__cartao">
      <template #topo>
        <span class="agl__pergunta">Tem algum destes? <span class="agl__pergunta-apoio">Toque em Avisar no papel: o aviso chega no resumo das 19h.</span></span>
        <button type="button" class="nu-botao nu-botao--p agl__avise" @click="aviseMe">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></svg>
          Receber o resumo diário
        </button>
      </template>

      <p v-if="!algum" class="agl__vazio">Nenhum provento deste tipo com pagamento neste mês.</p>

      <table class="nu-tabela nu-tabela--densa nu-tabela--presa agl__tabela" :class="{ 'agl__tabela--tudo': tudo }">
        <caption class="nu-sr-only">Agenda de dividendos de {{ nome }} de {{ ano }}, por dia de pagamento</caption>
        <colgroup><col><col class="agl__c-tipo"><col class="agl__c-valor"><col class="agl__c-data"><col class="agl__c-data"><col class="agl__c-avisar"></colgroup>
        <thead>
          <tr>
            <th scope="col">Ativo</th>
            <th scope="col" class="nu-tabela__so-desk">Tipo</th>
            <th scope="col" class="nu-tabela__num agl__valor">Valor</th>
            <th scope="col" class="nu-tabela__num nu-tabela__so-desk">Data com</th>
            <th scope="col" class="nu-tabela__num nu-tabela__so-desk">Data ex</th>
            <th scope="col" class="nu-tabela__num agl__avisar-th"><span class="agl__avisar-rotulo">Avisar</span></th>
          </tr>
        </thead>
        <tbody
          v-for="(dia, d) in dias" :key="dia.data" class="agl__dia"
          :class="{ 'agl__dia--fechado': !vista[d]!.aberto }"
        >
          <tr class="nu-tabela__grupo agl__dia-linha">
            <th colspan="6" scope="rowgroup">
              <div class="agl__dia-cab">
                <span class="agl__dia-nome">
                  <span class="agl__dia-titulo">{{ tituloCurtoDoDia(dia.data) }}</span>
                  <span class="nu-sr-only">({{ dia.titulo }})</span>
                  <NuSelo v-if="seloDaAgenda(dia.data, hoje)" tom="azul" tamanho="p">{{ seloDaAgenda(dia.data, hoje) }}</NuSelo>
                </span>
                <button
                  v-if="pontas[d]!.escondidas > 0 || diasAbertos.has(dia.data)" type="button" class="nu-secao__mais nu-secao__mais--p agl__ver"
                  :aria-expanded="diasAbertos.has(dia.data)" @click="alternarDia(dia.data)"
                >
                  {{ diasAbertos.has(dia.data) ? 'Mostrar menos' : verOsN(vista[d]!.n) }}
                </button>
              </div>
            </th>
          </tr>
          <tr
            v-for="(e, i) in dia.eventos" :key="`${dia.data}-${i}`" class="agl__linha"
            :class="{
              'agl__linha--fora': !vista[d]!.linhas[i]!.noFiltro,
              'agl__linha--fechada': !vista[d]!.linhas[i]!.aMostra,
            }"
          >
            <td class="agl__ativo nu-tabela__elastica">
              <span class="nu-tabela__ativo">
                <NuAssetLogo :ticker="e.ticker" :letter="e.ticker.slice(0, 4)" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" :size="32" :radius="10" decorativo />
                <span class="nu-tabela__ativo-texto">
                  <NuxtLink v-if="e.href" :to="e.href" class="nu-tabela__ativo-nome agl__ticker">{{ e.nome || e.ticker }}</NuxtLink>
                  <span v-else class="nu-tabela__ativo-nome agl__ticker">{{ e.nome || e.ticker }}</span>
                  <span v-if="e.nome" class="nu-tabela__ativo-codigo">{{ e.ticker }}<span class="nu-tabela__so-cel"> · {{ e.tipo }}</span></span>
                  <span v-else class="nu-tabela__ativo-codigo nu-tabela__so-cel">{{ e.tipo }}</span>
                </span>
              </span>
            </td>
            <td class="nu-tabela__fraco agl__tipo nu-tabela__so-desk">{{ e.tipo }}</td>
            <td class="nu-tabela__num nu-tabela__principal agl__valor">{{ e.valor }}<span class="nu-sr-only"> por {{ rotuloUnidade[e.classe] }}</span><span v-if="e.dataComTexto" class="nu-tabela__sub nu-tabela__so-cel">com {{ semAno(e.dataComTexto) }}</span></td>
            <td class="nu-tabela__num nu-tabela__so-desk">{{ e.dataComTexto }}</td>
            <td class="nu-tabela__num nu-tabela__fraco agl__data--ex nu-tabela__so-desk">{{ e.dataExTexto }}</td>
            <td class="nu-tabela__num agl__avisar">
              <button
                type="button" class="nu-pilula nu-pilula--contorno agl__sino"
                :aria-pressed="segue(e.ticker)" :aria-label="`Avisar antes da data com de ${e.ticker}`" @click="avisar(e)"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" :fill="segue(e.ticker) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></svg>
                <span class="agl__sino-txt">{{ segue(e.ticker) ? 'Seguindo' : 'Avisar' }}</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <template #pe>
        <span class="agl__pe">
          <span class="agl__pe-nota">Valor por ação, cota ou BDR, como veio no aviso da B3.</span>
          <button type="button" class="nu-secao__mais nu-secao__mais--p agl__todos" :aria-expanded="tudo" @click="tudo = !tudo">
            {{ tudo ? 'Mostrar menos' : `Ver os ${totalDoFiltro} pagamentos de ${nome}` }}
          </button>
        </span>
      </template>
    </NuTabelaCartao>
    <p class="agl__retorno" :class="{ 'agl__retorno--on': !!retorno }" aria-live="polite">{{ retorno }}</p>
  </div>
</template>

<style scoped>
/* Segunda passada (08/12/2026): a tabela da base (NuTabelaCartao + .nu-tabela
   densa, 48 como no D1), o dia no grupo creme da base, o filtro NuFiltro, o
   selo NuSelo, o "Avisar" na pílula de contorno. Entre 641 e 1023 a mesma
   tabela rola dentro do cartão com o ativo preso; no celular (≤ 640) é a
   linha de lista da base (não rola). */
.agl { display: flex; flex-direction: column; gap: var(--nu-respiro-titulo); min-width: 0; }
.agl__pergunta { min-width: 0; font-size: 16px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.4; }
.agl__pergunta-apoio { display: block; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); letter-spacing: 0; }
.agl__avise { flex: none; }
.agl__vazio { margin: 0; padding: 16px 24px; color: var(--nu-gray-3); font-size: 15px; }

.agl .nu-tabela.agl__tabela { table-layout: fixed; min-width: 820px; }
.agl__c-tipo { width: 128px; }
.agl__c-valor { width: 144px; }
.agl__c-data { width: 140px; }
.agl__c-avisar { width: 136px; }
.agl__tabela td { white-space: nowrap; }

.agl__dia--fechado { display: none; }
.agl__dia-linha th { padding: 0; text-align: left; }
.agl__dia-cab { display: flex; align-items: center; justify-content: space-between; gap: 12px; height: 40px; padding: 0 24px; }
.agl__dia-nome { display: flex; align-items: center; gap: 10px; }
.agl__dia-titulo { font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-ink); }

.agl__linha--fora, .agl__linha--fechada { display: none; }
.agl__ticker { text-decoration: none; }
a.agl__ticker:hover { color: var(--nu-blue-text); text-decoration: underline; text-underline-offset: .15em; }
a.agl__ticker:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 4px; }
.agl__ticker { max-width: 280px; }
/* o grupo do dia segue creme mesmo com a 1ª coluna presa da tabela */
.agl__tabela tr.agl__dia-linha > th { position: static; background-color: var(--nu-painel); box-shadow: none; }
.agl__tipo { overflow: hidden; text-overflow: ellipsis; }
.agl__tabela td.agl__data--ex { white-space: normal; line-height: 1.3; }
.agl__sino { gap: 6px; }
.agl__sino svg { flex: none; }

.agl__pe { display: flex; align-items: center; justify-content: space-between; gap: 8px 24px; flex-wrap: wrap; width: 100%; }
.agl__todos { margin-left: auto; }

.agl__retorno { margin: 0; min-height: 0; font-size: 14px; color: var(--nu-green-text); }
.agl__retorno:not(.agl__retorno--on) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); }

/* celular: a faixa da pergunta some (o botão do resumo vem preso no pé da página);
   o "Avisar" vira só o sino; o nome do dia fica à vista quando a tabela rola */
@media (max-width: 1023px) {
  .agl__cartao :deep(.ntc__topo) { display: none; }
  .agl__dia-cab { position: sticky; left: 0; width: min(100%, calc(100vw - 2 * var(--nu-coluna))); box-sizing: border-box; padding: 0 16px; }
  .agl .nu-tabela.agl__tabela { min-width: 700px; }
  .agl__c-tipo { width: 104px; }
  .agl__c-valor { width: 120px; }
  .agl__c-data { width: 120px; }
  .agl__c-avisar { width: 76px; }
  .agl__sino { width: 44px; height: 44px; padding: 0; justify-content: center; }
  .agl__sino-txt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); }
  .agl__ticker { max-width: 128px; }
  .agl__pe-nota { flex-basis: 100%; }
}
/* celular (≤ 640): a linha de lista da base, sem rolar. O ativo (nome; código
   e tipo embaixo) à esquerda; o valor e a data com embaixo à direita; o sino
   no fim. Tipo, data com e data ex seguem no HTML (as colunas do computador). */
@media (max-width: 640px) {
  .agl .nu-tabela.agl__tabela { table-layout: auto; min-width: 0; }
  .agl__tabela col { width: auto; }
  .agl__dia-cab { position: static; width: auto; padding: 0 16px; }
  .agl__tabela tr > .agl__ativo { padding-right: 8px; }
  .agl__tabela tr > .agl__valor { padding-left: 8px; padding-right: 4px; }
  .agl__tabela tr > .agl__avisar, .agl__tabela tr > .agl__avisar-th { padding-left: 4px; padding-right: 16px; }
  .agl__avisar-rotulo { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); }
  .agl__tabela .nu-tabela__ativo-codigo { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .agl__ticker { max-width: 100%; }
  .agl__sino { width: 40px; height: 40px; }
}
@media (prefers-reduced-motion: reduce) {
  .agl__avise, .agl__sino { transition: none; }
}
</style>
