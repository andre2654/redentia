<script setup lang="ts">
// Seção Open Finance de /conta (PR3). Porta a estrutura do Frontend antigo
// (settings/integracoes.vue): lista de conexões Pluggy com logo/nome/tipo +
// status (8 estados) + meta (última sync, ativos, saldo) + ações contextuais
// (Reconectar pra LOGIN_ERROR/WAITING_USER_INPUT/ITEM_NOT_FOUND, Atualizar/
// sync pro resto, Desconectar). ITEM_NOT_FOUND = item órfão no Pluggy (troca
// de app/credenciais): Reconectar abre o widget em modo FRESH (item novo) e
// remove a conexão órfã; os outros dois reabrem em modo update (itemId).
// Polling 30s enquanto algo está UPDATING/CREATING. Conectar/reconectar abrem
// o widget do Pluggy (usePluggyWidget).
//
// NOTA (dono 2026-07-14): o Pluggy não está pago agora, então o fluxo de
// conectar não vai funcionar ainda (getConnectToken → 500). A estrutura fica
// pronta; a lista carrega vazia (empty state) e o connect mostra erro até a
// assinatura voltar. Design do Nu, sem Nuxt UI; feedback inline (sem toast).
import type { MeResponse } from '~/types/auth'
import type { McpStatus } from '~/composables/useMcp'
import type { PluggyConnection } from '~/types/pluggy'
import { codigoDoErro, mensagemDaFalhaAoAbrir } from '~/utils/widget-open-finance'

// só o /dev/conta fornece (dados de exemplo para a foto, sem API); em produção é null
const exemplo = inject<{ me?: MeResponse, conexoes?: PluggyConnection[], mcp?: McpStatus } | null>('conta:exemplo', null)
const pluggy = usePluggy()
const { openWidget, isLoading: widgetLoading } = usePluggyWidget()

const connections = ref<PluggyConnection[]>([])
const loading = ref(true)
const errorMsg = ref<string | null>(null)
const syncingIds = reactive(new Set<number>())
const deletingIds = reactive(new Set<number>())
// logo da instituição que não carregou: cai no ícone de prédio (só apresentação)
const logoFalhou = reactive(new Set<number>())

// feedback inline (o Nu não tem toast): banner some sozinho
const notice = ref<{ tone: 'success' | 'error', text: string } | null>(null)
let noticeTimer: ReturnType<typeof setTimeout> | undefined
function notify(tone: 'success' | 'error', text: string) {
  notice.value = { tone, text }
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (notice.value = null), 6000)
}

async function loadAll() {
  errorMsg.value = null
  try {
    connections.value = await pluggy.listConnections()
  }
  catch {
    errorMsg.value = 'Não foi possível carregar suas conexões. Tente recarregar.'
  }
  finally {
    loading.value = false
  }
}

// polling só enquanto há estado transitório (UPDATING/CREATING)
const POLL_MS = 30_000
let pollTimer: ReturnType<typeof setInterval> | null = null
const hasTransient = computed(() => connections.value.some(c => c.status === 'UPDATING' || c.status === 'CREATING'))
watch(hasTransient, (active) => {
  if (active && !pollTimer) pollTimer = setInterval(() => void loadAll(), POLL_MS)
  else if (!active && pollTimer) { clearInterval(pollTimer); pollTimer = null }
})
onBeforeUnmount(() => { if (pollTimer) clearInterval(pollTimer); clearTimeout(noticeTimer) })
onMounted(() => {
  if (exemplo?.conexoes) { connections.value = exemplo.conexoes; loading.value = false; return }
  void loadAll()
})

/* ————— ações ————— */

// Open Finance é pago (plano único, 31/10/2026): conexão NOVA só para quem
// assina; quem não assina vê a oferta. Desde 07/12/2026 (C1Muro) ela é o quiz,
// aberto ali mesmo (montado no layout), com a origem 'conta-conta'.
// Reconectar o que já existe segue livre (é manutenção, não uma conta nova).
const assinatura = useAssinatura()
const quiz = useQuizAssinatura()
const { origem } = useConvites()

