<script setup lang="ts">
import { TEXTO_ACEITE_WHATSAPP, VERSAO_ACEITE_WHATSAPP } from '~/utils/assinatura'
import { linkDoWhatsapp } from '~/utils/converse'

const { token } = useAuthState()
const { load } = useMeCliente()
const visivel = ref(false)
const link = linkDoWhatsapp(undefined, 'Quero receber avisos de pagamentos e novidades da minha carteira pelo WhatsApp.')
watch(token, async (atual) => {
  visivel.value = false
  if (!atual) return
  const conta = (await load())?.user
  const aviso = conta?.whatsapp_aviso
  if (!conta || token.value !== atual || aviso?.versao !== VERSAO_ACEITE_WHATSAPP || aviso.texto !== TEXTO_ACEITE_WHATSAPP) return
  const chave = 'aviso:' + aviso.versao + ':' + conta.id
  try {
    if (localStorage.getItem(chave)) return
    localStorage.setItem(chave, '1')
  } catch { /* armazenamento indisponível */ }
  visivel.value = true
}, { immediate: true })
</script>

<template>
  <aside v-if="visivel" class="aviso-wa" aria-label="Avisos pelo WhatsApp">
    <p>{{ TEXTO_ACEITE_WHATSAPP }}</p>
    <a :href="link || undefined" target="_blank" rel="noopener noreferrer" @click="visivel = false">Pedir pelo WhatsApp</a>
    <button type="button" @click="visivel = false">Agora não</button>
  </aside>
</template>

<style scoped>
.aviso-wa { position: fixed; z-index: 50; bottom: calc(16px + env(safe-area-inset-bottom)); right: 16px; width: min(350px, calc(100vw - 32px)); box-sizing: border-box; padding: 16px; background: white; color: #121b33; box-shadow: 0 4px 28px #14264324; border: 1px solid #dae0ed; border-radius: 18px; font-size: 14px; line-height: 1.45; }
.aviso-wa p { margin: 0 0 8px; }
.aviso-wa a { color: #164cc7; font-weight: 600; }
.aviso-wa button { margin-left: 16px; padding: 8px 0; border: 0; background: none; color: inherit; cursor: pointer; font: inherit; }
</style>
