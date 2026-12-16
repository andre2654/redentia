<script setup lang="ts">
import { linkDoWhatsapp } from '~/utils/converse'

definePageMeta({ layout: false })
useHead({ title: 'Confirmar WhatsApp', meta: [{ name: 'robots', content: 'noindex,nofollow' }, { name: 'referrer', content: 'no-referrer' }] })
const { token, isAuthenticated } = useAuthState()
const chave = 'confirmacao-numero-whatsapp'
const estado = ref<'abrindo' | 'pronto' | 'validando' | 'feito' | 'erro'>('abrindo')
const conteudo = {
  abrindo: ['Só um instante', 'Conferindo sua sessão na Aportou.'],
  pronto: ['É o seu WhatsApp?', 'Confirme apenas se você pediu este link no seu WhatsApp. A conversa nesse número terá acesso aos dados da sua carteira.'],
  validando: ['Confirmando seu número', 'Aguarde um instante.'],
  feito: ['Número confirmado', 'Agora você pode consultar sua carteira na conversa. Suas preferências de avisos continuam iguais.'],
  erro: ['Não foi possível confirmar', 'O link pode ter vencido ou pertencer a outra conta. Peça um novo link no WhatsApp e entre com a conta correta.'],
} as const
let id = ''
onMounted(async () => {
  const fragmento = location.hash.slice(1)
  history.replaceState(history.state, '', location.pathname)
  try {
    id = fragmento || sessionStorage.getItem(chave) || ''
    sessionStorage.removeItem(chave)
    if (!/^[a-zA-Z0-9]{48}$/.test(id)) { estado.value = 'erro'; return }
    if (!isAuthenticated.value) {
      sessionStorage.setItem(chave, id)
      return navigateTo('/login?redirect=/verificar-whatsapp', { replace: true })
    }
    estado.value = 'pronto'
  } catch { estado.value = 'erro' }
})
async function confirmar() {
  if (estado.value !== 'pronto' || !token.value) return
  estado.value = 'validando'
  try {
    await $fetch('/api/backend/me/verificar-whatsapp', { method: 'POST', headers: { Authorization: 'Bearer ' + token.value }, body: { id } })
    estado.value = 'feito'
  } catch { estado.value = 'erro' }
  finally { id = '' }
}
</script>

<template>
  <WhatsappPassagem :titulo="conteudo[estado][0]" :texto="conteudo[estado][1]" :ocupado="estado === 'abrindo' || estado === 'validando'">
    <button v-if="estado === 'pronto'" type="button" @click="confirmar">Confirmar meu número</button>
    <a v-else-if="estado === 'feito' || estado === 'erro'" :href="linkDoWhatsapp(undefined, 'Quero saber como está minha carteira.') || undefined">Voltar ao WhatsApp</a>
  </WhatsappPassagem>
</template>
