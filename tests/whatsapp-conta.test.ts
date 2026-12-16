import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const ler = (nome: string) => readFileSync(new URL('../app/' + nome, import.meta.url), 'utf8')

test('verificação exige a conta e um gesto em separado do login e do checkout', () => {
  const tela = ler('pages/verificar-whatsapp.vue')
  assert.match(tela, /location\.hash\.slice\(1\)/)
  assert.match(tela, /history\.replaceState/)
  assert.match(tela, /!isAuthenticated\.value/)
  assert.match(tela, /\/login\?redirect=\/verificar-whatsapp/)
  assert.match(tela, /@click="confirmar"/)
  assert.ok(tela.indexOf('/api/backend/me/verificar-whatsapp') > tela.indexOf('async function confirmar()'))
  assert.doesNotMatch(tela, /billing|assinatura\.comecar/)
  assert.match(ler('pages/login.vue'), /prefillEmail \|\| confirmarWhatsApp \? 'email'/)
  assert.match(ler('pages/checkout-whatsapp.vue'), /<WhatsappPassagem/)
})

test('home respeita a chave pública e o controle da API', () => {
  const home = ler('components/home/HomeHeroVisitante.vue')
  assert.match(home, /public\.conferirWhatsapp/)
  assert.match(home, /config\.conferir_whatsapp === true/)
  assert.match(home, /<template v-if="conferirWhatsapp">[^]*?Conferir no WhatsApp[^]*?<\/template>/)
  assert.match(home, /<NuxtLink v-else [^>]*to="\/carteira"/)
})
