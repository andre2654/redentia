/**
 * Auditoria #39: nas teses a régua de seções entra na hidratação (o estado do
 * useSectionRail muda só no cliente) e empurrava o <main> 45 px (CLS 0,04).
 * O layout reserva o lugar dela no HTML e no 1º render do cliente, só em
 * /tese/*; depois de montar, a reserva sai.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../app/layouts/default.vue', import.meta.url), 'utf8')

test('reserva só em /tese/<slug> e só até montar', () => {
  assert.match(src, /const hidratando = ref\(true\)\s*onMounted\(\(\) => \{ hidratando\.value = false \}\)/)
  const m = src.match(/const reservaRegua = computed\(\(\) => hidratando\.value && (\/.*\/)\.test\(route\.path\)\)/)
  assert.ok(m)
  const re = eval(m[1]!) as RegExp
  for (const p of ['/tese/bancos-brasileiros', '/tese/x/']) assert.ok(re.test(p), p)
  for (const p of ['/teses', '/tese', '/tese/a/b', '/asset/PETR4', '/']) assert.ok(!re.test(p), p)
})

test('a reserva fica no lugar da régua, com a altura dela (44 px + 1 px de linha), e não zera --nut-h', () => {
  assert.match(src, /<NuSectionRail v-if="railSections" \/>\s*<div v-else-if="reservaRegua" class="nu-regua-reserva" aria-hidden="true" \/>/)
  assert.match(src, /'nu-sem-regua': !mostrarMercado && !railSections && !reservaRegua/)
  assert.match(src, /\.nu-regua-reserva \{[^}]*height: 45px; box-sizing: border-box;[^}]*border-bottom: 1px solid var\(--nu-line-2\)/)
  const rail = readFileSync(new URL('../app/components/nu/NuSectionRail.vue', import.meta.url), 'utf8')
  assert.match(rail, /border-bottom: 1px solid var\(--nu-line-2\)/)
  assert.match(rail, /min-height: 44px/)
})
