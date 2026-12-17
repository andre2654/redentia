/** aportou.carteira.saldo mede desde o início da navegação (auditoria 17/12/2026, #8). */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inicioDaRota, marcarRota } from '../app/utils/marcaDaRota.ts'

function perfFalso() {
  const marcas: Array<{ name: string; startTime: number }> = []
  let t = 0
  return {
    marcas, andar: (ms: number) => { t += ms },
    clearMarks: (n?: string) => { for (let i = marcas.length - 1; i >= 0; i--) if (!n || marcas[i]!.name === n) marcas.splice(i, 1) },
    mark: (name: string) => { marcas.push({ name, startTime: t }); return undefined as never },
    getEntriesByName: (n: string) => marcas.filter(m => m.name === n) as unknown as PerformanceEntryList,
  }
}

test('primeira rota (hidratação): sem marca, a medida começa em 0 (timeOrigin: SSR e rede incluídos)', () => {
  const p = perfFalso()
  p.andar(840)
  marcarRota(true, p)
  assert.equal(inicioDaRota(p), 0)
})

test('navegação interna: a medida começa no clique', () => {
  const p = perfFalso()
  marcarRota(true, p)
  p.andar(5000)
  marcarRota(false, p)
  p.andar(3000)
  marcarRota(false, p)
  assert.equal(inicioDaRota(p), 8000)
  assert.equal(p.marcas.length, 1)
})

test('a Carteira e o plugin usam a marca nova', () => {
  const conteudo = readFileSync(new URL('../app/components/carteira/CarteiraContent.vue', import.meta.url), 'utf8')
  assert.match(conteudo, /const inicio = inicioDaRota\(\)/)
  assert.match(conteudo, /performance\.measure\('aportou\.carteira\.saldo', \{ start: inicio \}\)/)
  const plugin = readFileSync(new URL('../app/plugins/desempenho.client.ts', import.meta.url), 'utf8')
  assert.match(plugin, /router\.beforeEach\(\(\) => marcarRota\(nuxt\.isHydrating === true\)\)/)
})
