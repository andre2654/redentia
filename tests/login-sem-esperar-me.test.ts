/**
 * Auditoria #106: o login esperava o GET /auth/me antes de navegar mesmo
 * quando a verificação (código por e-mail/WhatsApp, Google, Apple) já trazia o
 * usuário. A sessão guarda só id, nome e e-mail, montados igual dos dois
 * lados: com os três na resposta, navega sem esperar; faltando algum, espera.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { usuarioDaVerificacao } from '../app/utils/usuarioDaVerificacao.ts'

// o que o /auth/me põe na sessão (login.vue, ramo que espera)
const daMe = (u: { id: number; name: string | null; email: string | null }) => ({ id: u.id, name: u.name ?? '', email: u.email ?? undefined })

test('código por e-mail, por WhatsApp, Google e Apple com o usuário inteiro: a sessão é a mesma que o /auth/me montaria', () => {
  for (const u of [
    { id: 7, name: 'Ana', email: 'ana@x.com' }, // magic-link
    { id: 8, name: null, email: null }, // magic-pin de conta nova sem nome nem e-mail
    { id: 9, name: 'Bia', email: null }, // WhatsApp com nome
  ]) assert.deepEqual(usuarioDaVerificacao(u), daMe(u))
  // MagicPinVerifyResponse traz campos a mais (celular, role): ignorados, como o /auth/me ignora
  assert.deepEqual(usuarioDaVerificacao({ id: 7, name: 'Ana', email: 'a@x', celular: '1', role: 'user' } as never), { id: 7, name: 'Ana', email: 'a@x' })
})

test('verificação sem usuário ou incompleta: espera o /auth/me (nenhuma tela com usuário incompleto)', () => {
  assert.equal(usuarioDaVerificacao(undefined), null) // Google/Apple sem `user`
  assert.equal(usuarioDaVerificacao(null), null)
  assert.equal(usuarioDaVerificacao({ id: 7, name: 'Ana' }), null) // sem o campo e-mail
  assert.equal(usuarioDaVerificacao({ id: 7, email: 'a@x' }), null) // sem o campo nome
  assert.equal(usuarioDaVerificacao({ name: 'Ana', email: 'a@x' }), null) // sem id
  assert.equal(usuarioDaVerificacao({ id: 0, name: 'Ana', email: 'a@x' }), null)
  assert.equal(usuarioDaVerificacao({ id: 7, name: 3 as never, email: 'a@x' }), null)
})

test('login.vue: os quatro fluxos passam o usuário da resposta e o /auth/me fica só no ramo incompleto', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../app/pages/login.vue', import.meta.url), 'utf8')
  assert.equal((src.match(/await finishLogin\(r\.(token|access_token), r\.user\)/g) ?? []).length, 4)
  const f = src.slice(src.indexOf('async function finishLogin'))
  const corpo = f.slice(0, f.indexOf('\n}\n'))
  assert.ok(corpo.indexOf('if (pronto)') < corpo.indexOf("authFetch<MeResponse>('/auth/me')"))
})
