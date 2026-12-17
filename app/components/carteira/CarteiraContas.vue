<script setup lang="ts">
import type { ConexaoVisao } from '~/types/carteiraVisao'
import type { CarteiraAllocationVM } from '~/types/carteira'
import { quandoAtualizou } from '~/utils/carteiraVisao'

const props = defineProps<{ conexoes: ConexaoVisao[]; bancos?: CarteiraAllocationVM[]; ativos: string; atualizacao?: string | null }>()
const { visiveis } = useValoresVisiveis()
const janela = ref<HTMLDialogElement>()
const banco = ref<string>()
const selecionado = computed(() => props.bancos?.find(b => b.name === banco.value))
const route = useRoute()
function abrir(nome?: string) {
  banco.value = nome
  if (!janela.value?.open) janela.value?.showModal()
  nextTick(() => {
    const lista = janela.value?.querySelector('.cct__corpo')
    if (!lista) return
    lista.scrollTop = 0
    lista.querySelector('.selecionada')?.scrollIntoView({ block: 'nearest' })
  })
}
function pelaAncora() {
  if (route.hash === '#contas') abrir()
}
onMounted(pelaAncora)
watch(() => route.hash, pelaAncora)

const emit = defineEmits<{ (e: 'connected'): void }>()

const FONTE: Record<string, string> = { posicoes: 'posições', transacoes: 'transações', proventos: 'proventos', cartao: 'cartão' }
const pendentes = computed(() => props.conexoes.filter(c => c.estado !== 'ok').length)
// Saldo por instituição só quando o nome identifica uma única conexão.
const contas = computed(() => props.conexoes.map((c) => {
  const quando = c.atualizadaEm && Number.isFinite(Date.parse(c.atualizadaEm)) ? quandoAtualizou(c.atualizadaEm) : null
  return {
    ...c,
    marca: marcaInstituicao(c.instituicao),
    saldo: props.conexoes.filter(x => x.instituicao === c.instituicao).length === 1
      ? props.bancos?.find(b => b.name === c.instituicao) : undefined,
    quando: !quando ? 'ainda sem sincronizar' : c.estado === 'ok' ? `atualizado ${quando}` : `parado desde ${quando}`,
    traz: c.fontes.length ? c.fontes.map((f) => FONTE[f] ?? f).join(', ') : null,
  }
}))

// Unifique datas e permissões iguais, sem esconder exceções de uma instituição.
const sincronizacao = computed(() => {
  const primeira = contas.value[0]
  return primeira?.atualizadaEm && Number.isFinite(Date.parse(primeira.atualizadaEm)) && contas.value.every(c => c.estado === 'ok' && c.quando === primeira.quando)
    ? quandoAtualizou(primeira.atualizadaEm) : null
})
const fontes = computed(() => {
  const primeira = contas.value[0]?.traz
  return primeira && contas.value.every(c => c.traz === primeira) ? primeira : null
})
const semConexao = computed(() => props.bancos?.filter(b => !contas.value.some(c => c.saldo === b)) ?? [])

const { openWidget, opening, registering, error: erro, falha, pedirContato } = usePluggyConnect()
const conectou = ref(false)
const abrindo = computed(() => opening.value || registering.value)
function adicionar() {
  if (abrindo.value) return
  // Libere a camada modal para o seletor do Open Finance.
  conectou.value = false
  janela.value?.close()
  const voltar = () => {
    if (janela.value?.isConnected && !janela.value.open) abrir()
  }
  void openWidget({
    onConnected: () => { conectou.value = true; emit('connected'); voltar() },
    onClose: voltar,
  }).then(() => { if (erro.value) voltar() })
}
</script>

