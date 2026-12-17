import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const ler = (nome: string) => readFileSync(new URL('../app/' + nome, import.meta.url), 'utf8')

test('verificação exige a conta e um gesto em separado do login e do checkout', () => {
  const tela = ler('pages/verificar-whatsapp.vue')
  const passagem = ler('composables/usePassagemWhatsapp.ts')
  assert.match(passagem, /location\.hash\.slice\(1\)/)
  assert.match(passagem, /history\.replaceState/)
  assert.match(passagem, /!isAuthenticated\.value/)
  assert.match(passagem, /\/login\?redirect=' \+ destino/)
  assert.match(tela, /usePassagemWhatsapp\('\/verificar-whatsapp'\)/)
  assert.match(tela, /@click="confirmar"/)
  assert.match(tela, /function confirmar\(\)/)
  assert.ok(tela.indexOf('/api/backend/me/verificar-whatsapp') > tela.indexOf('function confirmar()'))
  assert.doesNotMatch(tela, /billing|assinatura\.comecar/)
  assert.match(ler('pages/login.vue'), /prefillEmail \|\| confirmarWhatsApp \? 'email'/)
  assert.match(ler('pages/checkout-whatsapp.vue'), /<WhatsappPassagem/)
})

test('a confirmação permite Google e e-mail, sem opção de trocar para o PIN do WhatsApp', () => {
  const login = ler('components/login/LoginMinimo.vue')
  assert.match(login, /const temMarcas = !!\(useGoogleAuth\(\).clientId/)
  assert.match(login, /<div v-if="temMarcas"[^>]*>\s*<span>ou<\/span>\s*<LoginGoogleButton[^>]*@credential="p.onGoogleCredential"/)
  assert.match(login, /<LoginCanais v-else-if="!p\.confirmarWhatsApp"[^>]*@update:model-value="trocarCanal"/)
  assert.match(ler('pages/login.vue'), /function toggleMethod\(\) \{\s*if \(confirmarWhatsApp\) return/)
})
