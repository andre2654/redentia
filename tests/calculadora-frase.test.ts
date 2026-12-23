// node --test: a folha que subia sozinha saiu (07/12/2026) e o desenho da curva das calculadoras na frase.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import * as frase from '../app/utils/calculadora-frase.ts'

const { brlCurto, curvaDaConta } = frase
const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('nenhuma calculadora abre a folha sozinha: ela só abre no toque', () => {
  assert.equal(existsSync(new URL('../app/composables/useConviteDaConta.ts', import.meta.url)), false)
  assert.equal('podeConvidarConta' in frase, false)
  assert.equal(Object.keys(frase).some((k) => k.startsWith('CONTA_CONVITE_')), false)
  for (const p of [
    'app/components/calc/CalcCompoundSection.vue',
    'app/components/calculadoras/aposentadoria/CalcRetirementSection.vue',
    'app/components/calculadoras/imposto-renda/CalcImpostoRendaSection.vue',
    'app/components/calculadoras/dividend-yield/CalcDividendYieldSection.vue',
    'app/components/calculadoras/acoes/CalcAcoesSimulator.vue',
    'app/components/calculadoras/planejamento/PlanejamentoCalcSection.vue',
    'app/components/calculadoras/quanto-investir/QuantoInvestirCalc.vue',
  ]) {
    const src = ler(p)
    assert.doesNotMatch(src, /useConviteDaConta|pedir\('convite'\)/, p)
    // o salvar segue na conta, com o gesto da folha para quem não tem conta
    assert.match(src, /<CalcSimSaves\s[^>]*variant="save"[^>]*:folha="folhaConta"/, p)
  }
  // O botão do fim e o da conta usam a mesma simulação.
  const salvar = ler('app/components/calc/CalcSimSaves.vue')
  // o convite por e-mail voltou para baixo do cartão (22/12/2026): mora na página e não abre nada
  assert.match(salvar, /<CadastroNaPagina\s+v-else-if="variant === 'convite'/)
  assert.match(salvar, /@click="pedir\(\)"/)
  assert.match(salvar, /folha\.abrir\(props\.folha, guardarDepoisDaConta, deepLink\(\)\)/)
  assert.match(salvar, /gestos\.registrar\('guardar', pedir\)/)
  assert.doesNotMatch(salvar, /origem === 'convite'/)
})

test('a curva cabe no quadro e a meta acima da série fica dentro do eixo', () => {
  // a conta padrão da aposentadoria: R$ 50 mil + R$ 2.000 por mês a 10% a.a., 25 anos
  let w = 50_000
  const serie = [w]
  for (let m = 0; m < 300; m++) {
    w = w * (1 + 0.1 / 12) + 2000
    if ((m + 1) % 12 === 0) serie.push(w)
  }
  assert.equal(Math.round(w), 3_256_514)
  const c = curvaDaConta(serie, { meta: 2_713_765 })!
  assert.ok(c.linha.startsWith('M8.0 '))
  assert.deepEqual(c.fim.map((n) => Math.round(n * 10) / 10), [512, 13.9])
  assert.equal(Math.round(c.y(2_713_765) * 10) / 10, 38.6)
  // a meta acima de tudo o que a série alcança ainda fica no quadro
  const longe = curvaDaConta(serie, { meta: 9_000_000 })!
  assert.ok(longe.y(9_000_000) >= 8)
  assert.equal(curvaDaConta([1]), null)
})

test('o rótulo curto da curva', () => {
  assert.equal(brlCurto(3_256_514), 'R$ 3,26 mi')
  assert.equal(brlCurto(412_335), 'R$ 412 mil')
  assert.equal(brlCurto(950), 'R$ 950')
})
