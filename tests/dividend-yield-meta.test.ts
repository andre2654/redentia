import assert from 'node:assert/strict'
import test from 'node:test'
import { h, ref, type SetupContext } from 'vue'
import { brlCurto } from '../app/utils/calculadora-frase.ts'
import { globais, renderizar, urlDe } from './montar-sfc.ts'

globais({ brlCurto })
const Secao = (await import(urlDe('app/components/calculadoras/dividend-yield/CalcDividendYieldSection.vue'))).default

// Captura as props dos dois destinos da mesma conta, inclusive os meses
// que não cabem num número inteiro de anos.
async function simular(inicial: number) {
  globais({
    useRoute: () => ({ query: { mode: 'target', renda: '100', dy: '12', aporte: '700', inicial: String(inicial) } }),
    useAsyncData: () => ({ data: ref([]), status: ref('success') }),
  })
  const vazio = () => null
  return renderizar(Secao, {}, {
    CalcConta: (_: unknown, { slots }: SetupContext) => h('div', [slots.topo?.(), slots.grafico?.()]),
    CalcSimSaves: ({ folha }: { folha: { rotulos?: string[] } }) => h('span', folha.rotulos?.[1] ?? 'sem prazo'),
    CalcCurva: ({ rotulos }: { rotulos: string[] }) => h('strong', rotulos[1]),
    CalcBarras: vazio, CalcCompartilhar: vazio, CalcEscolha: vazio, CalcEse: vazio, CalcFrase: vazio,
    CalcFraseAtivos: vazio, CalcFraseCampo: vazio, CalcFraseOpcao: vazio, CalcNumero: vazio,
  })
}

test('dividend yield leva o prazo do gráfico à folha de cadastro ao salvar a meta', async () => {
  const html = await simular(0)
  assert.match(html, /<strong>daqui a 1 ano e 2 meses<\/strong>/)
  assert.match(html, /<span>1 ano e 2 meses<\/span>/)
})

test('meta já coberta não ganha uma data futura na folha de cadastro', async () => {
  const html = await simular(10000)
  assert.match(html, /<span>sem prazo<\/span>/)
  assert.doesNotMatch(html, /<strong>|undefined|NaN/)
})
