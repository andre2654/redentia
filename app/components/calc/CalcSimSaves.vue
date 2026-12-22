<script setup lang="ts">
// A estrela no canto da conta, o histórico junto às ações e o convite de quem ainda
// não tem conta, no papel abaixo do cartão, compartilham a mesma lista.
import type { CadastroContexto } from '~/composables/useCadastroFolha'
import type { SimulationVM } from '~/composables/useSimulations'

const props = defineProps<{
  variant: 'save' | 'history' | 'convite'
  calculator: string
  /** params ATUAIS dos sliders — o que o salvar grava e o deep-link aceita */
  params?: Record<string, number>
  /** os params em texto, que vão junto (os tickers do simulador de ações) */
  textos?: Record<string, string>
  /** rótulo pronto pra gravar (a calculadora sabe descrever seus campos) */
  label?: string
  /** snapshot de resultado pra lista (ex.: { total, aportado, juros }) */
  result?: Record<string, number>
  /** formata o número-destaque da lista (ex.: brl) */
  formatValue?: (v: number) => string
  /** no lugar do formatValue, quando a unidade muda com a conta (o dividend yield: % ou R$, pelo modo) */
  formatResult?: (result: Record<string, number>) => string | null
  /** sem conta: a folha de cadastro que sobe, com o herói desta conta; sem ela, vai para o /login */
  folha?: CadastroContexto
  /** o caminho que reabre a conta (as páginas de cenário reabrem na calculadora principal) */
  caminho?: string
}>()
const emit = defineEmits<{
  apply: [params: Record<string, number>]
  /** os params em texto da conta reaberta, depois do `apply` */
  applyTextos: [textos: Record<string, string>]
}>()

const { isAuthenticated } = useAuthState()
const route = useRoute()
const sims = useSimulations(props.calculator)
const folha = useCadastroFolha()

// Compare a simulação atual, inclusive os tickers. Reabrir, editar ou excluir
// pelo histórico também precisa atualizar a estrela.
const salva = computed(() => {
  if (!isAuthenticated.value || props.variant !== 'save') return false
  const params = { ...props.params, ...props.textos }
  const chaves = Object.keys(params)
  return sims.items.value.some(item => Object.keys(item.params).length === chaves.length
    && chaves.every(k => item.params[k] === params[k]))
})
const rotulo = computed(() => salva.value ? 'Simulação salva' : sims.busy.value ? 'Salvando…' : 'Salvar simulação')
onMounted(async () => {
  if (!isAuthenticated.value) return
  if (props.variant === 'save') await sims.savePending()
  await sims.hydrate()
})
watch(isAuthenticated, (v) => {
  if (v) void sims.hydrate()
})

function deepLink(): string {
  const base = props.caminho ?? route.path
  const q = [
    ...Object.entries(props.params ?? {}).filter(([, v]) => Number.isFinite(v)),
    ...Object.entries(props.textos ?? {}).filter(([, v]) => v !== ''),
  ]
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&')
  return q ? `${base}?${q}` : base
}

/**
 * Salvar a conta. Sem conta (21/10/2026), a folha de conta sobe com o gesto
 * desta conta (o `folha` que a calculadora passa); confirmado o código, a conta
 * é salva. Ela também fica estacionada, para quem prefere entrar pelo /login
 * (Google, celular) achá-la salva na volta. A folha só sobe no clique: a que
 * subia sozinha depois de mexer na conta saiu em 07/12/2026 (C1NaPagina).
 */
function simAtual() {
  if (!props.params || !props.label) return null
  return { label: props.label, params: { ...props.params, ...props.textos }, result: props.result }
}
async function guardarDepoisDaConta() {
  return sims.savePending()
}
/** o convite estaciona a simulação antes de pedir o código: é a que está na tela, não a do fim. Sem resultado (preço zero, série ainda chegando), nada a guardar */
function estacionar() {
  const sim = simAtual()
  if (sim?.result) sims.stashPending(sim)
}
const convite = ref<{ emUso: boolean } | null>(null)
async function pedir() {
  const sim = simAtual()
  if (!sim || sims.busy.value || salva.value) return
  if (isAuthenticated.value) {
    await sims.save(sim)
    return
  }
  sims.stashPending(sim)
  if (props.folha) {
    folha.abrir(props.folha, guardarDepoisDaConta, deepLink())
    return
  }
  await navigateTo(`/login?redirect=${encodeURIComponent(deepLink())}`)
}
// o "Criar conta grátis" do fim da página (CalcFaixaCta) guarda ESTA conta
if (props.variant === 'save') {
  const gestos = useGestoDaPagina()
  let soltar: (() => void) | null = null
  onMounted(() => { soltar = gestos.registrar('guardar', pedir) })
  onBeforeUnmount(() => soltar?.())
}
defineExpose({ pedir })
/* ——— modal do histórico ——— */
const open = ref(false)
const cardRef = ref<HTMLElement | null>(null)
useModalA11y(cardRef, open)
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
}
watch(open, (o) => {
  if (!import.meta.client) return
  document.documentElement.style.overflow = o ? 'hidden' : ''
  if (o) document.addEventListener('keydown', onKey)
  else document.removeEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  if (import.meta.client) {
    document.removeEventListener('keydown', onKey)
    if (open.value) document.documentElement.style.overflow = ''
  }
})

