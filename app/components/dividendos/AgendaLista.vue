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
    <div class="agl__filtros" role="group" aria-label="Filtrar a agenda">
      <button
        v-for="f in filtros" :key="f.id" type="button" class="agl__filtro"
        :aria-pressed="filtro === f.id" @click="escolher(f.id)"
      >
        {{ f.rotulo }}
      </button>
    </div>

    <section class="agl__cartao" :aria-label="`Pagamentos de ${nome} por dia`">
      <div class="agl__topo">
        <span class="agl__pergunta">Tem algum destes? <span class="agl__pergunta-apoio">Toque em Avisar no papel: o aviso chega no resumo das 19h.</span></span>
        <button type="button" class="nu-botao nu-botao--p agl__avise" @click="aviseMe">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></svg>
          Receber o resumo diário
        </button>
      </div>

      <p v-if="!algum" class="agl__vazio">Nenhum provento deste tipo com pagamento neste mês.</p>

      <table class="agl__tabela" :class="{ 'agl__tabela--tudo': tudo }">
        <caption class="nu-sr-only">Agenda de dividendos de {{ nome }} de {{ ano }}, por dia de pagamento</caption>
        <colgroup><col><col class="agl__c-tipo"><col class="agl__c-valor"><col class="agl__c-data"><col class="agl__c-data"><col class="agl__c-avisar"></colgroup>
        <thead>
          <tr>
            <th scope="col">Ativo</th>
            <th scope="col">Tipo</th>
            <th scope="col" class="agl__dir">Valor</th>
            <th scope="col" class="agl__dir">Data com</th>
            <th scope="col" class="agl__dir">Data ex</th>
            <th scope="col" class="agl__dir">Avisar</th>
          </tr>
        </thead>
        <tbody
          v-for="(dia, d) in dias" :key="dia.data" class="agl__dia"
          :class="{ 'agl__dia--fechado': !vista[d]!.aberto }"
        >
          <tr class="agl__dia-linha">
            <th colspan="6" scope="rowgroup">
              <div class="agl__dia-cab">
                <span class="agl__dia-nome">
                  <span class="agl__dia-titulo">{{ tituloCurtoDoDia(dia.data) }}</span>
                  <span class="nu-sr-only">({{ dia.titulo }})</span>
                  <span v-if="seloDaAgenda(dia.data, hoje)" class="agl__selo">{{ seloDaAgenda(dia.data, hoje) }}</span>
                </span>
                <button
                  v-if="pontas[d]!.escondidas > 0 || diasAbertos.has(dia.data)" type="button" class="agl__ver"
                  :aria-expanded="diasAbertos.has(dia.data)" @click="alternarDia(dia.data)"
                >
                  {{ diasAbertos.has(dia.data) ? 'Mostrar menos' : verOsN(vista[d]!.n) }}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
                </button>
              </div>
            </th>
          </tr>
          <tr
            v-for="(e, i) in dia.eventos" :key="`${dia.data}-${i}`" class="agl__linha"
            :class="{
              'agl__linha--fora': !vista[d]!.linhas[i]!.noFiltro,
              'agl__linha--fechada': !vista[d]!.linhas[i]!.aMostra,
              'agl__linha--primeira': pontas[d]!.primeira === i,
              'agl__linha--ultima': pontas[d]!.ultima === i,
            }"
          >
            <td class="agl__ativo">
              <span class="agl__papel">
                <NuAssetLogo :ticker="e.ticker" :letter="e.ticker.slice(0, 4)" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" :size="32" :radius="9" decorativo class="agl__logo" />
                <span class="agl__nomes">
                  <span class="agl__linha1">
                    <NuxtLink v-if="e.href" :to="e.href" class="agl__ticker">{{ e.ticker }}</NuxtLink>
                    <span v-else class="agl__ticker">{{ e.ticker }}</span>
                    <span class="agl__nome">{{ e.nome }}</span>
                  </span>
                  <span class="agl__meta" aria-hidden="true">{{ e.tipo }} · com {{ diaMesAgenda(e.dataCom) || 'não informada' }}<template v-if="e.dataEx"> · ex {{ diaMesAgenda(e.dataEx) }}</template></span>
                </span>
              </span>
            </td>
            <td class="agl__tipo">{{ e.tipo }}</td>
            <td class="agl__valor">{{ e.valor }}<span class="nu-sr-only"> por {{ rotuloUnidade[e.classe] }}</span></td>
            <td class="agl__data">{{ e.dataComTexto }}</td>
            <td class="agl__data agl__data--ex">{{ e.dataExTexto }}</td>
            <td class="agl__avisar">
              <button
                type="button" class="agl__sino" :class="{ 'agl__sino--on': segue(e.ticker) }"
                :aria-pressed="segue(e.ticker)" :aria-label="`Avisar antes da data com de ${e.ticker}`" @click="avisar(e)"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" :fill="segue(e.ticker) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></svg>
                <span class="agl__sino-txt">{{ segue(e.ticker) ? 'Seguindo' : 'Avisar' }}</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="agl__pe">
        <span class="agl__pe-nota">Valor por ação, cota ou BDR, como veio no aviso da B3.</span>
        <button type="button" class="agl__todos" :aria-expanded="tudo" @click="tudo = !tudo">
          {{ tudo ? 'Mostrar menos' : `Ver os ${totalDoFiltro} pagamentos de ${nome}` }}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
        </button>
      </div>
    </section>
    <p class="agl__retorno" :class="{ 'agl__retorno--on': !!retorno }" aria-live="polite">{{ retorno }}</p>
  </div>
