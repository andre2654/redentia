<script setup lang="ts">
import { assuntoDaVisita, PERGUNTAS_DA_CARTEIRA, limparPerguntas } from '~/utils/jornadaAportou'
import { linkDoWhatsapp } from '~/utils/converse'
import { medirNaVercel } from '~/utils/funilVercel'
import type { Retrato } from '~/utils/quizAssinatura'

defineProps<{ atualizacao: string | null }>()
const assinatura = useAssinatura()
const painel = useChatPainel()
const { variante, participando } = useTesteAportou('carteira')
const assunto = ref<Retrato | null>(null)
const concentracao = 'Como meus investimentos estão distribuídos e onde estou mais concentrado?'
const pergunta = computed(() => assunto.value ? PERGUNTAS_DA_CARTEIRA[assunto.value] : concentracao)
const disponivel = computed(() => assinatura.ent.value?.whatsapp_conversa === true)
const sugestao = computed(() => !participando.value || variante.value === 'sugestao')
const texto = computed(() => sugestao.value ? pergunta.value : '')
const link = computed(() => disponivel.value ? linkDoWhatsapp(undefined, texto.value) : null)
const saiu = ref(false)
const oculto = useState('carteira:pergunta-dispensada', () => false)
onMounted(() => {
  assunto.value = assuntoDaVisita() ?? null
  limparPerguntas()
})
function abrir() {
  saiu.value = true
  medirNaVercel('whatsapp_abrir', { origem: 'carteira', gesto: variante.value })
}
function continuar() {
  medirNaVercel('carteira_perguntar_site', { origem: 'carteira' })
  painel.preencher(texto.value)
}
</script>

<template>
  <section v-if="!oculto" class="cperg" aria-label="Pergunte sobre a carteira">
    <div class="cperg__texto">
      <p>Carteira conectada<span v-if="atualizacao"> · Consulta {{ atualizacao }}</span></p>
      <h2>{{ sugestao ? pergunta : 'Converse sobre seus investimentos' }}</h2>
      <span v-if="saiu" role="status">Sem resposta? Continue pelo site.</span>
      <span v-else-if="link">Use seu número cadastrado.</span>
    </div>
    <div class="cperg__acoes">
      <a v-if="link" :href="link" target="_blank" rel="noopener noreferrer" class="cperg__acao" @click="abrir">Perguntar no WhatsApp ↗</a>
      <button type="button" :class="{ cperg__acao: !link }" @click="continuar">Perguntar no site</button>
    </div>
    <button type="button" class="cperg__fechar" aria-label="Dispensar sugestão de conversa" @click="oculto = true">×</button>
  </section>
</template>

<style scoped>
.cperg { margin: 16px auto; width: min(1120px, calc(100% - var(--cmo-g, 16px) * 2)); box-sizing: border-box; display: flex; align-items: center; gap: 24px; position: relative; padding: 24px 56px 24px 28px; background: var(--nu-hn-painel); border-radius: 16px; color: var(--nu-hn-tinta); }
.cperg__texto { flex: 1; }
.cperg__texto p, .cperg__texto span { margin: 0; font-size: 14px; line-height: 1.4; color: var(--nu-hn-cinza-2); }
.cperg__texto h2 { margin: 9px 0; font: 300 clamp(25px, 2.4vw, 34px)/1.1 var(--nu-hn-serifa); text-wrap: balance; }
.cperg__acoes { display: grid; text-align: center; }
.cperg button, .cperg a { background: transparent; border: 0; color: inherit; cursor: pointer; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; font: 500 15px var(--nu-font); }
.cperg .cperg__acao { padding: 0 16px; background: var(--nu-hn-tinta); color: var(--nu-hn-branco); border-radius: 8px; text-decoration: none; }
.cperg__fechar { position: absolute; right: 4px; top: 4px; width: 44px; font-size: 23px !important; }
.cperg :focus-visible { outline: 3px solid var(--nu-hn-azul); outline-offset: 2px; }
@container doc (max-width: 680px) {
  .cperg { padding: 18px; flex-direction: column; align-items: stretch; gap: 14px; }
  .cperg__texto p { padding-right: 26px; }
}
@media(max-width:760px) {
  .cperg { padding: 18px; flex-direction: column; align-items: stretch; gap: 14px; }
  .cperg__texto p { padding-right: 26px; }
}
</style>
