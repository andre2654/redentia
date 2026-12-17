/**
 * Chat: a bolha em blocos (auditoria 17/12/2026, N13). Os blocos juntos são exatamente o HTML que a
 * bolha inteira daria; no streaming, só o último bloco muda de um quadro para o outro.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { escapeHtml } from '../app/utils/format.ts'

;(globalThis as Record<string, unknown>).escapeHtml = escapeHtml
const { chatMarkdown } = await import('../app/utils/markdown.ts')
const { marcasDeFonte } = await import('../app/utils/chat-ativos.ts')
const { agendarPalavras, blocosRevelados, contarPalavras, envolverPalavras } = await import('../app/utils/revelar-palavras.ts')

const html = (t: string) => marcasDeFonte(chatMarkdown(t))

const RESPOSTAS = [
  'A **PETR4** pagou R$ 1,20 por ação [1].\n\nO *dividend yield* ficou em 12%.\n\n- item um\n- item `dois`\n\n1. primeiro\n2) segundo',
  '# Título\nlinha um\nlinha dois [2]\n\n\n\n| Ativo | DY |\n|---|---|\n| ITUB4 | 8% |\n\nVeja [o site](https://aportou.com.br).',
  'só um bloco, sem linha em branco',
  '\r\n\r\nbloco com CRLF\r\n\r\n<script>alert(1)</script> & "aspas"\n\n   \n\nfim',
]

test('os blocos juntos são o mesmo HTML da bolha inteira, em todo prefixo do streaming', () => {
  let casos = 0
  for (const r of RESPOSTAS) {
    for (let fim = 0; fim <= r.length; fim++) {
      const texto = r.slice(0, fim)
      const base = html(texto)
      const agenda = agendarPalavras([], contarPalavras(base), 1000)
      for (const agora of [1000, 1100, 5000]) {
        const inteiro = envolverPalavras(base, agenda, agora)
        assert.equal(blocosRevelados(texto, html, agenda, agora).join(''), inteiro, JSON.stringify(texto))
        casos++
      }
    }
  }
  assert.ok(casos > 500)
})

test('no streaming, os blocos que terminaram de surgir não mudam; só o último', () => {
  const r = RESPOSTAS[0]!
  const meio = r.indexOf('- item')
  const a = r.slice(0, meio + 3)
  const b = r.slice(0, meio + 9)
  const agendaA = agendarPalavras([], contarPalavras(html(a)), 0)
  const agendaB = agendarPalavras(agendaA, contarPalavras(html(b)), 100)
  const blocosA = blocosRevelados(a, html, agendaA, 10_000)
  const blocosB = blocosRevelados(b, html, agendaB, 10_000)
  assert.equal(blocosA.length, blocosB.length)
  assert.deepEqual(blocosA.slice(0, -1), blocosB.slice(0, -1))
  assert.notEqual(blocosA.at(-1), blocosB.at(-1))
})

test('a bolha troca no DOM só os blocos cujo HTML mudou, e o SSR sai com o HTML inteiro', () => {
  const src = readFileSync(new URL('../app/components/chat/ChatMensagem.vue', import.meta.url), 'utf8')
  assert.match(src, /getSSRProps: \(b: \{ value: string\[\] \}\) => \(\{ innerHTML: b\.value\.join\(''\) \}\)/)
  assert.match(src, /while \(i < blocos\.length && i < antes\.length && antes\[i\]!\.html === blocos\[i\]\) i\+\+/)
  assert.match(src, /<div v-if="it\.html\?\.length" v-blocos="it\.html" class="cms__corpo" \/>/)
})