function applyAndClose(s: SimulationVM) {
  const numeros: Record<string, number> = {}
  const textos: Record<string, string> = {}
  for (const [k, v] of Object.entries(s.params)) {
    if (typeof v === 'string') textos[k] = v
    else numeros[k] = v
  }
  emit('apply', numeros)
  if (Object.keys(textos).length) emit('applyTextos', textos)
  open.value = false
}

function highlightValue(s: SimulationVM): string | null {
  if (props.formatResult && s.result) return props.formatResult(s.result)
  const v = s.result?.total
  if (v === undefined || v === null || !Number.isFinite(v)) return null
  return props.formatValue ? props.formatValue(v) : String(v)
}
function dateTxt(s: SimulationVM): string {
  if (!s.created_at) return ''
  const d = new Date(s.created_at.replace(' ', 'T'))
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })
}
</script>

<template>
  <div v-if="variant === 'save' && props.params && props.label" class="csv">
    <button type="button" class="csv__btn" :class="{ 'csv__btn--saved': salva }"
      :title="rotulo" :aria-label="rotulo" :aria-busy="sims.busy.value || undefined"
      :aria-disabled="salva || sims.busy.value || undefined" @click="pedir()">
      <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
        <path d="m12 2.5 2.96 6 6.62.96-4.79 4.67 1.13 6.59L12 17.61l-5.92 3.11 1.13-6.59-4.79-4.67L9.04 8.5Z" />
      </svg>
    </button>
    <span class="nu-sr" role="status">{{ rotulo }}</span>
  </div>

  <!-- Sem conta: guarda por e-mail aqui mesmo. A estrela sozinha não diz que dá para guardar. -->
  <CadastroNaPagina
    v-else-if="variant === 'convite' && props.params && props.label && (!isAuthenticated || convite?.emUso)" ref="convite"
    chamada="Guarde esta simulação e volte a ela quando quiser" botao="Guardar" :rotulo="props.result ? `Guardar a simulação: ${props.label}` : 'Guardar a simulação'"
    :contexto="props.folha ?? { gesto: 'geral' }" :antes="estacionar" :acao="guardarDepoisDaConta" :voltar="deepLink()"
    :lugar="`calc-${calculator}`" pronto="Pronto. A simulação está em Salvas, nesta calculadora."
  />

  <!-- Reabrir ou excluir uma simulação salva. -->
  <template v-else-if="variant === 'history'">
    <button
      v-if="isAuthenticated && sims.items.value.length"
      type="button" class="csh-btn" @click="open = true"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
      Salvas
      <span class="csh-btn__count">{{ sims.items.value.length }}</span>
    </button>

    <button v-if="isAuthenticated && sims.falhaLista.value" type="button" class="csh-btn" @click="sims.hydrate()">
      Recarregar histórico
    </button>
    <p v-if="sims.error.value && !open" role="alert" class="csv__error">{{ sims.error.value }}</p>

    <Teleport to="body">
      <Transition name="cshm">
      <div v-if="open" class="cshm" role="presentation" @click.self="open = false">
        <div
          ref="cardRef" class="cshm__card" role="dialog" aria-modal="true"
          aria-labelledby="cshm-title" tabindex="-1"
        >
          <div class="cshm__head">
            <div>
              <p class="cshm__eyebrow nu-eyebrow"><MarcaCorte /><span>Histórico</span></p>
              <h2 id="cshm-title" class="cshm__title">Minhas simulações</h2>
            </div>
            <button type="button" class="cshm__close" aria-label="Fechar" @click="open = false">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>

          <div v-if="sims.items.value.length" class="cshm__list">
            <div
              v-for="s in sims.items.value" :key="s.id"
              class="cshm__row" :class="{ 'cshm__row--hot': s.id === sims.lastSavedId.value }"
            >
              <button type="button" class="cshm__row-main" :disabled="sims.busy.value" @click="applyAndClose(s)">
                <span class="cshm__row-label">{{ s.label }}</span>
                <span class="cshm__row-meta">
                  <template v-if="highlightValue(s)"><strong>{{ highlightValue(s) }}</strong> · </template>salva em {{ dateTxt(s) }}
                </span>
              </button>
              <button type="button" class="cshm__row-del" aria-label="Apagar simulação" :disabled="sims.busy.value" @click="sims.remove(s.id)">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
          </div>
          <p v-else class="cshm__empty">Nada por aqui — salve uma simulação e ela fica guardada nesta lista.</p>
          <p v-if="sims.error.value" class="cshm__error">{{ sims.error.value }}</p>

          <p class="cshm__foot">Clique numa simulação pra carregar os valores na calculadora.</p>
        </div>
      </div>
      </Transition>
    </Teleport>
  </template>
