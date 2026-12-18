/**
 * Revisão da leva 2a, C2: abertura com `visaoPendente` e `patrimonio: null`
 * (a leitura falhou no servidor) pintava "R$ 0,00" e "+R$ 0,00" no topo, com
 * a visão inerte da espera. Regra do dono: nunca preencher falta com zero.
 * Campo a campo do topo, em cada estado.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { topoDaVisao } from '../app/utils/carteiraVisao.ts'

const agora = { carteiraPct: 0.62, diaPct: '+0,62%', diaValor: '+R$ 3.900,00', patrimonio: 'R$ 640.000,00', ativos: '22 ativos' } as never
const zero = /R\$\s*0,00/

for (const [nome, e] of [
  ['espera, patrimonio nulo', { espera: true, marcada: false, topo: null }],
  ['espera, patrimonio zero', { espera: true, marcada: false, topo: 0 }],
  ['marcada, patrimonio nulo', { espera: false, marcada: true, topo: null }],
] as const) {
  test(`${nome}: sem número (esqueleto), dia só em %, nada de R$ 0,00`, () => {
    const r = topoDaVisao({ agora, ...e, patrimonioDaVisao: 0, ativosDaVisao: 0 })
    assert.equal(r.semSaldo, true)
    assert.equal(r.agora.patrimonio, '')
    assert.equal(r.agora.diaValor, null)
    assert.equal(r.agora.diaPct, '+0,62%')
    for (const v of Object.values(r.agora)) if (typeof v === 'string') assert.doesNotMatch(v, zero)
    if (e.espera) assert.equal(r.agora.ativos, '22 ativos', 'os ativos da abertura, não "0 ativos"')
  })
}

test('espera com o patrimonio da abertura: o topo e o dia saem dele', () => {
  const r = topoDaVisao({ agora, espera: true, marcada: false, topo: 644967.39, patrimonioDaVisao: 0, ativosDaVisao: 0 })
  assert.equal(r.semSaldo, false)
  assert.equal(r.agora.patrimonio, 'R$ 644.967,39')
  assert.match(r.agora.diaValor!, /^\+R\$ 3\.\d{3},\d{2}$/)
})

test('visão atual: o patrimônio dela, como antes', () => {
  const r = topoDaVisao({ agora, espera: false, marcada: false, topo: null, patrimonioDaVisao: 1000, ativosDaVisao: 3 })
  assert.equal(r.semSaldo, false)
  assert.equal(r.agora.patrimonio, 'R$ 1.000,00')
  assert.equal(r.agora.ativos, '3 ativos')
})

test('o CarteiraAgora troca o número pelo esqueleto nos três lugares do topo', () => {
  const src = readFileSync(new URL('../app/components/carteira/CarteiraAgora.vue', import.meta.url), 'utf8')
  assert.equal((src.match(/<NuSkeleton v-if="semSaldo"[^>]*\/>\s*<TopoPreco v-else/g) ?? []).length, 3)
  const vis = readFileSync(new URL('../app/components/carteira/visao/CarteiraVisao.vue', import.meta.url), 'utf8')
  assert.match(vis, /:sem-saldo="semSaldo"/)
})

// revisão da leva 2b, A7
test('marcada sem patrimônio da abertura: esqueleto enquanto espera; a espera acabou → o da visão marcada, com os ativos dela', () => {
  const comum = { agora, espera: false, marcada: true, topo: null, patrimonioDaVisao: 1000.5, ativosDaVisao: 3 }
  const esperando = topoDaVisao(comum)
  assert.equal(esperando.semSaldo, true)
  const acabou = topoDaVisao({ ...comum, esperaAcabou: true })
  assert.equal(acabou.semSaldo, false, 'não fica em esqueleto para sempre')
  assert.equal(acabou.agora.patrimonio, 'R$ 1.000,50')
  assert.equal(acabou.agora.ativos, '3 ativos')
  // nunca R$ 0,00: visão marcada sem patrimônio continua em esqueleto
  assert.equal(topoDaVisao({ ...comum, patrimonioDaVisao: 0, esperaAcabou: true }).semSaldo, true)
})

test('marcada com o patrimônio da abertura: a contagem de ativos é a da abertura (mesma versão do número)', () => {
  const r = topoDaVisao({ agora, espera: false, marcada: true, topo: 644967.39, patrimonioDaVisao: 1000, ativosDaVisao: 3 })
  assert.equal(r.agora.ativos, '22 ativos')
})
