/**
 * A moldura nova (07/12/2026): a regra de utils/moldura.ts (menu, Explorar,
 * barra por classe, linha do pregão, estado do enviar) e as amarras do layout
 * (o que ele monta, o que saiu, as alturas antigas em 0).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  barraDoCelular, temLancadorDaConversa, barraPorClasse, desenharLinha, estadoDoEnviar, gruposDoExplorar, itemAceso, linhaDoDiaNoCartao,
  linhaDoIbov, linhaDoPregao, menuDaLateral, mensagemParaOWhatsapp, perfilDaMoldura, porcento, pontosDoIndice,
  quandoAtualizaramAsContas, reais, siglaDaInstituicao,
} from '../app/utils/moldura.ts'
import { NAV_DO_TOPO } from '../app/utils/topo.ts'
import { QR_DO_WHATSAPP } from '../app/utils/qrDoWhatsapp.ts'
import { linkDoWhatsapp } from '../app/utils/converse.ts'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('perfil: sem sessão é visitante; com sessão espera a assinatura antes de mostrar carteira', () => {
  assert.equal(perfilDaMoldura(false, true, true), 'visitante')
  assert.equal(perfilDaMoldura(true, false, true), 'carregando')
  assert.equal(perfilDaMoldura(true, true, false), 'conta')
  assert.equal(perfilDaMoldura(true, true, true), 'assinante')
})

test('o menu curto: com sessão tem Carteira; sem sessão troca a Carteira pelos Guias no fim', () => {
  assert.deepEqual(menuDaLateral(true).map((i) => i.rotulo), ['Início', 'Carteira', 'Teses', 'Calculadoras', 'Rankings', 'Mercado'])
  assert.deepEqual(menuDaLateral(false).map((i) => i.rotulo), ['Início', 'Teses', 'Calculadoras', 'Rankings', 'Mercado', 'Guias'])
})

test('item aceso: o Início só na raiz; os outros nas filhas', () => {
  const [inicio, , teses, calc, rank, mercado] = menuDaLateral(true)
  assert.equal(itemAceso('/', inicio!), true)
  assert.equal(itemAceso('/teses', inicio!), false)
  assert.equal(itemAceso('/tese/vale', teses!), true)
  assert.equal(itemAceso('/calculadora/preco-teto', calc!), true)
  assert.equal(itemAceso('/quanto-rende/petr4', calc!), true)
  assert.equal(itemAceso('/ranking/maiores-dividend-yield', rank!), true)
  assert.equal(itemAceso('/asset/PETR4', mercado!), true)
  assert.equal(itemAceso('/setor/bancos', mercado!), true)
  assert.equal(itemAceso('/carteirada', menuDaLateral(true)[1]!), false)
  // as rotas do site novo
  assert.equal(itemAceso('/rankings/fiis', rank!), true)
  assert.equal(itemAceso('/rankings/small-caps', rank!), true)
  assert.equal(itemAceso('/acoes-que-pagam-dividendos-mensais', rank!), true)
  assert.equal(itemAceso('/dividendos/agenda/dezembro-2026', mercado!), true)
  assert.equal(itemAceso('/dividendos/PETR4', mercado!), true)
  assert.equal(itemAceso('/quanto-rende', calc!), true)
  for (const item of menuDaLateral(false)) {
    assert.equal(itemAceso('/conversa', item), false)
    assert.equal(itemAceso('/busca', item), false)
  }
})

test('item aceso nas rotas novas: um só, o certo, ou nenhum', () => {
  // a /avisos é preferência da pessoa (como a /conta): não acende a Carteira
  const esperado: Record<string, string | null> = {
    '/conta': null, '/avisos': null, '/conversa': null, '/busca': null, '/mcp': null, '/institucional/about': null,
    '/carteira': 'Carteira', '/simulacao': 'Carteira',
    '/setor/bancos': 'Mercado', '/setores': 'Mercado', '/fiis': 'Mercado', '/graficos': 'Mercado', '/tesouro/selic': 'Mercado', '/jcp': 'Mercado',
    '/imposto-de-renda/como-declarar-acoes': 'Calculadoras', '/planilha/controle-de-acoes': 'Calculadoras',
    '/glossario/dividend-yield': 'Guias', '/guias/como-investir': 'Guias', '/tese/vale': 'Teses',
  }
  for (const logado of [true, false]) {
    for (const [rota, item] of Object.entries(esperado)) {
      const acesos = menuDaLateral(logado).filter((i) => itemAceso(rota, i)).map((i) => i.rotulo)
      const certo = item && menuDaLateral(logado).some((i) => i.rotulo === item) ? [item] : []
      assert.deepEqual(acesos, certo, `${rota} (${logado ? 'com' : 'sem'} sessão)`)
    }
  }
})

test('a barra do celular: Início, Carteira (ou Calculadoras), Explorar e WhatsApp', () => {
  assert.deepEqual(barraDoCelular(true).map((i) => i.rotulo), ['Início', 'Carteira', 'Explorar', 'WhatsApp'])
  assert.deepEqual(barraDoCelular(false).map((i) => i.rotulo), ['Início', 'Calculadoras', 'Explorar', 'WhatsApp'])
})

test('o Explorar leva a tudo o que os menus Ferramentas e Informações levavam (nenhuma página sem caminho)', () => {
  for (const logado of [true, false]) {
    const destinos = new Set(gruposDoExplorar(logado).flatMap((g) => g.itens.map((i) => i.to)))
    for (const g of NAV_DO_TOPO) {
      for (const c of g.children ?? []) if (!c.authOnly || logado) assert.ok(destinos.has(c.to), `${c.to} (logado=${logado})`)
      if (g.to && (!g.authOnly || logado)) {
        const naBarra = barraDoCelular(logado).some((i) => i.to === g.to)
        assert.ok(naBarra || destinos.has(g.to), `${g.to} (logado=${logado})`)
      }
    }
    // e o menu curto inteiro: na barra ou no Explorar
    for (const i of menuDaLateral(logado)) assert.ok(destinos.has(i.to) || barraDoCelular(logado).some((b) => b.to === i.to), i.to)
  }
  assert.equal(gruposDoExplorar(false).some((g) => g.itens.some((i) => i.to === '/simulacao')), false)
})

test('a barra por classe: na ordem e nas cores da carteira, só com valor, somando 1', () => {
  const b = barraPorClasse([
    { asset_class: 'REIT', value_now: 25 }, { asset_class: 'STOCK', value_now: 50 }, { asset_class: 'ETF', value_now: 10 },
    { asset_class: 'CRYPTO', value_now: 15 }, { asset_class: 'STOCK', value_now: null }, { asset_class: 'XYZ', value_now: 0 },
  ])
  assert.deepEqual(b.map((f) => f.classe), ['Ações', 'FIIs', 'Cripto'])
  assert.equal(b[0]!.cor, 'var(--nu-alloc-stock)')
  assert.ok(Math.abs(b.reduce((s, f) => s + f.fracao, 0) - 1) < 1e-9)
  assert.equal(b[0]!.fracao, 0.6)
  assert.deepEqual(barraPorClasse([{ asset_class: 'STOCK', value_now: null }]), [])
})

test('números no jeito brasileiro, com o menos tipográfico', () => {
  assert.equal(reais(279435.59), 'R$ 279.435,59')
  assert.equal(reais(437.17, true), '+R$ 437,17')
  assert.equal(reais(-323.4, true), '−R$ 323,40')
  assert.equal(porcento(0.16), '+0,16%')
  assert.equal(porcento(-0.24), '−0,24%')
  assert.equal(porcento(-0.24, 2, false), '0,24%')
  assert.equal(pontosDoIndice(170285.4), '170.285 pontos')
})

test('a linha do dia no cartão: R$ e %, só o que existe, nunca inventa', () => {
  assert.deepEqual(linhaDoDiaNoCartao(437.17, 0.16), { texto: '▲ +R$ 437,17 hoje (+0,16%)', dir: 'up' })
  assert.deepEqual(linhaDoDiaNoCartao(-10, null), { texto: '▼ −R$ 10,00 hoje', dir: 'down' })
  assert.deepEqual(linhaDoDiaNoCartao(null, 0), { texto: '0,00% hoje', dir: 'flat' })
  assert.equal(linhaDoDiaNoCartao(null, null), null)
})

test('as contas: a sigla do banco e quando atualizou, no relógio de São Paulo', () => {
  assert.equal(siglaDaInstituicao('XP Investimentos'), 'xp')
  assert.equal(siglaDaInstituicao('Itaú Unibanco'), 'it')
  assert.equal(siglaDaInstituicao('Nubank'), 'nu')
  assert.equal(siglaDaInstituicao(''), '?')
  const agora = new Date('2026-12-04T18:00:00-03:00')
  assert.equal(quandoAtualizaramAsContas('2026-12-04T09:12:00-03:00', agora), 'Hoje, 9h12')
  assert.equal(quandoAtualizaramAsContas('2026-12-03T18:40:00-03:00', agora), 'Ontem, 18h40')
  assert.equal(quandoAtualizaramAsContas('2026-12-01T10:00:00-03:00', agora), '01/12')
  assert.equal(quandoAtualizaramAsContas('lixo', agora), null)
})

test('a linha do pregão no topo azul', () => {
  assert.equal(linhaDoPregao(new Date('2026-12-04T20:00:00-03:00')), 'Sexta, 4 de dezembro. Pregão fechado.')
  assert.equal(linhaDoPregao(new Date('2026-12-04T09:00:00-03:00')), 'Sexta, 4 de dezembro. Pregão abre às 10h.')
  assert.equal(linhaDoPregao(new Date('2026-12-04T11:00:00-03:00')), 'Sexta, 4 de dezembro. Pregão aberto até as 18h.')
  assert.equal(linhaDoPregao(new Date('2026-06-05T11:00:00-03:00')), 'Sexta, 5 de junho. Pregão aberto até as 17h.')
  assert.equal(linhaDoPregao(new Date('2026-12-05T11:00:00-03:00')), 'Sábado, 5 de dezembro. Sem pregão hoje.')
})

test('a linha desenhada: caminho, área, último ponto e a tracejada na mesma escala', () => {
  const d = desenharLinha([{ t: 0, v: 10 }, { t: 1, v: 20 }, { t: 2, v: 15 }], 100, 50, 12)!
  assert.match(d.linha, /^M0 [\d.]+ L50 [\d.]+ L100 [\d.]+$/)
  assert.match(d.area, / Z$/)
  assert.equal(d.ultimo.x, 100)
  assert.ok(d.yRef! > 0 && d.yRef! < 50)
  assert.equal(desenharLinha([{ t: 0, v: 1 }], 100, 50), null)
})

test('a linha do Ibovespa: o comprimento é o pregão que passou e a legenda diz se fechou', () => {
  const cheio = linhaDoIbov({ data: '2026-12-04', anterior: 170000, pontos: [[0, 170000], [200, 170500], [478, 169600]] })!
  assert.equal(cheio.fim, 'Fechou às 18h')
  assert.equal(cheio.progresso, 0.96)
  assert.equal(cheio.referencia, 170000)
  const meio = linhaDoIbov({ data: '2026-12-04', anterior: 170000, pontos: [[0, 170000], [240, 170500]] })!
  assert.equal(meio.fim, 'Agora')
  assert.ok(meio.progresso > 0.4 && meio.progresso < 0.5)
  assert.equal(linhaDoIbov(null), null)
  assert.equal(linhaDoIbov({ data: '2026-12-04', anterior: 1, pontos: [[0, 1]] }), null)
})

test('o enviar: apagado sem texto, aceso com texto, parar enquanto responde', () => {
  assert.equal(estadoDoEnviar('', false), 'apagado')
  assert.equal(estadoDoEnviar('   ', false), 'apagado')
  assert.equal(estadoDoEnviar('Por que a Vale subiu?', false), 'aceso')
  assert.equal(estadoDoEnviar('', true), 'parar')
  assert.equal(estadoDoEnviar('mais', true), 'parar')
  assert.equal(mensagemParaOWhatsapp(''), 'oi')
  assert.equal(mensagemParaOWhatsapp('  Por que   a Vale  '), 'Por que a Vale')
})

test('o QR abre o mesmo link do WhatsApp que o resto do site', () => {
  assert.equal(QR_DO_WHATSAPP.link, linkDoWhatsapp())
  assert.ok(QR_DO_WHATSAPP.lado >= 21)
  assert.match(QR_DO_WHATSAPP.d, /^M0 0h7v1h-7z/) // o olho do canto superior esquerdo
})

test('o layout monta a moldura e tira o header, a régua e a barra flutuante', () => {
  const layout = ler('app/layouts/default.vue')
  const tpl = layout.slice(layout.indexOf('<template>'), layout.lastIndexOf('</template>'))
  for (const peca of ['<MolduraLateral', '<MolduraTopoCel', '<MolduraBarraCel', '<NuFooter', '<ChatPainel', '<ChatSeletor', '<CadastroFolha', '<NuRecado', '<NuConverse', '<EspiarAtivo', '<AssinaturaQuiz', '<ConsentBanner', '<NuSectionRail', '<NuRecadoFaixa'])
    assert.ok(tpl.includes(peca), peca)
  for (const saiu of ['<NuHeader', '<NuMarketTicker', '<ChatBarra'])
    assert.ok(!tpl.includes(saiu), saiu)
  // o rodapé mora dentro da coluna de conteúdo
  assert.ok(tpl.indexOf('<NuFooter') > tpl.indexOf('class="nmo__coluna"'))
  assert.ok(tpl.indexOf('<NuFooter') < tpl.indexOf('<MolduraBarraCel'))
})

test('as alturas do header e da régua antigos ficam em 0 (o que gruda encosta no alto)', () => {
  const tokens = ler('app/assets/css/tokens.css')
  assert.match(tokens, /--nuh-h: 0px;/)
  assert.match(tokens, /--nuh-h-normal: 0px;/)
  assert.match(tokens, /--nut-h: 0px;/)
})

test('os links do header antigo que o rodapé não tem continuam no HTML da lateral', () => {
  const lateral = ler('app/components/moldura/MolduraLateral.vue') + ler('app/components/moldura/MolduraConvite.vue')
  for (const to of ['to="/"', 'to="/busca"', 'to="/login"', 'to="/assinar?quiz=1&de=topo"']) assert.ok(lateral.includes(to), to)
  const menu = menuDaLateral(true).map((i) => i.to)
  for (const to of ['/carteira', '/teses']) assert.ok(menu.includes(to), to)
})

test('a caixa de conversa segue o contrato do chat: perguntar() com os portões, parar com o stop()', () => {
  const caixa = ler('app/components/nu/NuConversa.vue')
  assert.match(caixa, /painel\.perguntar\(t,/)
  assert.match(caixa, /chat\.stop\(\)/)
  assert.match(caixa, /linkDoWhatsapp\(undefined, mensagemParaOWhatsapp\(texto\.value\)\)/)
  // "Minha carteira" só para quem assina
  assert.match(caixa, /if \(assina\.value\) lista\.push\(\{ id: 'carteira'/)
})

test('a lateral soma o patrimônio como a /carteira, e a sessão que troca recarrega a aba', () => {
  const topo = readFileSync(new URL('../app/composables/useCarteiraNoTopo.ts', import.meta.url), 'utf8')
  // o /portfolio vai junto com o /today e a soma é a do montarAtivos (a renda fixa entra)
  assert.match(topo, /\/api\/backend\/portfolio'/)
  assert.match(topo, /montarAtivos\(inteira\?\.positions \?\? null, hoje\)/)
  const plugin = readFileSync(new URL('../app/plugins/sessao-trocou.client.ts', import.meta.url), 'utf8')
  // só quando havia sessão antes: entrar pela primeira vez não recarrega
  assert.match(plugin, /if \(!antigo \|\| novo === antigo\) return/)
  assert.match(plugin, /window\.location\.(assign|reload)/)
})

test('o lançador da conversa no canto: fora do Início e da Carteira, nunca onde a pessoa faz outra coisa', () => {
  for (const p of ['/rankings', '/ranking/maiores-dividend-yield', '/dividendos/agenda', '/asset/PETR4', '/calculadora/preco-teto', '/calculadoras', '/guias/como-investir', '/glossario', '/tese/a-fibra-virou-alvo', '/teses', '/fiis', '/setores', '/institucional/about', '/mcp']) assert.equal(temLancadorDaConversa(p), true, p)
  // o Início e a Carteira têm a caixa encaixada; a /conversa é a conversa; a /busca já é a pergunta
  for (const p of ['/', '/carteira', '/carteira/', '/dev/carteira-k1', '/conversa', '/dev/conversa', '/busca', '/login', '/assinar', '/assinar/obrigado', '/conta', '/avisos', '/institucional/terms', '/institucional/privacy', '/institucional/cookies']) assert.equal(temLancadorDaConversa(p), false, p)
  // a caixa em linha saiu das páginas e da moldura (08/12/2026)
  const layout = ler('app/layouts/default.vue')
  assert.doesNotMatch(layout, /<NuConversa/)
  assert.match(layout, /<ClientOnly><ChatCanto \/><\/ClientOnly>/)
  const caixa = ler('app/components/nu/NuConversa.vue')
  assert.doesNotMatch(caixa, /variante\?:|ncv--linha/)
})

test('o lançador cresce até o painel só com transform e opacity, e leva o que a página registrou', () => {
  const canto = ler('app/components/chat/ChatCanto.vue')
  // a forma: as barras esticam, os cantos andam; nada além de transform e opacity
  assert.match(canto, /quadros = de === 'pequeno' \? \[\{ transform: tr \}, \{ transform: 'none' \}\]/)
  assert.doesNotMatch(canto, /\.animate\(\[\{ (width|height|top|left|right|bottom|clip-path|border-radius)/)
  // os portões de sempre: o lançador só abre o painel (a pergunta passa pelo perguntar() do painel)
  assert.match(canto, /painel\.anexar\(p\.contexto\.chat\)/)
  assert.match(canto, /painel\.preencher\(p\.rascunho, true\)/)
  assert.doesNotMatch(canto, /\$fetch|useFetch/)
  // o painel: as sugestões e o chip da página; a entrada pela forma
  const painel = ler('app/components/chat/ChatPainel.vue')
  assert.match(painel, /sugestoesDaPagina\(daPagina\.value\)/)
  assert.match(painel, /<Transition :name="entrada">/)
  assert.match(painel, /\.cpn-morfo-enter-active \{ transition: opacity/)
})
