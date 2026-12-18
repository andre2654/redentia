/** /teses: só a primeira capa sai eager + fetchpriority=high (auditoria 17/12/2026, #41). */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('primeira capa eager e prioridade alta; as outras continuam lazy', () => {
  const src = readFileSync(new URL('../app/components/teses/TesesGrade.vue', import.meta.url), 'utf8')
  assert.match(src, /v-for="\(t, n\) in visiveis"/)
  assert.match(src, /:loading="n === 0 \? 'eager' : 'lazy'" :fetchpriority="n === 0 \? 'high' : undefined"/)
})
