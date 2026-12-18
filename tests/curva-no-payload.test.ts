import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cortarCurvaAVista } from '../app/utils/curvaNoPayload.ts'

const HOJE = new Date('2026-12-17T15:00:00Z')
// pregões de dias úteis de N anos até hoje
function curva(anos: number, passoDias = 1) {
  const pts = []
  for (let d = new Date(HOJE.getTime() - anos * 365.25 * 86_400_000); d <= HOJE; d = new Date(d.getTime() + passoDias * 86_400_000)) {
    if (d.getUTCDay() % 6) pts.push({ t: d.toISOString().slice(0, 10), v: 1000 + pts.length })
  }
  return pts
}
// o recorte de cada janela, como CarteiraAgora/NuPortfolioChart fazem, com o relógio do navegador
function janela(points: { t: string }[], meses: number, agora: Date) {
  const d = new Date(agora.getTime()); d.setMonth(d.getMonth() - meses)
  const c = d.toISOString().slice(0, 10)
  const s = points.filter((p) => p.t.slice(0, 10) >= c)
  return s.length >= 2 ? s : points
}

test('10 anos viram ~5 anos + 2 meses e toda janela da tela fica igual (relógio do navegador ±1 dia)', () => {
  const inteira = curva(10)
  const cortada = cortarCurvaAVista(inteira, HOJE)
  assert.ok(inteira.length > 2500 && cortada.length < 1350 && cortada.length > 1250, `${inteira.length} → ${cortada.length}`)
  assert.deepEqual(cortada.at(-1), inteira.at(-1))
  for (const desvio of [-86_400_000, 0, 86_400_000]) {
    const agora = new Date(HOJE.getTime() + desvio)
    for (const m of [1, 6, 12, 60]) assert.deepEqual(janela(cortada, m, agora), janela(inteira, m, agora), `${m} meses, desvio ${desvio}`)
  }
  // as opções de período de CarteiraAgora dependem do 1º ponto: continua mais velho que 12 meses
  assert.ok(cortada[0]!.t < '2025-12-17')
})

test('curva curta não muda; curva sem pontos recentes (a tela cairia na inteira) não é cortada', () => {
  const curta = curva(3)
  assert.equal(cortarCurvaAVista(curta, HOJE), curta)
  const velha = curva(10).filter((p) => p.t < '2026-11-10') // último mês sem pontos: janela de 1 mês cai na inteira
  assert.equal(cortarCurvaAVista(velha, HOJE), velha)
})