</template>

<style scoped>
.agl { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

.agl__filtros { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.agl__filtro {
  appearance: none; height: 38px; padding: 0 16px; border-radius: var(--nu-r-pill); border: 1px solid var(--nu-lateral-fio, var(--nu-cream-line));
  background: var(--nu-white); color: var(--nu-gray-3); font: inherit; font-size: 14px; font-weight: var(--nu-w-forte);
  white-space: nowrap; cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.agl__filtro:hover { background: var(--nu-row-hover); color: var(--nu-ink); }
.agl__filtro[aria-pressed="true"] { border-color: transparent; background: var(--nu-ink); color: var(--nu-white); }
.agl__filtro:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.agl__cartao { background: var(--nu-white); border-radius: var(--nu-r-cartao-g); overflow: hidden; box-shadow: var(--nu-cartao-sombra); }
.agl__topo { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 12px 12px 20px; }
.agl__pergunta { min-width: 0; font-size: 16px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.4; }
.agl__pergunta-apoio { display: block; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); letter-spacing: 0; }
/* o botão do resumo: o azul da tela (.nu-botao--p), com o sino antes do rótulo */
.agl__avise { flex: none; }

.agl__vazio { margin: 0; padding: 16px 20px; color: var(--nu-gray-3); font-size: 15px; }

.agl__tabela { width: 100%; border-collapse: collapse; table-layout: fixed; }
.agl__c-tipo { width: 120px; }
.agl__c-valor { width: 112px; }
.agl__c-data { width: 116px; }
.agl__c-avisar { width: 104px; }
.agl__tabela thead th {
  height: 36px; padding: 0 7px; border-top: 1px solid var(--nu-cartao-fio); text-align: left;
  font-size: 13px; font-weight: var(--nu-w-forte); color: var(--nu-gray-3);
}
.agl__tabela thead th:first-child { padding-left: 20px; }
.agl__tabela thead th:last-child { padding-right: 16px; }
.agl__tabela thead th.agl__dir { text-align: right; }

.agl__dia--fechado { display: none; }
.agl__dia-linha th { padding: 0; text-align: left; font-weight: var(--nu-w-texto); }
.agl__dia-cab {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; height: 36px; padding: 0 20px;
  background: var(--nu-conversa-chip); border-top: 1px solid var(--nu-cartao-fio); border-bottom: 1px solid var(--nu-cartao-fio);
}
.agl__dia-nome { display: flex; align-items: center; gap: 10px; }
.agl__dia-titulo { font-size: 14.5px; font-weight: var(--nu-w-forte); color: var(--nu-ink); }
.agl__selo {
  display: inline-flex; align-items: center; height: 22px; padding: 0 9px; border-radius: var(--nu-r-pill);
  background: #E4ECFF; color: var(--nu-blue-text); font-size: 12px; font-weight: var(--nu-w-forte);
}
.agl__ver {
  display: inline-flex; align-items: center; gap: 2px; padding: 0; border: 0; background: none; border-radius: 6px;
  font: inherit; font-size: 13.5px; font-weight: var(--nu-w-forte); color: var(--nu-gray-3); cursor: pointer;
}
.agl__ver:hover { color: var(--nu-ink); }
.agl__ver:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.agl__ver[aria-expanded="true"] svg { transform: rotate(-90deg); }

.agl__linha--fora, .agl__linha--fechada { display: none; }
.agl__linha td { height: 48px; padding: 0 7px; border-top: 1px solid var(--nu-band); vertical-align: middle; transition: background-color var(--nu-dur-media) var(--nu-ease-cor); }
.agl__linha--primeira td { border-top: 0; }
.agl__linha:hover td { background: var(--nu-tabela-cabeca); }
.agl__ativo { padding-left: 20px !important; }
.agl__papel { display: flex; align-items: center; gap: 12px; min-width: 0; }
.agl__logo { flex: none; }
.agl__nomes { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
.agl__linha1 { display: flex; align-items: baseline; gap: 8px; min-width: 0; white-space: nowrap; }
.agl__ticker { flex: none; font-size: 15px; font-weight: var(--nu-w-forte); color: var(--nu-ink); text-decoration: none; border-radius: 4px; }
a.agl__ticker:hover { color: var(--nu-blue-text); text-decoration: underline; text-underline-offset: .15em; }
a.agl__ticker:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.agl__nome { min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: 14px; color: var(--nu-gray-3); }
.agl__meta { display: none; }
.agl__tipo { font-size: 14px; color: var(--nu-gray-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.agl__valor { text-align: right; font-size: 15px; font-weight: var(--nu-w-forte); white-space: nowrap; font-variant-numeric: tabular-nums; }
.agl__data { text-align: right; font-size: 14px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.agl__data--ex { color: var(--nu-gray-3); }
/* sem data ex no aviso, a frase ("Pregão seguinte à data com") quebra em duas linhas em vez de vazar no "Avisar" */
.agl__data--ex { white-space: normal; line-height: 1.3; overflow-wrap: anywhere; }
.agl__avisar { text-align: right; padding-right: 16px !important; }
.agl__sino {
  display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 13px 0 11px; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-cream-line); background: var(--nu-white); color: var(--nu-ink); font: inherit; font-size: 13.5px; font-weight: var(--nu-w-forte);
  white-space: nowrap; cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), border-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.agl__sino svg { color: var(--nu-gray-3); flex: none; }
.agl__sino:hover { background: var(--nu-conversa-chip); border-color: #D9CAB4; }
.agl__sino:active { transform: scale(.97); }
.agl__sino:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.agl__sino--on { border-color: transparent; background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.agl__sino--on svg { color: var(--nu-blue-text); }

.agl__pe {
  display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 52px; padding: 0 20px;
  border-top: 1px solid var(--nu-cartao-fio); font-size: 13.5px; color: var(--nu-gray-3);
}
.agl__todos {
  display: inline-flex; align-items: center; gap: 2px; padding: 0; border: 0; background: none; border-radius: 6px;
  font: inherit; font-size: 14px; font-weight: var(--nu-w-forte); color: var(--nu-ink); cursor: pointer; white-space: nowrap;
}
.agl__todos:hover { color: var(--nu-blue-text); }
.agl__todos:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.agl__todos[aria-expanded="true"] svg { transform: rotate(-90deg); }

.agl__retorno { margin: 0; min-height: 0; font-size: 14px; color: var(--nu-green-text); }
.agl__retorno:not(.agl__retorno--on) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); }

/* ——— celular (D1Dividendos_cel): a mesma linha vira o cartão ——— */
@media (max-width: 1023px) {
  .agl__filtros { flex-wrap: nowrap; overflow-x: auto; margin: 0 calc(-1 * var(--nu-coluna)); padding: 0 var(--nu-coluna); scrollbar-width: none; }
  .agl__filtro { height: 44px; padding: 0 18px; }
  .agl__cartao { background: none; box-shadow: none; border-radius: 0; overflow: visible; }
  .agl__topo { display: none; }
  .agl__tabela, .agl__tabela tbody, .agl__tabela tr, .agl__tabela td, .agl__tabela th { display: block; }
  .agl__tabela colgroup { display: none; }
  .agl__tabela thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); }
  .agl__dia { margin-top: 18px; }
  .agl__dia:first-of-type { margin-top: 4px; }
  .agl__tabela .agl__dia--fechado { display: none; }
  .agl__dia-cab { height: auto; padding: 0 4px; background: none; border: 0; }
  .agl__dia-titulo { font-size: 15px; }
  .agl__selo { padding: 0 8px; }
  .agl__ver { min-height: 44px; }
  .agl__tabela .agl__linha {
    position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 12px;
    min-height: 64px; padding: 8px 16px; background: var(--nu-white); border-top: 1px solid var(--nu-band);
    box-shadow: -1px 0 0 0 rgba(17, 24, 39, .06), 1px 0 0 0 rgba(17, 24, 39, .06);
  }
  .agl__tabela .agl__linha--fora, .agl__tabela .agl__linha--fechada { display: none; }
  .agl__linha--primeira { border-top: 0; border-radius: 20px 20px 0 0; box-shadow: 0 -1px 0 0 rgba(17, 24, 39, .06), -1px 0 0 0 rgba(17, 24, 39, .06), 1px 0 0 0 rgba(17, 24, 39, .06); }
  .agl__linha--ultima { border-radius: 0 0 20px 20px; box-shadow: 0 0 0 1px rgba(17, 24, 39, .06), 0 12px 32px -18px rgba(12, 21, 36, .18); }
  .agl__linha--primeira.agl__linha--ultima { border-radius: 20px; }
  .agl__linha td { height: auto; padding: 0 !important; border: 0; background: none !important; }
  .agl__tabela .agl__tipo, .agl__tabela .agl__data { display: none; }
  .agl__ativo { grid-column: 1; grid-row: 1; }
  .agl__tabela .agl__valor { position: absolute; top: 12px; right: 72px; font-size: 15px; }
  .agl__avisar { grid-column: 2; grid-row: 1; }
  .agl__linha1 { padding-right: 92px; }
  .agl__papel { align-items: center; }
  .agl__logo { width: 36px; height: 36px; }
  .agl__linha1 { gap: 6px; }
  .agl__nome { font-size: 13.5px; }
  .agl__meta { display: block; font-size: 12.5px; color: var(--nu-gray-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .agl__sino { width: 44px; height: 44px; padding: 0; justify-content: center; color: var(--nu-gray-3); }
  .agl__sino-txt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); }
  .agl__pe { justify-content: center; border: 0; padding: 18px 0 0; min-height: 0; }
  .agl__pe-nota { display: none; }
  .agl__todos { min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .agl__filtro, .agl__avise, .agl__sino, .agl__linha td { transition: none; }
}
</style>
