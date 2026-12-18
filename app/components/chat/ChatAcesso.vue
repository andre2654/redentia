<script setup lang="ts">
// O campo continua nativo em ChatBarra. O painel e o seletor nascem na primeira
// intenção e ficam montados depois dela para manter a conversa e o rascunho.
import { CHAVE_POS_LOGIN } from '~/composables/useChatPainel'
import { lerPerguntaDoGate, pedidoDaQuery } from '~/utils/chat-painel'

const route = useRoute()
const { aberto } = useChatPainel()
const { isAuthenticated } = useAuthState()
const montar = ref(false)

function verificar() {
  if (montar.value) return
  if (aberto.value || pedidoDaQuery(route.path, route.query).abrir) {
    montar.value = true
    return
  }
  if (!isAuthenticated.value) return
  // Só espia o marcador. Apenas ChatPainel pode consumi-lo e autorizar um envio.
  try {
    montar.value = !!sessionStorage.getItem(CHAVE_POS_LOGIN) || !!lerPerguntaDoGate(localStorage, Date.now())
  } catch { /* sem armazenamento, o gesto explícito continua funcionando */ }
}

onMounted(verificar)
watch([aberto, isAuthenticated, () => route.fullPath], verificar)
</script>

<template>
  <template v-if="montar">
    <LazyChatPainel />
    <LazyChatSeletor />
  </template>
</template>
