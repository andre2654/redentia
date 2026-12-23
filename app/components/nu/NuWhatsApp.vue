<script setup lang="ts">
import type { ShallowRef } from 'vue'
import { conversasCalculadoras, type TemaCalculadora } from '~/utils/conversasCalculadoras'
import { linkDoWhatsapp, WHATSAPP_DA_APORTOU } from '~/utils/converse'
import { lembrarAssunto, PERGUNTAS_DA_CARTEIRA } from '~/utils/jornadaAportou'
import { medirNaVercel } from '~/utils/funilVercel'

const props = defineProps<{ ranking?: ReturnType<typeof conversaRanking>; faixa?: boolean; calculadora?: TemaCalculadora; papeis?: string; aporte?: ReturnType<typeof aporteCarteira> }>()
const emit = defineEmits<{ abrir: [] }>()
const route = useRoute()
const assinatura = useAssinatura()
const sim = computed(() => props.ranking ?? (props.calculadora && conversasCalculadoras[props.calculadora]))
const cena = computed(() => sim.value ?? props.aporte)
const assunto = computed(() => {
  if (sim.value) return sim.value.tema === 'risco' ? 'queda' as const : sim.value.tema
  if (/dividend|provento|fiis|jcp/.test(route.path)) return 'proventos' as const
  if (/preco-teto|asset|noticias|teses|acoes/.test(route.path)) return 'queda' as const
  return 'indo' as const
})
const tema = computed(() => assunto.value === 'queda' ? 'risco' : assunto.value)
const chamada = {
  queda: 'Quanto uma queda na Vale afeta a carteira?',
  proventos: 'Quanto falta receber este mês?',
  indo: 'Minha carteira superou a bolsa?',
}
const pergunta = computed(() => cena.value?.chamada ?? chamada[assunto.value])
const acao = computed(() => props.ranking ? 'Ver conversa' : cena.value ? 'Ver exemplo' : 'Ver conversa no WhatsApp')
const origem = computed(() => props.ranking ? route.path.slice(1).replace('/', '-') : props.faixa ? 'faixa-' + (route.path.split('/')[1] || 'inicio') : 'topo')
const dialogo = ref<HTMLDialogElement>()
const aberto = ref(false)
const { estado, consultar, whatsapp, aporteDisponivel, linkCalculadora, linkRanking } = usePreviaWhatsApp(assunto)
const habilitado = computed(() => assinatura.ent.value?.whatsapp_conversa === true)
// O exemplo é a carteira de alguém: quem ainda não assina lê o que a resposta com os números dele pede.
// As páginas de preço teto não mudam de texto agora.
const avisaAssinatura = computed(() => !habilitado.value && !route.path.startsWith('/calculadora/preco-teto'))
const gesto = computed(() => props.ranking ? props.ranking.canal : props.calculadora ? 'calc-' + props.calculadora : props.aporte ? 'aporte-carteira' : assunto.value)
// O canal só fornece o rascunho. O contato já está disponível no primeiro toque.
const contato = computed(() => props.ranking
  ? linkDoWhatsapp(undefined, props.ranking.contato) ?? undefined
  : voltarAoWhatsapp(WHATSAPP_DA_APORTOU))
const { abertura } = useAssuntoCarteira()
const linkContextual = computed(() => {
  if (habilitado.value) {
    if (!props.faixa && route.path === '/carteira' && abertura.value) return linkDoWhatsapp(undefined, abertura.value.whatsapp)
    const foco = props.papeis ? ' Se houver dados, destaque ' + props.papeis + '.' : ''
    return linkDoWhatsapp(undefined, (cena.value?.pessoal ?? PERGUNTAS_DA_CARTEIRA[tema.value]) + foco)
  }
  if (props.ranking) return linkRanking(props.ranking.canal)
  if (props.calculadora) return linkCalculadora(props.calculadora)
  if (props.aporte) return aporteDisponivel.value ? linkDoWhatsapp(undefined, props.aporte.exemplo) : null
  return estado.value === 'pronto' ? whatsapp.value : null
})
const destino = computed(() => linkContextual.value ? (habilitado.value ? 'carteira' : 'exemplo') : 'contato')
const convite = ref<HTMLButtonElement>()
// Uma visualização por convite na página, quando ao menos metade da faixa
// ficou visível. O texto de busca e o conteúdo da mensagem nunca são medidos.
const vistos = new Set<string>()
watch([convite, gesto], ([botao, canal], _, limpar) => {
  if (!botao || !props.ranking || !props.faixa || !window.IntersectionObserver || vistos.has(canal)) return
  const observador = new IntersectionObserver(([entrada]) => {
    if (!entrada || entrada.intersectionRatio < 0.5 || vistos.has(canal)) return
    if (medirNaVercel('whatsapp_convite_visto', { origem: origem.value, gesto: canal })) vistos.add(canal)
    observador.disconnect()
  }, { threshold: 0.5 })
  observador.observe(botao)
  limpar(() => observador.disconnect())
}, { flush: 'post' })