<template>
  <CarteiraOrigens :bancos="bancos" :pendentes="pendentes" @abrir="abrir" />
  <Teleport to="body">
    <dialog ref="janela" class="cct" aria-labelledby="cct-titulo" data-clarity-mask="true" @click.self="janela?.close()">
      <div class="cct__miolo">
        <header>
          <h2 id="cct-titulo" class="cct__rotulo">Suas contas</h2>
          <button type="button" class="cct__fechar" aria-label="Fechar contas" @click="janela?.close()">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m4 4 12 12M4 16 16 4"/></svg>
          </button>
        </header>
        <div class="cct__corpo">
          <p v-if="sincronizacao" class="cct__atualizacao">{{ ativos }} · {{ contas.length === 1 ? 'Conta atualizada' : 'Contas atualizadas' }} {{ sincronizacao }}</p>
          <p v-else class="cct__atualizacao">{{ ativos }}<template v-if="atualizacao"> · Carteira consultada {{ atualizacao }}</template></p>
          <ul v-if="contas.length" class="cct__lista">
            <li v-for="c in contas" :key="c.id" class="cct__conta" :class="{ selecionada: selecionado && c.saldo === selecionado }">
              <img v-if="c.marca" :src="'/icons/logo-' + c.marca + '.webp'" width="32" height="32" alt="" />
              <span v-else class="cct__inicial" aria-hidden="true">{{ c.instituicao.charAt(0) }}</span>
              <div>
                <div class="cct__linha">
                  <b>{{ c.instituicao }}</b>
                  <b v-if="c.saldo">{{ visiveis ? c.saldo.val : c.saldo.pct }}</b>
                </div>
                <div v-if="!sincronizacao || (c.saldo && visiveis)" class="cct__linha cct__quando">
                  <span v-if="!sincronizacao"><i :class="{ pendente: c.estado !== 'ok' }" />{{ c.quando }}</span>
                  <span v-if="c.saldo && visiveis">{{ c.saldo.pct }}<template v-if="sincronizacao"> da carteira</template></span>
                </div>
                <p v-if="c.traz && !fontes" class="cct__fontes">{{ c.traz }}</p>
                <NuxtLink v-if="c.estado !== 'ok'" to="/conta#open-finance" class="cct__reconectar">Reconectar</NuxtLink>
              </div>
            </li>
          </ul>
          <p v-else class="cct__aviso">Nenhuma conexão disponível.</p>
          <p v-if="fontes" class="cct__aviso">Dados compartilhados · {{ fontes }}</p>
          <template v-if="semConexao.length">
            <p class="cct__aviso">Investimentos sem conexão identificada</p>
            <div v-for="b in semConexao" :key="b.name" class="cct__linha cct__extra" :class="{ selecionada: b === selecionado }">
              <span>{{ b.name }}<template v-if="visiveis"> · {{ b.pct }}</template></span>
              <b>{{ visiveis ? b.val : b.pct }}</b>
            </div>
          </template>
        </div>
        <button type="button" class="cct__mais" :disabled="abrindo" :aria-busy="abrindo || undefined" @click="adicionar">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          {{ abrindo ? 'Abrindo…' : 'Adicionar conta' }}
        </button>
        <p v-if="conectou" class="cct__aviso" role="status">Conta conectada. As posições dela chegam aqui em alguns minutos.</p>
        <p v-else-if="erro" class="cct__aviso cct__aviso--erro" role="alert">{{ erro }}</p>
        <CarteiraAjudaConexao v-if="!conectou" :falha="falha" :pedir="pedirContato" />
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
:global(html:has(dialog.cct[open])) { overflow: hidden; }
.cct { margin: auto; padding: 0; width: min(520px,100% - 28px); max-width: none; max-height: 88dvh; overscroll-behavior: contain; border: 0; border-radius: 20px; color: var(--nu-hn-tinta); background: var(--nu-hn-papel); font: 400 15px/1.4 var(--nu-font); font-variant-numeric: tabular-nums; }
.cct::backdrop { background: var(--nu-veu); }
.cct__miolo { display: flex; flex-direction: column; max-height: 88dvh; padding: 16px clamp(16px,4vw,28px) 24px; }
.cct header, .cct__linha { display: flex; align-items: center; justify-content: space-between; gap: 2px 10px; }
.cct header { flex: none; }
.cct__rotulo { margin: 0; font: 300 clamp(28px,7vw,36px)/1.05 var(--nu-hn-serifa); letter-spacing: -.035em; }
.cct__fechar { display: grid; place-items: center; width: 44px; height: 44px; background: var(--nu-hn-painel); color: inherit; border: 0; border-radius: 50%; cursor: pointer; }
.cct__corpo { min-height: 0; overflow: auto; overscroll-behavior: contain; margin: 0 -10px; padding: 0 10px; }
.cct__atualizacao { margin: 2px 0 12px; font-size: 14px; color: var(--nu-hn-cinza); }
.cct__lista { margin: 6px 0; padding: 0; list-style: none; }
.cct__conta { display: grid; grid-template-columns: 32px minmax(0,1fr); align-items: center; gap: 12px; margin: 0 -10px; padding: 12px 10px; border-radius: 12px; }
.cct__conta img, .cct__inicial { border-radius: 50%; }
.cct__inicial { display: grid; place-items: center; width: 32px; height: 32px; background: var(--nu-hn-tinta); color: var(--nu-white); }
.cct__linha { flex-wrap: wrap; overflow-wrap: anywhere; }
.cct__linha b { font-weight: 550; }
.cct__quando, .cct__fontes { color: var(--nu-hn-cinza); margin: 4px 0 0; font-size: 13px; }
.cct__quando i { display: inline-block; width: 6px; height: 6px; border-radius: 50%; margin: 0 6px 2px 0; background: var(--nu-green); }
.cct__quando i.pendente { background: var(--nu-amber-fill); }
.cct__fontes::first-letter { text-transform: uppercase; }
.cct__extra { margin: 0 -10px; border-radius: 10px; padding: 10px; }
.cct .selecionada { background: var(--nu-hn-painel); }
.cct__reconectar { display: inline-flex; align-items: center; min-height: 44px; color: var(--nu-blue-text); text-underline-offset: 3px; }
.cct__mais { display: flex; align-items: center; gap: 6px; min-height: 44px; margin-top: 12px; justify-content: center; width: 100%; border: 0; border-radius: 8px; background: var(--nu-hn-tinta); color: var(--nu-white); font: inherit; cursor: pointer; }
.cct__mais:disabled { opacity: .6; cursor: progress; }
.cct__aviso { margin: 8px 0; color: var(--nu-hn-cinza); font-size: 14px; }
.cct__aviso--erro { color: var(--nu-red-text); }
.cct :focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }
@media (max-width:600px) {
  .cct { margin-bottom: 0; width: 100%; border-radius: 20px 20px 0 0; }
  .cct__miolo { padding-bottom: calc(18px + env(safe-area-inset-bottom)); }
}
@media (max-width:360px) {
  .cct__conta { gap: 8px; }
  .cct__linha { font-size: 14px; }
  .cct__quando { font-size: 13px; }
}
@media (hover:hover) and (pointer:fine) {
  .cct__fechar:hover { background: var(--nu-hn-fio-2); }
  .cct__mais:hover { background: var(--nu-blue-text); }
}
@media (prefers-reduced-motion: no-preference) {
  .cct[open] { animation: nu-fade .22s var(--nu-ease-saida); }
}
</style>
