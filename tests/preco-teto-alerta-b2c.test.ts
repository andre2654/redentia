/**
 * O convite e o alerta da preço teto ficam à vista (21/12/2026). De 17/12 a
 * 21/12 o botão saiu da página e o alerta foi para trás de um sino sem nome:
 * ninguém mais entrou por aqui. O botão mora logo abaixo do número, nas duas
 * páginas; o alerta fica aberto no pé do cartão da calculadora geral e, na
 * página do papel, no convite que vem em seguida.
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

const NuxtLink = (props: { to: string }, { slots }: SetupContext) => h('a', { href: props.to }, slots.default?.())
const perfil = ref<'visitante' | 'conta' | 'assinante'>('visitante')
const criado = ref<{ ticker: string; alvo: number; entrega: string } | null>(null)
globais({
  computeAll, linkSimulacao,
  onPrehydrate: () => {},
  resolveComponent: () => NuxtLink,
  useRoute: () => ({ query: {} }),
  useAsyncData: () => ({ data: ref(), status: ref('idle') }),
  useConvites: () => ({ perfil }),
  useAlertaPrecoTeto: () => ({
    pending: ref(false), criado, confirmacao: ref('Alerta criado para ITUB4.'), erro: ref(null), etapa: ref('email'), emailPendente: ref(''),
    enviando: ref(false), erroEntrega: ref(null), criar() {}, pedirCodigo() {}, confirmarCodigo() {}, ligarResumo() {},
  }),
})
const Painel = (await import('../app/components/calc/CalcTetoPainel.vue')).default
const pecas = {
  CalcCompartilhar: (await import('../app/components/calc/CalcCompartilhar.vue')).default,
  CalcTetoComparacao: (await import('../app/components/calc/CalcTetoComparacao.vue')).default,
  CalcCapturaTeto: (await import('../app/components/calc/CalcCapturaTeto.vue')).default,
  NuBotaoSeta: (await import('../app/components/nu/NuBotaoSeta.vue')).default,
  CalcFraseAtivos: () => h('div'),
  NuxtLink,
}

function resultado(ativo: boolean, price: number, dividend: number) {
  return renderizar(Painel, {
    ativo, ticker: 'ITUB4', origem: 'mercado', data: '2026-12-17',
    link: ativo ? '/calculadora/preco-teto/ITUB4' : '/calculadora/preco-teto',
    dados: { price, dividend, lpa: 0, vpa: 0, sectorPL: 0 },
  }, pecas)
}

test('no HTML o botão vem logo abaixo do número, e o alerta da calculadora geral está aberto', async () => {
  for (const [ativo, de] of [[true, 'preco-teto-ativo'], [false, 'preco-teto-resultado']] as const) {
    assert.match(de, /^[a-z0-9-]{1,24}$/)
    const html = await resultado(ativo, 30, 2.4)
    const compartilhar = html.indexOf('aria-label="Compartilhar simulação"')
    const teto = html.indexOf('<span>R$</span> 40,00')
    const botao = html.search(new RegExp(`<a href="/assinar\\?quiz=1&amp;de=${de}"[^>]*>.*?Testar a minha carteira`))
    const metodos = html.indexOf('2,4 ÷ 0,06')
    const alerta = html.search(/Avise quando ITUB4 cruzar R\$\s40,00/)
    const aviso = html.indexOf('Estimativa educacional. Não prevê retornos nem recomenda compra ou venda.')
    assert.ok(compartilhar >= 0 && compartilhar < teto && teto < botao && botao < metodos && metodos < aviso)
    assert.match(html, /Fechamento de 17\/12\/2026/)
    // a página do papel já tem o mesmo alerta aberto logo abaixo do cartão: aqui seriam dois
    if (ativo) assert.equal(alerta, -1)
    else {
      assert.ok(metodos < alerta && alerta < aviso)
      assert.match(html, /<button type="button"[^>]*>Criar alerta<\/button>/)
    }
    assert.doesNotMatch(html, /aria-haspopup="dialog"/)
    const insuficiente = await resultado(ativo, 30, 0)
    assert.match(insuficiente, /Faltam dados para calcular o teto/)
    assert.doesNotMatch(insuficiente, /Criar alerta|Testar a minha carteira|Compartilhar simulação/)
  }
})

test('quem já assina não vê o botão, e continua com o alerta', async () => {
  perfil.value = 'assinante'
  try {
    const html = await resultado(false, 30, 2.4)
    assert.doesNotMatch(html, /Testar a minha carteira|\/assinar/)
    assert.match(html, /Avise quando ITUB4 cruzar/)
  }
  finally { perfil.value = 'visitante' }
})

test('na volta do login a confirmação aparece no lugar do botão, e o alvo novo oferece a troca', async () => {
  criado.value = { ticker: 'ITUB4', alvo: 40, entrega: 'email' }
  try {
    const mesmo = await resultado(false, 30, 2.4)
    assert.match(mesmo, /role="status">Alerta criado para ITUB4\./)
    assert.doesNotMatch(mesmo, />Criar alerta<|Trocar o alerta/)
    assert.match(await resultado(false, 30, 3), /Trocar o alerta para R\$\s50,00/)
  }
  finally { criado.value = null }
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

test('cada página tem um alerta só, com o teto da tela, antes do FAQ', () => {
  const pagina = ler('../app/components/calc/CalcPrecoTetoTicker.vue')
  const painel = ler('../app/components/calc/CalcTetoPainel.vue')
  assert.match(pagina, /<CalcTetoPainel ativo :ticker="view\.ticker"[^>]*:dados="dados"/)
  assert.match(painel, /<CalcCapturaTeto v-if="!ativo" :ticker="ticker" :alvo="teto \|\| null" \/>/)
  assert.match(painel, /const teto = computed\(\(\) => calculo\.value\?\.consensus\.averageFairPrice \|\| 0\)/)
  // cada useAlertaPrecoTeto lê a volta do login por conta própria: dois na mesma página criariam o alerta duas vezes
  assert.doesNotMatch(pagina, /useAlertaPrecoTeto|CalcCapturaTeto/)
  assert.match(pagina, /<CalcTetoPainel ativo[\s\S]*<CalcConvitePrecoTeto[\s\S]*<NuFaqAccordion[\s\S]*<NuVejaTambem/)
  assert.doesNotMatch(painel, /position:\s*(?:sticky|fixed)/)
  assert.doesNotMatch(ler('../app/components/calc/CalcPrecoTetoMetodo.vue'), /CalcCapturaTeto/)
})

test('o bloco reaproveita o texto e o fluxo do hub, sem promessa', () => {
  const bloco = ler('../app/components/calc/CalcCapturaTeto.vue')
  assert.match(bloco, /Avise quando \{\{ papel \}\} cruzar \{\{ alvoFmt \}\}/)
  assert.match(bloco, /Um e-mail no fim do pregão em que a cotação cruzar o preço teto que você calculou/)
  assert.doesNotMatch(bloco, /useNewsletter/)
  assert.match(bloco, /useAlertaPrecoTeto\(papel, \(\) => props\.alvo, bloco\)/)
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
  // sem conta, a folha sobe aqui com o papel e o alvo; o /login é da sessão que caiu no meio
  assert.match(fn, /if \(!isAuthenticated\.value\) \{\s+folha\.abrir\(\{ gesto: 'alerta', ticker: papel, alvo: valor \}/)
  assert.match(fn, /else if \(res\.auth\) await toLogin\(valor, papel\)/)
  assert.match(fn, /\/login\?redirect=\$\{encodeURIComponent\(volta\(valor, papel\)\)\}/)
  assert.match(fn, /alerta: valor\.toFixed\(2\)/)
  // a volta do login traz a resposta para a tela, nas duas páginas
  assert.match(fn, /await criar\(i\.alvo, i\.ticker\)\n\s+await nextTick\(\)[\s\S]*toValue\(bloco\)\?\.scrollIntoView/)
  assert.match(ler('../app/components/calc/CalcConvitePrecoTeto.vue'), /: null\), raiz\)/)
})

test('o cartão só convida pelo botão e pelo alerta, e as perguntas abrem diretamente', () => {
  const hub = ler('../app/pages/calculadora/preco-teto/index.vue')
  const cartao = ler('../app/components/calc/CalcTetoPainel.vue')
  assert.match(hub, /<CalcTetoPainel :ticker="activeTicker"[^>]*:dados="dados"/)
  assert.doesNotMatch(cartao, /<NuWhatsApp|<AssinaturaCenarios|Ver e editar dados/)
  assert.equal(cartao.match(/<NuBotaoSeta/g)?.length, 1)
  // o leitor de tela anuncia o número a cada troca de papel; o convite fica fora da região anunciada
  const leitura = cartao.slice(cartao.indexOf('aria-live="polite" aria-atomic="true"'), cartao.indexOf('class="ctp__convite"'))
  assert.match(leitura, /class="ctp__data"[\s\S]*<\/div>/)
  assert.match(hub, /<\/CalcTetoPainel>[\s\S]*<NuWhatsApp faixa :aporte="aporte"[\s\S]*<NuFaqAccordion/)
  assert.doesNotMatch(hub, /<summary>.*frequentes/i)
  assert.match(hub, /<NuFaqAccordion /)
  assert.equal(hub.match(/<AssinaturaCenarios/g)?.length, 1)
  assert.match(ler('../app/components/nu/NuHeader.vue'), /to="\/assinar\?quiz=1&de=topo"/)
})
