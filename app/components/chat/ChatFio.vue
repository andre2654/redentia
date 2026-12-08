<script setup lang="ts">
// O fio da conversa (X1Chat, 07/12/2026): o mesmo no painel e na tela cheia,
// porque é uma conversa só em dois tamanhos. O selo de quando começou ("Hoje,
// 10h42") no alto, as mensagens (ChatMensagem: bolhas curtas, peças, cartão do
// ativo, carrossel, figurinha, botões de resposta) e, enquanto a resposta não
// chega, o "digitando" do quadro: o balão branco com os três pontos e, ao
// lado, o que a Aportou está fazendo ("Buscando os dados").
// Reabrindo uma conversa do histórico, esqueleto com a forma das bolhas.
// Quem manda a pergunta é quem usa o fio (o painel e a página): o fio só emite.
import type { NuChatMsg } from '~/composables/useNuChat'
import { temFormaParaDesenhar } from '~/types/chat-pecas'

defineProps<{
  /** "Hoje, 10h42": o selo do alto; vazio, sem selo */
  selo?: string
  /** a volta do login quando a sessão expira */
  loginHref: string
}>()
const emit = defineEmits<{ (e: 'followup', t: string): void; (e: 'escolher', m: NuChatMsg, t: string): void; (e: 'tentar', m: NuChatMsg): void }>()

const { messages, streaming, thinking, loadingSessionId } = useNuChat()

// a resposta só de reação (sem texto, sem peça) não desenha balão: a reação aparece na bolha da pessoa
const visiveis = computed(() => messages.value.filter((m) => m.role === 'user' || m.content !== '' || m.error || temFormaParaDesenhar(m) || !!m.cartoesDeAtivo || !!m.figurinha))
const ultimaIaId = computed(() => {
  for (let i = messages.value.length - 1; i >= 0; i--) if (messages.value[i]!.role === 'assistant') return messages.value[i]!.id
  return null
})
const ultima = computed(() => messages.value[messages.value.length - 1])
/** pensando sem nada na tela ainda: o "digitando" com o avatar */
const pensandoVazio = computed(() => thinking.value && !!ultima.value && ultima.value.role === 'assistant' && ultima.value.content === ''
  && !temFormaParaDesenhar(ultima.value) && !ultima.value.cartoesDeAtivo)
/** uma ferramenta rodando no meio da resposta: o "digitando" alinhado às bolhas */
const pensandoMeio = computed(() => thinking.value && !pensandoVazio.value)
/** o que a Aportou está fazendo, ao lado dos três pontos */
const estado = computed(() => (pensandoVazio.value ? 'Pensando' : pensandoMeio.value ? 'Buscando os dados' : ''))
</script>

<template>
  <!-- role=log + aria-live: o leitor de tela lê a resposta enquanto chega -->
  <div class="cfi" role="log" aria-live="polite" aria-relevant="additions text">
    <p v-if="selo" class="cfi__selo"><span>{{ selo }}</span></p>
    <div v-if="loadingSessionId && !messages.length" class="cfi__sk" aria-hidden="true">
      <NuSkeleton variant="line" height="46px" width="62%" radius="20px 20px 5px 20px" class="cfi__sk-eu" />
      <div class="cfi__sk-ia">
        <NuSkeleton variant="circle" width="30px" height="30px" />
        <div class="cfi__sk-balao"><NuSkeleton variant="text" :lines="3" last-width="48%" /></div>
      </div>
      <div class="cfi__sk-ia cfi__sk-ia--segue">
        <span class="cfi__vao" />
        <NuSkeleton variant="line" height="220px" width="min(440px, 100%)" radius="22px" />
      </div>
    </div>
    <ChatMensagem
      v-for="m in visiveis" :key="m.id" :msg="m"
      :ao-vivo="streaming && m.id === ultimaIaId"
      :mostrar-followups="m.id === ultimaIaId && !streaming"
      :escolhas-ativas="m.id === ultimaIaId && !streaming"
      :login-href="loginHref"
      @followup="emit('followup', $event)"
      @escolher="emit('escolher', m, $event)"
      @tentar="emit('tentar', m)"
    />
    <!-- respondendo: o "digitando" do quadro (o balão branco e os três pontos) -->
    <div
      v-if="estado" class="cfi__digitando" :class="{ 'cfi__digitando--meio': pensandoMeio }" role="status"
      :aria-label="pensandoVazio ? 'A Aportou está escrevendo' : 'A Aportou está buscando os dados'"
    >
      <span v-if="pensandoVazio" class="cfi__avatar" aria-hidden="true"><MarcaCorte :largura="16" cor="var(--nu-blue-on-dark)" /></span>
      <span class="cfi__pontos" aria-hidden="true"><i /><i /><i /></span>
      <span class="cfi__fazendo" aria-hidden="true">{{ estado }}</span>
    </div>
  </div>
</template>

<style scoped>
.cfi { display: flex; flex-direction: column; }
/* o selo do alto: "Hoje, 10h42", na pílula areia */
.cfi__selo { display: flex; justify-content: center; margin: 6px 0 2px; }
.cfi__selo span {
  padding: 4px 12px; border-radius: var(--nu-r-pill); background: var(--nu-lateral-kbd);
  color: var(--nu-gray); font-size: 12.5px; font-weight: var(--nu-w-medio); line-height: 1.4;
}
.cfi__sk { display: flex; flex-direction: column; gap: 14px; padding-top: 22px; }
.cfi__sk-eu { align-self: flex-end; }
.cfi__sk-ia { display: flex; align-items: flex-start; gap: 10px; }
.cfi__sk-ia--segue { margin-top: -8px; }
.cfi__vao { flex: none; width: 30px; }
.cfi__sk-balao { flex: 0 1 420px; min-width: 0; padding: 14px 16px; border-radius: 5px 20px 20px 20px; background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-line-2); }

/* o "digitando": o avatar, o balão branco com os três pontos e o que está fazendo */
.cfi__digitando { display: flex; align-items: center; gap: 10px; margin: 2px 0 24px; animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }
.cfi__digitando--meio { margin-top: -4px; padding-left: 40px; }
.cfi__avatar { flex: none; width: 30px; height: 30px; border-radius: 50%; background: var(--nu-ink); display: grid; place-items: center; }
.cfi__pontos {
  display: flex; align-items: center; gap: 5px; height: 44px; padding: 0 16px; border-radius: 5px 20px 20px 20px;
  background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-line-2);
}
.cfi__pontos i { display: block; width: 7px; height: 7px; border-radius: 50%; background: var(--nu-placeholder); animation: cfi-ponto 1.2s ease-in-out infinite; }
.cfi__pontos i:nth-child(2) { animation-delay: .18s; }
.cfi__pontos i:nth-child(3) { animation-delay: .36s; }
@keyframes cfi-ponto { 0%, 70%, 100% { opacity: .28; transform: none; } 35% { opacity: 1; transform: translateY(-3px); } }
/* o texto solto sobre os rabiscos ganha base lisa */
.cfi__fazendo { padding: 3px 10px; border-radius: var(--nu-r-pill); background: var(--nu-page); color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-medio); white-space: nowrap; }

@media (max-width: 760px) {
  .cfi__avatar { width: 26px; height: 26px; }
  .cfi__vao { width: 26px; }
  .cfi__digitando--meio { padding-left: 34px; }
}
@media (prefers-reduced-motion: reduce) {
  .cfi__pontos i { animation: none; opacity: .6; }
}
</style>