</template>

<style scoped>
.csv__btn {
  display: grid; place-items: center; width: 44px; height: 44px; padding: 0;
  border: 1px solid var(--nu-hn-fio-2); border-radius: 50%; cursor: pointer;
  color: var(--nu-ink); background: var(--nu-white); fill: transparent;
  transition: fill var(--nu-dur-media), color var(--nu-dur-media), background-color var(--nu-dur-media);
}
.csv__btn:hover, .csv__btn--saved { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.csv__btn--saved { fill: currentColor; cursor: default; }
.csv__btn[aria-busy=true] { opacity: .55; cursor: progress; }
.csv__btn:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.csv__error { order: 2; flex: 1 0 100%; margin: 0; color: #ffd7ce; font-size: 14px; }
@media (prefers-reduced-motion: no-preference) {
  .csv__btn--saved svg { animation: csv-assenta .3s ease-out; }
  @keyframes csv-assenta { 45% { transform: scale(1.17); } }
}
.csh-btn {
  display: inline-flex; align-items: center; gap: 7px;
  min-height: 44px; padding: 0 16px; border: 1px solid var(--nu-line); border-radius: var(--nu-r-pill);
  background: var(--nu-white); color: var(--nu-gray-3);
  font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); cursor: pointer; font-family: inherit;
  white-space: nowrap;
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.csh-btn:hover { border-color: var(--nu-blue); color: var(--nu-blue-text); }
.csh-btn:active { transform: scale(.98); }
.csh-btn__count {
  min-width: 22px; height: 22px; padding: 0 6px; border-radius: var(--nu-r-tag);
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--nu-blue-bg); color: var(--nu-blue-text);
  font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums;
}

/* ——— modal: o véu da base, o cartão sobe; sai pelo inverso, mais rápido ——— */
.cshm {
  position: fixed; inset: 0; z-index: 120;
  display: flex; align-items: center; justify-content: center; padding: 18px;
  background: var(--nu-veu);
  backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
}
.cshm-enter-active { transition: opacity var(--nu-dur-lenta) var(--nu-ease-cor); }
.cshm-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor); }
.cshm-enter-from, .cshm-leave-to { opacity: 0; }
.cshm-enter-active .cshm__card { transition: opacity var(--nu-dur-lenta) var(--nu-ease-saida), transform var(--nu-dur-lenta) var(--nu-ease-saida); }
.cshm-leave-active .cshm__card { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-cor); }
.cshm-enter-from .cshm__card, .cshm-leave-to .cshm__card { opacity: 0; transform: translateY(16px) scale(.985); }
.cshm__card {
  width: min(560px, 100%); max-height: calc(100dvh - 36px); overflow-y: auto;
  background: var(--nu-day-card); border-radius: var(--nu-r-card-lg);
  padding: 32px 32px 24px; box-shadow: var(--nu-shadow-float);
  outline: none;
}
.cshm__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.cshm__title { margin: 12px 0 0; color: var(--nu-ink); font-size: clamp(26px, 2.8vw, 34px); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); line-height: 1.05; }
.cshm__close {
  width: 44px; height: 44px; flex-shrink: 0; border: none; border-radius: 50%;
  background: var(--nu-cream-2); color: var(--nu-ink); cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cshm__close:hover { background: var(--nu-line-2); }
.cshm__close:active { transform: scale(.94); }

.cshm__list { margin-top: 24px; display: flex; flex-direction: column; border-bottom: 1px solid var(--nu-line-2); }
.cshm__row { display: flex; align-items: center; gap: 6px; border-top: 1px solid var(--nu-line-2); transition: background-color var(--nu-dur-media) var(--nu-ease-cor); }
.cshm__row:hover, .cshm__row--hot { background: var(--nu-cream-2); }
.cshm__row-main {
  flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px;
  text-align: left; padding: 12px 14px; border: none; background: transparent;
  cursor: pointer; font-family: inherit;
}
.cshm__row-label { color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cshm__row-meta { color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; }
.cshm__row-meta strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.cshm__row-del {
  width: 44px; height: 44px; flex-shrink: 0; margin-right: 2px;
  border: none; border-radius: 50%; background: transparent; color: var(--nu-gray);
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.cshm__row-del:hover { background: var(--nu-red-bg); color: var(--nu-red-text); }
.cshm__empty { margin: 24px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); }
.cshm__error { margin: 12px 0 0; color: var(--nu-red-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.cshm__foot { margin: 16px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); }

@media (max-width: 760px) {
  .cshm { padding: 12px; align-items: flex-end; }
  .cshm__card { padding: 24px 20px 20px; border-radius: var(--nu-r-card); }
}
</style>
