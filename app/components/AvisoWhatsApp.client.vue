<script setup lang="ts">
import { TEXTO_ACEITE_WHATSAPP, VERSAO_ACEITE_WHATSAPP } from '~/utils/assinatura'
import { linkDoWhatsapp } from '~/utils/converse'

const { token } = useAuthState()
const { load } = useMeCliente()
const visivel = ref(false)
const link = linkDoWhatsapp(undefined, 'Quero receber avisos de pagamentos e novidades da minha carteira pelo WhatsApp.')
watch(token, async (atual) => {
  visivel.value = false
  if (!atual || !link) return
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
    <a :href="link || undefined" target="_blank" rel="noopener noreferrer" @click="visivel = false">Pedir avisos</a>
    <button type="button" @click="visivel = false">Agora não</button>
  </aside>
</template>

<style scoped>
.aviso-wa { padding:12px clamp(22px,5vw,80px); display:flex; flex-wrap:wrap; align-items:center; gap:4px 20px; background:var(--nu-blue-bg); color:var(--nu-hn-tinta); font:400 15px/1.45 var(--nu-font); }
.aviso-wa p { flex:1 1 480px; margin:0; }
.aviso-wa a, .aviso-wa button { display:inline-flex; align-items:center; min-height:44px; background:none; border:0; padding:0; cursor:pointer; font:inherit; color:inherit; }
.aviso-wa a { font-weight:600; color:var(--nu-blue-text); text-underline-offset:3px; }
@media (max-width:600px) { .aviso-wa { padding-block:14px 4px; } }
</style>
