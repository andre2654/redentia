/**
 * Sino, compartilhamento e aviso pertencem ao painel usado na calculadora
 * geral e por ativo. Na página do ativo o convite compartilha o mesmo alerta.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { h, ref, type SetupContext } from 'vue'
import { globais, renderizar } from './montar-sfc.ts'
import { computeAll } from '../app/utils/preco-teto.ts'
import { linkSimulacao } from '../app/utils/linkSimulacao.ts'

function ler(caminho: string) {
  return readFileSync(new URL(caminho, import.meta.url), 'utf8')
}

const VEDADO = /\b(compre|comprar|compra|vender|venda|oportunidade|recomend\w*|barato|upside|imperd[ií]vel|garantid\w*|lucro)\b/i

globais({
  computeAll, linkSimulacao,
  onPrehydrate: () => {},
  useRoute: () => ({ query: {} }),
  useAsyncData: () => ({ data: ref(), status: ref('idle') }),
})
const Painel = (await import('../app/components/calc/CalcTetoPainel.vue')).default
const pecas = {
  CalcCompartilhar: (await import('../app/components/calc/CalcCompartilhar.vue')).default,
  CalcTetoAlerta: (await import('../app/components/calc/CalcTetoAlerta.vue')).default,
  CalcTetoComparacao: (await import('../app/components/calc/CalcTetoComparacao.vue')).default,
  CalcCapturaTeto: () => h('div'),
  CalcFraseAtivos: () => h('div'),
  NuxtLink: (props: { to: string }, { slots }: SetupContext) => h('a', { href: props.to }, slots.default?.()),
}

function resultado(ativo: boolean, price: number, dividend: number) {
  return renderizar(Painel, {
    ativo, ticker: 'ITUB4', origem: 'mercado', data: '2026-12-17',
    link: ativo ? '/calculadora/preco-teto/ITUB4' : '/calculadora/preco-teto',
    dados: { price, dividend, lpa: 0, vpa: 0, sectorPL: 0 },
  }, pecas)
}

test('no HTML da calculadora e do ticker o sino e o compartilhamento acompanham o teto válido', async () => {
  for (const ativo of [true, false]) {
    const html = await resultado(ativo, 30, 2.4)
    const compartilhar = html.indexOf('aria-label="Compartilhar simulação"')
    const alerta = html.indexOf('aria-label="Criar alerta de preço para ITUB4"')
    const teto = html.indexOf('<span>R$</span> 40,00')
    const aviso = html.indexOf('Estimativa educacional. Não prevê retornos nem recomenda compra ou venda.')
    assert.ok(compartilhar >= 0 && compartilhar < alerta && alerta < teto && teto < aviso)
    assert.equal(html.match(/aria-label="Criar alerta de preço para ITUB4"/g)?.length, 1)
    assert.match(html, /aria-haspopup="dialog"/)
    assert.match(html, /Fechamento de 17\/12\/2026/)
    const insuficiente = await resultado(ativo, 30, 0)
    assert.match(insuficiente, /Faltam dados para calcular o teto/)
    assert.doesNotMatch(insuficiente, /Criar alerta de preço|Compartilhar simulação/)
  }
})

test('os quatro métodos mostram a fórmula ou a falta de dado e a margem usa a cotação como base', async () => {
  const html = await resultado(false, 30, 2.4)
  assert.match(html, /1 método disponível/)
  assert.match(html, /Teto 33,3% acima da cotação/)
  assert.match(html, /2,4 ÷ 0,06 ≈ R\$\s40,00/)
  assert.equal(html.match(/Sem dados/g)?.length, 3)
  const controles = [...html.matchAll(/<button[^>]*aria-expanded="false"[^>]*aria-controls="([^"]+)"/g)]
  assert.equal(new Set(controles.map(([, id]) => id)).size, 4)
  for (const [, id] of controles) assert.ok(html.includes('id="' + id + '"'))
  assert.match(await resultado(false, 50, 2.4), /Teto 20,0% abaixo da cotação/)
  assert.match(await resultado(false, 40, 2.4), /Teto próximo da cotação/)
})

test('o ticker usa o mesmo alvo para o sino e o convite, antes do FAQ', () => {
  const pagina = ler('../app/components/calc/CalcPrecoTetoTicker.vue')
  const painel = ler('../app/components/calc/CalcTetoPainel.vue')
  assert.match(pagina, /<CalcTetoPainel ativo :ticker="view\.ticker"[^>]*:dados="dados"/)
  assert.match(painel, /<CalcTetoAlerta [^>]*:ticker="ticker" :alvo="teto \|\| null"/)
  assert.match(painel, /const teto = computed\(\(\) => calculo\.value\?\.consensus\.averageFairPrice \|\| 0\)/)
  assert.match(pagina, /provide\('alertaPaginaTeto', useAlertaPrecoTeto\(ticker, v\.consenso > 0 \? v\.consenso : null\)\)/)
  for (const componente of ['CalcCapturaTeto', 'CalcConvitePrecoTeto']) {
    assert.match(ler('../app/components/calc/' + componente + '.vue'), /inject<.*>\('alertaPaginaTeto', null\)/)
  }
  assert.match(pagina, /<CalcTetoPainel ativo[\s\S]*<CalcConvitePrecoTeto[\s\S]*<NuFaqAccordion[\s\S]*<NuVejaTambem/)
  assert.doesNotMatch(painel, /position:\s*(?:sticky|fixed)/)
  assert.doesNotMatch(ler('../app/components/calc/CalcPrecoTetoMetodo.vue'), /CalcCapturaTeto/)
})

test('o bloco reaproveita o texto e o fluxo do hub, sem promessa', () => {
  const bloco = ler('../app/components/calc/CalcCapturaTeto.vue')
  assert.match(bloco, /Criar alerta para .*alvoFmt/)
  assert.match(bloco, /Alerta grátis por e-mail no fechamento/)
  assert.doesNotMatch(bloco, /useNewsletter/)
  assert.match(bloco, /class="cct__bloco"/)
  assert.match(bloco, /useAlertaPrecoTeto\(papel, \(\) => props\.alvo\)/)
  assert.match(bloco, /flex-wrap:\s*wrap/)
  assert.match(bloco, /min-width:\s*0/)
  assert.match(bloco, /@media \(max-width: 759px\)/)
  assert.match(bloco, /flex-direction:\s*column/)
  assert.doesNotMatch(bloco, /position:\s*(?:sticky|fixed)/)
  const visivel = bloco.slice(bloco.indexOf('<template>'), bloco.indexOf('</template>'))
  assert.doesNotMatch(visivel, VEDADO)

  const fluxo = ler('../app/composables/useWatchlist.ts')
  const inicio = fluxo.indexOf('export function useAlertaPrecoTeto')
  const proximo = fluxo.indexOf('\nexport function', inicio + 10)
  const fn = fluxo.slice(inicio, proximo === -1 ? undefined : proximo)
  assert.match(fn, /\/login\?redirect=\$\{encodeURIComponent\(`\$\{route\.path\}\?\$\{q\}`\)\}/)
  assert.match(fn, /alerta: valor\.toFixed\(2\)/)
  assert.match(fn, /if \(!isAuthenticated\.value\)/)
})

test('o sino acompanha o resultado e as perguntas abrem diretamente', () => {
  const hub = ler('../app/pages/calculadora/preco-teto/index.vue')
  const cartao = ler('../app/components/calc/CalcTetoPainel.vue')
  assert.match(hub, /<CalcTetoPainel :ticker="activeTicker"[^>]*:dados="dados"/)
  assert.doesNotMatch(cartao, /<NuWhatsApp|<AssinaturaCenarios|<CalcCapturaTeto|Ver e editar dados/)
  const sino = ler('../app/components/calc/CalcTetoAlerta.vue')
  assert.match(sino, /aria-haspopup="dialog"/)
  assert.match(sino, /<CalcCapturaTeto [^>]*:ticker="ticker" :alvo="alvo"/)
  assert.match(hub, /<\/CalcTetoPainel>[\s\S]*<NuWhatsApp faixa :aporte="aporte"[\s\S]*<NuFaqAccordion/)
  assert.doesNotMatch(hub, /<summary>.*frequentes/i)
  assert.match(hub, /<NuFaqAccordion /)
  assert.equal(hub.match(/<AssinaturaCenarios/g)?.length, 1)
  assert.match(ler('../app/components/nu/NuHeader.vue'), /to="\/assinar\?quiz=1&de=topo"/)
})