const conversa = inject<ShallowRef<(() => Promise<void>) | null> | null>('conversaDaCalculadora', null)
const { isAuthenticated } = useAuthState()
onMounted(() => {
  if (conversa && props.faixa && cena.value) conversa.value = abrir
})
onBeforeUnmount(() => {
  if (conversa?.value === abrir) conversa.value = null
})

async function abrir(): Promise<void> {
  emit('abrir')
  if (!props.faixa && conversa?.value) return conversa.value()
  aberto.value = true
  await nextTick()
  dialogo.value?.showModal()
  medirNaVercel('whatsapp_exemplo', { origem: origem.value, gesto: gesto.value })
  if (isAuthenticated.value && !assinatura.carregado.value) await assinatura.carregar()
  if (!habilitado.value && aberto.value) void consultar()
}
function registrar() {
  lembrarAssunto(assunto.value)
  medirNaVercel('whatsapp_abrir', { origem: origem.value, gesto: gesto.value })
  if (props.ranking && !linkContextual.value) medirNaVercel('whatsapp_contato_direto', { origem: origem.value, gesto: gesto.value })
}
watch(() => route.fullPath, () => dialogo.value?.close())
</script>

<template>
  <button ref="convite" type="button" class="nwa" :data-acao-whatsapp="faixa ? '' : undefined" :class="[faixa ? 'nwa--faixa' : 'nwa--topo', { 'nwa--aporte': cena, 'nwa--ranking': ranking }]"
    aria-haspopup="dialog" :aria-label="faixa ? undefined : 'Aportou no WhatsApp'" title="Aportou no WhatsApp" @click="abrir">
    <template v-if="faixa">
      <ChatFigurinha :chave="sim?.tema === 'proventos' ? 'caiu_na_conta' : cena ? 'pensando' : 'de_olho'" breve :tamanho="72" aria-hidden="true" />
      <span class="nwa__pergunta">
        {{ pergunta }}
        <span v-if="cena" class="nwa__beneficio">{{ sim?.beneficio ?? 'Veja o peso da ação antes e depois, somando seus bancos conectados.' }}</span>
      </span>
    </template>
    <span :class="cena ? 'nwa__canal' : 'nwa__acao'">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21.5 12a9.5 9.5 0 0 1-14 8.4L2 22l1.5-5.4A9.5 9.5 0 1 1 21.5 12Z"/>
        <path fill="currentColor" stroke="none" d="M8.3 6.8c.6-.1.9 0 1.1.5l1 2.2c.2.5-.2.9-.9 1.6.8 1.6 2 2.6 3.6 3.3l1-1.2c.2-.3.5-.3.9-.2l2.1 1c.5.2.5.6.4 1.1-.2 1.5-1.8 2.4-3.6 1.9-3.1-.8-6.1-3.5-7-6.4-.6-1.6.1-3.3 1.4-3.8Z"/>
      </svg>
      <span v-if="cena"><span class="nwa__marca">Aportou no </span>WhatsApp</span>
      <span v-else>{{ faixa ? acao : 'WhatsApp' }}</span>
      <HomeNovaSeta v-if="faixa && !cena" />
    </span>
    <span v-if="cena" class="nwa__acao">
      {{ acao }}
      <HomeNovaSeta />
    </span>
  </button>
  <Teleport v-if="aberto" to="body">
    <dialog ref="dialogo" class="nwa-modal" aria-label="Aportou no WhatsApp" @close="aberto = false" @click.self="dialogo?.close()">
      <div class="nwa-modal__corpo">
        <div class="nwa-modal__topo">
          <h2>{{ sim?.titulo ?? (aporte ? 'Impacto do aporte' : 'No WhatsApp') }}</h2>
          <button type="button" aria-label="Fechar" @click="dialogo?.close()">×</button>
        </div>
        <ConversaAportou :assunto="aporte ? 'risco' : assunto" :exemplo="cena" compacta />
        <p v-if="avisaAssinatura" class="nwa-modal__nota">A resposta com os seus investimentos faz parte da assinatura.</p>
        <a class="nwa-modal__abrir" :href="linkContextual ?? contato" :data-destino="destino" target="_blank" rel="noopener noreferrer" @click="registrar">
          Abrir WhatsApp <HomeNovaSeta />
        </a>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.nwa { font: 550 15px var(--nu-font); padding: 0; border: 0; cursor: pointer; }