async function openConnectFlow() {
  await assinatura.carregar()
  if (!assinatura.assinante.value) {
    quiz.abrir(origem('conta'))
    return
  }
  await openWidget({
    onSuccess: async () => { notify('success', 'Conta conectada. A sincronização inicial já começou.'); await loadAll() },
    // o agregador recusou abrir (03/12/2026): a frase do backend, não o "[GET] … 503" do $fetch
    onError: (err) => notify('error', codigoDoErro(err) === 'open_finance_indisponivel'
      ? mensagemDaFalhaAoAbrir(err)
      : (err as { message?: string })?.message || 'Não foi possível abrir o conector.'),
  })
}

// Dois modos de reconexão, decididos pelo status:
//  - LOGIN_ERROR/WAITING_USER_INPUT: o item ainda EXISTE no Pluggy, só precisa
//    de reauth → widget em modo update (passa itemId).
//  - ITEM_NOT_FOUND: o item não existe mais neste app Pluggy (deletado, ou
//    credenciais trocadas de app) → modo update daria 404. Abre o widget SEM
//    itemId (cria item novo no app atual), PINADO no connector da órfã (senão
//    o widget abre a lista inteira de bancos e o user pode conectar outro).
//    A substituição da órfã é do BACKEND (store() faz takeover por
//    user+connector) — robusto a aba fechada e nunca apaga outra instituição.
//    O registro da nova fica por conta do próprio widget (onSuccess do
//    usePluggyWidget já chama registerConnection + sync inicial).
//  Se o item virou órfão DEPOIS do status ter sido gravado (ex.: preso em
//  LOGIN_ERROR), o modo update falha com 410 item_not_found no connect-token;
//  o backend já marcou ITEM_NOT_FOUND — o loadAll do onError troca o card pro
//  fluxo fresh e o próximo clique reconecta de verdade.
async function reconnect(conn: PluggyConnection) {
  const orphan = conn.status === 'ITEM_NOT_FOUND'
  await openWidget({
    ...(orphan
      ? (conn.connector_id ? { connectorIds: [conn.connector_id] } : {})
      : { itemId: conn.item_id }),
    onSuccess: async () => {
      notify('success', `${conn.institution_name} voltou a sincronizar.`)
      await loadAll()
    },
    onError: async (err) => {
      const data = (err as { data?: { code?: string, message?: string } })?.data
      notify('error', data?.message
        || (err as { message?: string })?.message
        || 'Não foi possível reautenticar.')
      // recarrega sempre: se o connect-token marcou ITEM_NOT_FOUND (410), o
      // card troca o selo pra "Reconecte" e o próximo clique usa o modo fresh.
      await loadAll()
    },
  })
}

async function syncOne(conn: PluggyConnection) {
  if (syncingIds.has(conn.id)) return
  syncingIds.add(conn.id)
  try {
    const result = await pluggy.syncConnection(conn.id)
    if (result.status === 'rate_limited') {
      const min = result.retry_after_minutes ?? 60
      notify('success', `${conn.institution_name} foi atualizado há pouco. Próximo refresh completo em ~${min} min.`)
    }
    else if (result.status === 'item_not_found') {
      // conexão órfã (item não existe mais no app Pluggy): o loadAll abaixo
      // já troca o selo pra "Reconecte" e o botão pra Reconectar. Mensagem
      // local (não a do backend): nomeia a instituição, importante em lista
      // com várias conexões.
      notify('error', `A conexão com ${conn.institution_name} expirou no Open Finance. Reconecte a conta para voltar a sincronizar.`)
    }
    else {
      notify('success', `Buscando dados atualizados em ${conn.institution_name}.`)
    }
    await loadAll()
  }
  catch (err) {
    notify('error', (err as { message?: string })?.message || 'Não foi possível iniciar a sincronização.')
  }
  finally {
    syncingIds.delete(conn.id)
  }
}

