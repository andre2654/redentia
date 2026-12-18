import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cortarCurvaAVista, fatiaDoPeriodo, JANELAS } from '../app/utils/curvaNoPayload.ts'

const HOJE = new Date('2026-12-17T15:00:00Z')
// pregões de dias úteis de N anos até hoje
function curva(anos: number, passoDias = 1) {
  const pts = []
  for (let d = new Date(HOJE.getTime() - anos * 365.25 * 86_400_000); d <= HOJE; d = new Date(d.getTime() + passoDias * 86_400_000)) {
    if (d.getUTCDay() % 6) pts.push({ t: d.toISOString().slice(0, 10), v: 1000 + pts.length })
  }
  return pts
}
// o recorte de cada janela é o dos próprios gráficos (CarteiraAgora e NuPortfolioChart importam
// fatiaDoPeriodo): se a regra mudar lá, muda aqui
const janela = (points: { t: string }[], meses: number, agora: Date) => fatiaDoPeriodo(points, meses, agora)

test('10 anos viram ~5 anos + 2 meses e toda janela da tela fica igual (relógio do navegador ±1 dia)', () => {
  const inteira = curva(10)
  const cortada = cortarCurvaAVista(inteira, HOJE)
  assert.ok(inteira.length > 2500 && cortada.length < 1350 && cortada.length > 1250, `${inteira.length} → ${cortada.length}`)
  assert.deepEqual(cortada.at(-1), inteira.at(-1))
  for (const desvio of [-86_400_000, 0, 86_400_000]) {
    const agora = new Date(HOJE.getTime() + desvio)
    for (const m of JANELAS) assert.deepEqual(janela(cortada, m, agora), janela(inteira, m, agora), `${m} meses, desvio ${desvio}`)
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

test('os dois gráficos recortam pela mesma regra (a importada aqui)', async () => {
  const { readFileSync } = await import('node:fs')
  for (const c of ['components/carteira/CarteiraAgora.vue', 'components/nu/NuPortfolioChart.vue']) {
    const src = readFileSync(new URL(`../app/${c}`, import.meta.url), 'utf8')
    assert.match(src, /import \{[^}]*fatiaDoPeriodo[^}]*\} from '~\/utils\/curvaNoPayload'/, c)
    assert.doesNotMatch(src, /setMonth/, `${c} não tem recorte próprio`)
  }
  // as janelas da tela: 1, 6, 12 meses e 5 anos (CarteiraAgora); 1, 6, 12 (NuPortfolioChart)
  assert.deepEqual(JANELAS, [1, 6, 12, 60])
  // a regra: desde o início do período; menos de 2 pontos, a curva inteira
  const pts = [{ t: '2026-01-02' }, { t: '2026-11-20' }, { t: '2026-12-16' }]
  assert.deepEqual(fatiaDoPeriodo(pts, 1, new Date('2026-12-17T12:00:00Z')), pts.slice(1))
  assert.equal(fatiaDoPeriodo(pts, 1, new Date('2027-01-10T12:00:00Z')), pts)
})