.nwa--topo { display: grid; place-items: center; flex: none; width: 44px; height: 44px; background: transparent; color: var(--nu-green-text); border-radius: 8px; }
.nwa--topo:hover { background: var(--nu-green-bg); }
.nwa__acao { display: inline-flex; align-items: center; justify-content: center; gap: 8px; white-space: nowrap; }
.nwa--topo .nwa__acao span { display: none; }
@container topo (min-width: 1370px) {
  .nwa--topo { width: auto; padding-inline: 10px; }
  .nwa--topo .nwa__acao span { display: inline; }
}
.nwa--faixa {
  width: 100%; display: flex; align-items: center; gap: 20px; padding: 14px clamp(20px, 3vw, 42px);
  text-align: left; background: var(--nu-hn-noite); color: var(--nu-white); border-radius: 16px;
}
.nwa__pergunta { flex: 1; font: 300 clamp(25px, 2.55vw, 36px)/1.08 var(--nu-hn-serifa); letter-spacing: -.02em; text-wrap: balance; }
.nwa--faixa .nwa__acao { color: var(--nu-hn-tinta); background: var(--nu-white); padding: 0 16px; min-height: 44px; border-radius: 7px; }
.nwa--faixa .nwa__acao svg:first-child:not(:only-child) { color: var(--nu-green-text); }
.nwa--faixa:hover .nwa__acao { background: var(--nu-hn-mensagem); }
.nwa:focus-visible, .nwa-modal :focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.nwa-modal { border: 0; padding: 0; border-radius: 20px; width: min(440px, calc(100vw - 24px)); max-height: 90dvh; background: var(--nu-hn-papel); color: var(--nu-hn-tinta); font: 400 16px var(--nu-font); }
:global(html:has(.nwa-modal[open])) { overflow: hidden; }
.nwa-modal::backdrop { background: var(--nu-navy-55); }
.nwa-modal__corpo { padding: 16px 20px 20px; }
.nwa-modal__topo { display: flex; gap:12px; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.nwa-modal__topo button { flex: none; }
.nwa-modal__topo h2 { margin: 0; font: 300 clamp(25px, 7vw, 32px)/1.1 var(--nu-hn-serifa); text-wrap:balance; }
.nwa-modal__topo button { cursor: pointer; width: 44px; height: 44px; border-radius: 50%; color: inherit; background: var(--nu-white); border: 1px solid var(--nu-hn-fio); font-size: 24px; }
.nwa-modal__nota { margin: 12px 0 0; color: var(--nu-hn-cinza); font-size: 14px; line-height: 1.4; text-align: center; text-wrap: balance; }
.nwa-modal__abrir { position:sticky; bottom:0; box-shadow:0 12px 0 12px var(--nu-hn-papel); gap: 10px; font-weight: 600; display: flex; align-items: center; justify-content: center; min-height: 46px; text-decoration: none; font-size: 15px; text-align: center; margin-top: 16px; background: var(--nu-hn-tinta); color: var(--nu-white); border-radius: 8px; padding: 8px; }
@media (max-width: 700px) {
  .nwa--faixa { display: grid; grid-template-columns: 1fr 60px; padding: 18px 18px 10px; gap: 4px 10px; }
  .nwa--faixa :deep(.cfg) { grid-column: 2; grid-row: 1/3; width: 60px; }
  .nwa--faixa .nwa__acao { justify-self: start; background: transparent; padding: 0; color: var(--nu-white); font-size: 14px; }
  .nwa--faixa:hover .nwa__acao { background: transparent; }
  .nwa--faixa .nwa__acao svg:first-child:not(:only-child) { color: var(--nu-green-soft); }
}
.nwa--aporte {
  display: grid; grid-template-columns: 72px minmax(0, 1fr) auto; grid-template-rows: auto auto;
  gap: 8px 22px; align-items: center; padding: 22px clamp(22px, 3vw, 38px) 24px;
}
.nwa--aporte :deep(.cfg) { grid-area: 1 / 1 / 3 / 2; }
.nwa__canal { grid-area: 1 / 2; display: inline-flex; align-items: center; gap: 6px; font-size: 14px; }
.nwa__canal svg { color: var(--nu-green-soft); width: 18px; height: 18px; }
.nwa--aporte .nwa__pergunta { grid-area: 2 / 2; font-size: clamp(27px, 2.55vw, 36px); text-wrap: pretty; }
.nwa__beneficio { display: block; margin-top: 6px; font: 400 16px/1.4 var(--nu-font); letter-spacing: 0; color: var(--nu-white-85); }
.nwa--aporte .nwa__acao { grid-area: 1 / 3 / 3 / 4; }
.nwa--aporte .nwa__acao svg { transition: transform .18s ease-out; }
@media (prefers-reduced-motion: no-preference) {
  .nwa--aporte:is(:hover, :focus-visible) .nwa__acao svg { transform: translateX(3px); }
}
@media (max-width: 820px) {
  .nwa--aporte { grid-template-columns: minmax(0, 1fr) 58px; grid-template-rows: auto auto auto; padding: 17px 18px; gap: 9px 8px; }
  .nwa--aporte :deep(.cfg) { grid-area: 1 / 2 / 3 / 3; align-self: start; width: 58px; }
  .nwa__canal { grid-area: 1 / 1; font-size: 13px; }
  .nwa--aporte .nwa__pergunta { grid-area: 2 / 1; font-size: 26px; text-wrap: balance; }
  .nwa__beneficio { text-wrap: pretty; margin-right: -66px; font-size: 14px; }
  .nwa--aporte .nwa__acao { grid-area: 3 / 1 / 4 / 3; justify-self: start; padding-inline: 15px; margin-top: 3px; font-size: 14px; }
  .nwa--aporte .nwa__acao, .nwa--aporte:hover .nwa__acao { background: var(--nu-white); color: var(--nu-hn-tinta); }
}
@media (min-width: 821px) and (max-height: 820px) {
  .nwa--aporte { padding-block: 15px; gap: 5px 18px; }
  .nwa--aporte .nwa__pergunta { font-size: 30px; }
}
@media (max-width: 480px) and (max-height: 790px) {
  .nwa--aporte { padding-block: 13px; row-gap: 6px; }
  .nwa--aporte .nwa__pergunta { font-size: 24px; }
}
/* A faixa inteira abre a prévia. Em telas estreitas, o convite vem
   primeiro para continuar acessível acima do campo flutuante. */
@media(max-width:820px) {
  .nwa--ranking { grid-template-rows:auto auto; padding:12px 16px 16px; }
  .nwa--ranking .nwa__canal { grid-area:1 / 1 / 2 / 3; justify-self:start; }
  .nwa--ranking .nwa__acao { grid-area:1 / 1 / 2 / 3; justify-self:end; padding:0 11px; margin:0; gap:6px; min-height:44px; }
  .nwa--ranking :deep(.cfg) { grid-area:2 / 2; }
}
@media(max-width:365px) {
  .nwa--ranking .nwa__marca { display:none; }
}
</style>