async function disconnectOne(conn: PluggyConnection) {
  const ok = window.confirm(
    `Desconectar ${conn.institution_name}?\n\nOs ativos importados desta conexão serão removidos da sua carteira. Você pode reconectar quando quiser.`,
  )
  if (!ok || deletingIds.has(conn.id)) return
  deletingIds.add(conn.id)
  try {
    await pluggy.deleteConnection(conn.id)
    notify('success', `${conn.institution_name} foi desconectada.`)
    await loadAll()
  }
  catch (err) {
    notify('error', (err as { message?: string })?.message || 'Não foi possível desconectar agora.')
  }
  finally {
    deletingIds.delete(conn.id)
  }
}

/* ————— helpers ————— */

type Tone = 'positive' | 'neutral' | 'negative' | 'info'
/** o tom do selo da base para cada estado da conexão */
const TOM_DO_ESTADO: Record<Tone, 'verde' | 'ambar' | 'vermelho' | 'azul'> = { positive: 'verde', neutral: 'ambar', negative: 'vermelho', info: 'azul' }
function statusVisual(status: PluggyConnection['status']): { label: string, tone: Tone } {
  switch (status) {
    case 'UPDATED': return { label: 'Sincronizado', tone: 'positive' }
    case 'OUTDATED': return { label: 'Desatualizado', tone: 'neutral' }
    case 'LOGIN_ERROR': return { label: 'Reautentique', tone: 'negative' }
    case 'WAITING_USER_INPUT': return { label: 'Verificação pendente', tone: 'neutral' }
    case 'UPDATING': return { label: 'Sincronizando', tone: 'info' }
    case 'CREATING': return { label: 'Configurando', tone: 'info' }
    case 'ERROR': return { label: 'Erro', tone: 'negative' }
    case 'ITEM_NOT_FOUND': return { label: 'Reconecte', tone: 'negative' }
    default: return { label: status, tone: 'neutral' }
  }
}
function institutionKind(t: PluggyConnection['institution_type']): string {
  return t === 'BANK' ? 'Banco' : t === 'INVESTMENT' ? 'Corretora / Investimentos' : 'Banco e Investimentos'
}
function formatBRL(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
function timeSince(iso: string | null): string {
  if (!iso) return 'nunca'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 'desconhecido'
  const min = Math.floor(Math.max(0, Date.now() - then) / 60000)
  if (min < 1) return 'agora mesmo'
  if (min < 60) return `há ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.floor(h / 24)
  return `há ${d} ${d === 1 ? 'dia' : 'dias'}`
}
</script>

<template>
  <ContaSection title="Open Finance" subtitle="Conecte corretoras e bancos para sincronizar sua carteira automaticamente. Suas credenciais nunca passam pela Aportou, tudo regulado pelo Banco Central.">
    <div class="of">
      <!-- toolbar: a contagem em texto e o único botão azul da seção -->
      <div class="of__bar">
        <span class="of__count">{{ connections.length }} {{ connections.length === 1 ? 'conexão' : 'conexões' }}</span>
        <NuBotaoSeta tamanho="m" :loading="widgetLoading" @click="openConnectFlow">
          {{ widgetLoading ? 'Abrindo' : 'Conectar nova conta' }}
        </NuBotaoSeta>
      </div>

      <!-- notice inline -->
      <p v-if="notice" class="of__notice" :class="`of__notice--${notice.tone}`" role="status">{{ notice.text }}</p>

      <!-- loading: o esqueleto na forma da linha de conexão, no painel creme -->
      <div v-if="loading" class="of__lista nu-painel" aria-busy="true" aria-label="Lendo as suas conexões">
        <div v-for="i in 2" :key="i" class="of__linha">
          <NuSkeleton width="40px" height="40px" radius="chip" />
          <div class="of__txt">
            <NuSkeleton width="min(180px, 60%)" height="16px" radius="chip" />
            <NuSkeleton width="min(280px, 80%)" height="13px" radius="chip" />
          </div>
          <NuSkeleton width="96px" height="26px" radius="pill" />
        </div>
      </div>

      <!-- error -->
      <div v-else-if="errorMsg" class="of__state of__error" role="alert">
        <span>{{ errorMsg }}</span>
        <NuBotaoSeta variante="contorno" tamanho="p" sem-seta @click="loadAll">Tentar de novo</NuBotaoSeta>
      </div>

      <!-- empty -->
      <div v-else-if="!connections.length" class="of__empty nu-painel">
        <span class="nu-icone nu-icone--azul" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17H7A5 5 0 0 1 7 7h2" /><path d="M15 7h2a5 5 0 0 1 0 10h-2" /><path d="M8 12h8" /></svg>
        </span>
        <div class="of__txt">
          <h3 class="of__empty-title">Nenhuma conta conectada</h3>
          <p class="of__empty-sub">Conecte sua primeira corretora ou banco para começar a sincronizar sua carteira automaticamente.</p>
        </div>
      </div>

      <!-- lista: uma linha por conexão no painel creme (nada de cartão branco dentro do cartão branco) -->
      <ul v-else class="of__lista nu-painel">
        <li v-for="conn in connections" :key="conn.id" class="of__linha">
          <span class="of__logo nu-icone" aria-hidden="true">
            <img v-if="conn.institution_logo && !logoFalhou.has(conn.id)" :src="conn.institution_logo" alt="" class="of__logo-img" loading="lazy" @error="logoFalhou.add(conn.id)">
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M6 21V7l6-4 6 4v14M10 9h.01M14 9h.01M10 13h.01M14 13h.01M10 17h.01M14 17h.01" /></svg>
          </span>
          <span class="of__txt">
            <span class="of__nome">{{ conn.institution_name }}</span>
            <span class="of__meta">
              {{ institutionKind(conn.institution_type) }} · sincronizada {{ timeSince(conn.last_synced_at) }} · {{ conn.positions_count }} {{ conn.positions_count === 1 ? 'ativo' : 'ativos' }}<template v-if="conn.total_balance > 0"> · <strong class="of__saldo">{{ formatBRL(conn.total_balance) }}</strong></template>
            </span>
          </span>
          <!-- o estado no selo da base; quem espera vê os três pontos da marca dentro dele -->
          <NuSelo :tom="TOM_DO_ESTADO[statusVisual(conn.status).tone]" class="of__status">
            <span v-if="conn.status === 'UPDATING' || conn.status === 'CREATING'" class="of__pontos" aria-hidden="true"><i /><i /><i /></span>
            {{ statusVisual(conn.status).label }}
          </NuSelo>
          <span class="of__acoes">
            <!-- a ação forte que não é compra: carvão (o azul da seção é o "Conectar nova conta") -->
            <NuBotaoSeta
              v-if="conn.status === 'LOGIN_ERROR' || conn.status === 'WAITING_USER_INPUT' || conn.status === 'ITEM_NOT_FOUND'"
              variante="carvao" tamanho="p" sem-seta :disabled="widgetLoading" @click="reconnect(conn)"
            >Reconectar</NuBotaoSeta>
            <NuBotaoSeta
              v-else variante="contorno" tamanho="p" sem-seta
              :loading="syncingIds.has(conn.id) || conn.status === 'UPDATING'"
              :disabled="syncingIds.has(conn.id) || conn.status === 'UPDATING' || conn.status === 'CREATING'"
              @click="syncOne(conn)"
            >{{ syncingIds.has(conn.id) ? 'Sincronizando' : 'Atualizar' }}</NuBotaoSeta>
            <button type="button" class="of__sair" :disabled="deletingIds.has(conn.id)" @click="disconnectOne(conn)">
              {{ deletingIds.has(conn.id) ? 'Removendo' : 'Desconectar' }}
            </button>
          </span>
        </li>
      </ul>
    </div>
  </ContaSection>
</template>

<style scoped>
/* A segunda passada (08/12/2026): as conexões são LINHAS no painel creme (.nu-painel), com o fio do
   cartão entre elas; nunca um cartão branco dentro do cartão branco da seção. Os botões são os de
   base (p 40): o azul é só o "Conectar nova conta"; "Reconectar" é carvão, "Atualizar" contorno e
   "Desconectar" o link vermelho. A contagem é texto, sem caixa alta. */
.of { container: of / inline-size; }
.of__bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.of__count { color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }

.of__notice { margin: 16px 0 0; padding: 12px 16px; border-radius: var(--nu-r-cartao-p); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.45; animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) backwards; }
.of__notice--success { background: var(--nu-green-bg); color: var(--nu-green-text); }
.of__notice--error { background: var(--nu-red-bg); color: var(--nu-red-text); }

.of__state { display: flex; align-items: center; justify-content: center; padding: 32px 0 8px; }
.of__error { gap: 14px; flex-wrap: wrap; color: var(--nu-red-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }

.of__empty { display: flex; align-items: flex-start; gap: 14px; margin-top: 20px; padding: 20px; }
.of__empty-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.of__empty-sub { margin: 4px 0 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.45; max-width: 52ch; }

.of__lista { list-style: none; margin: 20px 0 0; padding: 0 20px; }
.of__linha {
  display: grid; grid-template-columns: 40px minmax(0, 1fr) auto auto; align-items: center; gap: 12px 14px;
  min-height: 76px; padding: 16px 0; border-top: 1px solid var(--nu-painel-fio);
  animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) backwards;
}
.of__linha:first-child { border-top: 0; }
.of__logo { overflow: hidden; background: var(--nu-white); }
.of__logo-img { width: 100%; height: 100%; object-fit: contain; }
.of__txt { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.of__nome { color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }
.of__meta { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.45; font-variant-numeric: tabular-nums; }
.of__saldo { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.of__status { gap: 6px; justify-self: end; }
.of__acoes { display: flex; align-items: center; gap: 4px 12px; justify-content: flex-end; }
.of__sair {
  min-height: 44px; padding: 0 4px; border: 0; background: none; cursor: pointer; font: inherit; font-size: 14px; font-weight: var(--nu-w-medio);
  color: var(--nu-red-text); text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 3px;
  transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor);
}
.of__sair:hover:not(:disabled) { text-decoration-color: currentColor; }
.of__sair:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: var(--nu-r-tag); }
.of__sair:disabled { opacity: .55; cursor: default; }

/* quem espera: os três pontos da marca (nu-ponto), no lugar do giro */
.of__pontos { display: inline-flex; gap: 3px; flex-shrink: 0; }
.of__pontos i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; animation: nu-ponto 1.2s infinite; }
.of__pontos i:nth-child(2) { animation-delay: .2s; }
.of__pontos i:nth-child(3) { animation-delay: .4s; }

/* coluna estreita: o selo sobe para a linha do nome, as ações descem para a linha de baixo */
@container of (max-width: 780px) {
  .of__linha { grid-template-columns: 40px minmax(0, 1fr) auto; }
  .of__acoes { grid-column: 2 / -1; justify-content: flex-start; }
}
@container of (max-width: 480px) {
  .of__bar :deep(.nbs) { width: 100%; }
  .of__lista { padding: 0 16px; }
  .of__linha { grid-template-columns: 40px minmax(0, 1fr); }
  .of__status { grid-column: 2; justify-self: start; }
}
@media (prefers-reduced-motion: reduce) {
  .of__notice, .of__linha { animation: none; }
}
</style>
