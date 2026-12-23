/**
 * "Atualizado em 08 de dezembro" sai do servidor (UTC) e é refeito na tela (São Paulo).
 * A data da edição é só o dia: sem `timeZone: 'UTC'`, meia-noite de UTC vira o dia
 * anterior em São Paulo, a tela troca 08 por 07 e a hidratação acusa a diferença.
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

const RAIZ = new URL('../app/pages/calculadora', import.meta.url).pathname

function paginas(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome)
    return statSync(caminho).isDirectory() ? paginas(caminho) : caminho.endsWith('.vue') ? [caminho] : []
  })
}

test('toda calculadora escreve a data da edição no mesmo dia no servidor e na tela', () => {
  const conferidas: string[] = []
  for (const arquivo of paginas(RAIZ)) {
    const linha = readFileSync(arquivo, 'utf8').split('\n').find(l => l.startsWith('const lastUpdatedText ='))
    if (!linha) continue
    conferidas.push(arquivo.slice(RAIZ.length + 1))
    assert.match(linha, /timeZone: 'UTC'/, `${arquivo.slice(RAIZ.length + 1)} formata a data no fuso de quem abre`)
  }
  assert.ok(conferidas.length >= 16, `só ${conferidas.length} calculadoras com data`)
})

test('a data que o servidor escreve é a do conteúdo, em qualquer fuso', () => {
  const opcoes = { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' } as const
  assert.equal(new Date('2026-12-08').toLocaleDateString('pt-BR', opcoes), '08 de dezembro de 2026')
  assert.equal(new Date('2026-12-17T12:00:00Z').toLocaleDateString('pt-BR', opcoes), '17 de dezembro de 2026')
})
