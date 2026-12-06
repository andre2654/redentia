/**
 * As peças da conversa montadas de verdade (05/12/2026): cada componente de
 * app/components/chat/pecas renderiza a fixture do brief sem erro nem aviso do
 * Vue, com os números já em pt-BR, o role="group" com o aria-label dos números
 * e a legenda como fala embaixo da peça. Mais o selo de reação e as escolhas.
 * Monta com o compilador de SFC do Vue (tests/montar-sfc.ts), sem Nuxt.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { globais, renderizar, urlDe } from './montar-sfc.ts'
import * as format from '../app/utils/format.ts'
import * as forma from '../app/utils/chat-forma.ts'
import * as tickerClass from '../app/utils/tickerClass.ts'
import * as portfolio from '../app/utils/portfolio.ts'
import * as corDoAtivo from '../app/utils/corDoAtivo.ts'

globais(format, forma, tickerClass, portfolio, corDoAtivo)

const FIX = JSON.parse(readFileSync(new URL('./fixtures/conversa-pecas.json', import.meta.url), 'utf8'))
const carregar = async (p: string) => (await import(urlDe(p))).default
const PecaMoldura = await carregar('app/components/chat/pecas/PecaMoldura.vue')
const ChatBandeira = await carregar('app/components/chat/ChatBandeira.vue')
const ChatPeca = await carregar('app/components/chat/pecas/ChatPeca.vue')
const NuAssetLogo = await carregar('app/components/nu/NuAssetLogo.vue')
const ChatLogoDoAtivo = await carregar('app/components/chat/ChatLogoDoAtivo.vue')
const registrados = { PecaMoldura, ChatBandeira, NuAssetLogo, ChatLogoDoAtivo }
const montar = (peca: unknown) => renderizar(ChatPeca, { peca }, registrados)
/** o texto visível, sem tags e com as entidades do Vue desfeitas */
const textoDe = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ')
const rotuloDe = (html: string) => (html.match(/role="group" aria-label="([^"]*)"/)?.[1] ?? '').replace(/&quot;/g, '"')

/** o que cada peça tem de mostrar (números formatados) */
const ESPERADO: Record<string, string[]> = {
  cartao_de_indicador: ['R$ 184.320', '+0,80%', 'hoje', '+2,10%', '42%', 'Renda fixa', 'HGLG11', '+1,90%', '-1,40%', 'B3 · 05/12 14h32'],
  comparativo: ['PETR4', 'PRIO3', 'R$ 38,40', 'R$ 41,15', '+12,40%', '-3,10%', 'R$ 5,90', 'R$ 0', 'não tem'],
  calendario_de_proventos: ['R$ 1.148,60', '4 pagamentos', '1 já recebido', 'ITSA4', 'R$ 212,40', 'recebido', 'R$ 420'],
  mapa_de_calor: ['HGLG11', '+1,90%', 'VALE3', '-1,40%', '-0,10%'],
  grafico_de_linha: ['R$ 142 mil → R$ 184 mil', 'jan', 'dez'],
  ranking: ['HGLG11', '0,92%', 'MXRF11', '0,74%'],
  linha_do_tempo: ['Seg', 'Minério cai 4% na China', 'Banco corta preço-alvo'],
  cartao_de_noticia: ['Analistas revisam projeções para mineradoras', 'Fonte ilustrativa · qui 16h10'],
  faixa_de_cenario: ['R$ 171.000', 'R$ 189.000', 'R$ 204.000', 'Caso central', '12 meses', 'Projeção, não previsão.'],
  barra_de_meta: ['R$ 77.400', 'de R$ 100.000', '77%', 'Faltam R$ 22.600'],
  retrospectiva: ['+2,40%', 'R$ 4.310 a mais que em outubro', '4 aportes', 'seu melhor mês desde julho!'],
  tabela_curta: ['BOVA11 (0,10% a.a.)', 'R$ 18', 'R$ 410', 'Total', 'R$ 449'],
}

for (const [tipo, numeros] of Object.entries(ESPERADO)) {
  test(`a peça ${tipo} monta com os números do brief`, async () => {
    const peca = FIX[tipo]
    const html = await montar(peca)
    const texto = textoDe(html)
    for (const n of numeros) assert.ok(texto.includes(n), `${tipo}: falta "${n}" em: ${texto}`)
    // o grupo acessível, com o título e ao menos um número
    const rotulo = rotuloDe(html)
    assert.ok(rotulo.includes(peca.titulo), `${tipo}: aria-label sem o título: ${rotulo}`)
    assert.match(rotulo, /\d/)
    // a legenda é a fala embaixo da peça
    if (peca.legenda) assert.match(html, new RegExp(`class="cpc__legenda"[^>]*>${peca.legenda.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}<`))
  })
}

test('os gráficos levam <title>; a bandeira sai fincada onde o brief manda', async () => {
  const linha = await montar(FIX.grafico_de_linha)
  assert.match(linha, /<title>Gráfico de linha, Patrimônio · 12 meses: R\$ 142 mil → R\$ 184 mil<\/title>/)
  assert.match(linha, /class="pln__bandeira"[\s\S]*?class="cbd"/)
  // a série subiu: a bandeira verde sobre o carvão
  assert.match(linha, /fill="var\(--nu-green-soft\)"/)
  const caiu = await montar({ ...FIX.grafico_de_linha, resumo: undefined, pontos: [{ x: 'a', y: 10 }, { x: 'b', y: 8 }] })
  assert.match(caiu, /fill="var\(--nu-red-soft\)"/)
  assert.ok(textoDe(caiu).includes('10 → 8') || textoDe(caiu).includes('R$ 10 → R$ 8'))
  const meta = await montar(FIX.barra_de_meta)
  assert.equal((meta.match(/class="cbd/g) ?? []).length, 2, 'a da vez e a da chegada')
  assert.match(meta, /cbd--apagada/)
  const batida = await montar({ ...FIX.barra_de_meta, atual: 100000 })
  assert.doesNotMatch(batida, /cbd--apagada/)
  assert.ok(textoDe(batida).includes('Meta alcançada'))
  assert.match(await montar(FIX.faixa_de_cenario), /class="pcn__bandeira"/)
  // o primeiro do ranking é ativo: a bandeira sai da casa do número e fica fincada no ícone
  assert.match(await montar(FIX.ranking), /class="prk__bandeira"[^>]*>\s*<svg class="cbd"/)
  // sem ativo no primeiro, a bandeira segue na casa do número
  assert.match(await montar({ ...FIX.ranking, itens: [{ rotulo: 'CDBs e caixinhas', valor: 1 }, ...FIX.ranking.itens] }), /class="prk__pos"[^>]*>\s*<svg class="cbd"/)
  assert.match(await montar(FIX.retrospectiva), /class="prt__fundo"/)
  const prov = await montar(FIX.calendario_de_proventos)
  assert.equal((prov.match(/class="ppr__pago"/g) ?? []).length, 1)
})

test('a bandeirinha nunca é espelhada nem invertida', () => {
  const dir = new URL('../app/components/chat/', import.meta.url)
  const arquivos = [...readdirSync(dir).filter((n) => n.endsWith('.vue')), ...readdirSync(new URL('pecas/', dir)).map((n) => `pecas/${n}`)]
  for (const n of arquivos) {
    const src = readFileSync(new URL(n, dir), 'utf8')
    assert.doesNotMatch(src, /scaleX\(-1\)|scale\(-1|rotate\(180deg\)|scaleY\(-1\)/, n)
  }
})

test('peça de tipo desconhecido não desenha nada', async () => {
  assert.match(await montar({ tipo: 'grafico_3d', titulo: 'x' }), /^<!--[^>]*-->$/)
})

test('as peças só usam cor de token (var(--nu-*))', () => {
  const dir = new URL('../app/components/chat/pecas/', import.meta.url)
  for (const n of [...readdirSync(dir), '../ChatBandeira.vue', '../ChatEscolhas.vue']) {
    const src = readFileSync(new URL(n, dir), 'utf8')
    assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b(?![^<]*<\/title>)|rgba?\(/, n)
    assert.doesNotMatch(src, /:global\(/, n)
    assert.doesNotMatch(src, / — /, `${n}: travessão`)
  }
})

test('as escolhas: botão de 44px, o escolhido marcado e o conjunto desligado', async () => {
  const ChatEscolhas = await carregar('app/components/chat/ChatEscolhas.vue')
  const botoes = { botoes: [{ rotulo: 'Sim' }, { rotulo: 'Agora não', envia: 'não, valeu' }] }
  const ativo = await renderizar(ChatEscolhas, { botoes, ativo: true })
  assert.equal((ativo.match(/<button/g) ?? []).length, 2)
  assert.doesNotMatch(ativo, /disabled/)
  const feito = await renderizar(ChatEscolhas, { botoes, ativo: true, escolha: 'não, valeu' })
  assert.equal((feito.match(/disabled/g) ?? []).length, 2)
  assert.match(feito, /ces__botao--escolhido[^>]*aria-pressed="true"[^>]*>Agora não</)
  const lista = await renderizar(ChatEscolhas, { lista: { chamada: 'Ver opções', itens: [{ rotulo: 'Como está minha carteira', descricao: 'o cartão de hoje' }, { rotulo: 'Proventos do mês' }] }, ativo: false })
  assert.match(lista, /role="group" aria-label="Ver opções"/)
  assert.ok(textoDe(lista).includes('o cartão de hoje'))
  assert.equal((lista.match(/disabled/g) ?? []).length, 2, 'resposta antiga: desligada')
  const src = readFileSync(new URL('../app/components/chat/ChatEscolhas.vue', import.meta.url), 'utf8')
  assert.match(src, /\.ces__botao \{\s*min-height: 44px/)
  assert.match(src, /\.ces__item \{\s*min-height: 44px/)
})

test('o selo da reação e a data na fonte, no ChatMensagem', () => {
  const src = readFileSync(new URL('../app/components/chat/ChatMensagem.vue', import.meta.url), 'utf8')
  assert.match(src, /class="cms__reacao" role="img" :aria-label="`A Aportou reagiu com \$\{msg\.reacao\}`"/)
  assert.match(src, /const dia = diaMesDaFonte\(c\.publishedAt\)/)
  // o aviso de IA e as continuações seguem onde estavam
  const painel = readFileSync(new URL('../app/components/chat/ChatPainel.vue', import.meta.url), 'utf8')
  assert.match(painel, /Resposta gerada por IA\. Não é recomendação de compra ou venda\./)
  assert.match(src, /v-if="mostrarFollowups && msg\.followups\.length" class="cms__segue"/)
})

test('o ícone do ativo entra em toda peça que cita ativo, e só nela (06/12/2026)', async () => {
  const icones = (html: string) => (html.match(/class="cld[ "]/g) ?? []).length
  assert.equal(icones(await montar(FIX.calendario_de_proventos)), 4)
  assert.equal(icones(await montar(FIX.ranking)), 4)
  assert.equal(icones(await montar(FIX.mapa_de_calor)), 8)
  assert.equal(icones(await montar(FIX.comparativo)), 2)
  assert.equal(icones(await montar(FIX.cartao_de_indicador)), 3)
  assert.equal(icones(await montar(FIX.linha_do_tempo)), 1, 'VALE3 no título')
  // a tabela do brief mistura BOVA11 com "FIIs (taxa de gestão)": sem ícone nenhum, para não desalinhar
  assert.equal(icones(await montar(FIX.tabela_curta)), 0)
  const soAtivos = await montar({ ...FIX.tabela_curta, linhas: [{ rotulo: 'BOVA11 (0,10% a.a.)', valor: 18, unidade: 'brl' }, { rotulo: 'IVVB11', valor: 21, unidade: 'brl' }, { rotulo: 'Total', valor: 39, unidade: 'brl', total: true }] })
  assert.equal(icones(soAtivos), 2)
  assert.equal((soAtivos.match(/class="ptb__icone"/g) ?? []).length, 3, 'o total guarda a casa vazia')
  // notícia e linha do tempo só com ticker no título
  assert.equal(icones(await montar(FIX.cartao_de_noticia)), 0)
  assert.equal(icones(await montar({ ...FIX.cartao_de_noticia, titulo: 'PETR4 sobe com o petróleo' })), 1)
  assert.equal(icones(await montar({ ...FIX.linha_do_tempo, titulo: 'A semana do mercado' })), 0)

  // "CDBs e caixinhas" no ranking: sem ícone, mas com a casa vazia para o rótulo alinhar
  const misto = await montar({ ...FIX.ranking, itens: [...FIX.ranking.itens, { rotulo: 'CDBs e caixinhas', valor: 0.5 }] })
  assert.equal(icones(misto), 4)
  assert.equal((misto.match(/class="prk__icone"/g) ?? []).length, 5)
  // ranking sem nenhum ativo fica como era: sem casa de ícone
  const semAtivo = await montar({ ...FIX.ranking, itens: [{ rotulo: 'CDBs e caixinhas', valor: 1 }, { rotulo: 'Renda fixa', valor: 0.8 }] })
  assert.equal(icones(semAtivo), 0)
  assert.doesNotMatch(semAtivo, /class="prk__icone"/)
  // no indicador, "Renda fixa" é segmento (sem ícone); a linha que não é ativo guarda a casa
  const ind = await montar({ ...FIX.cartao_de_indicador, linhas: [...FIX.cartao_de_indicador.linhas, { rotulo: 'CDBs e caixinhas', valor: 0.3 }] })
  assert.equal(icones(ind), 3)
  assert.equal((ind.match(/class="pin__icone"/g) ?? []).length, 4)

  // o ícone é enfeite (o ticker está escrito ao lado): alt vazio (o SSR escreve `alt` sem valor) e fora da árvore acessível
  const prov = await montar(FIX.calendario_de_proventos)
  assert.match(prov, /<span class="nal" aria-hidden="true"[^>]*><img src="https:\/\/icons\.brapi\.dev\/icons\/ITSA4\.svg" alt(="")? class="nal__img"/)
})

test('pareceTicker: conservadora; tickerNoTexto só acha a forma da B3 em caixa alta', () => {
  const { pareceTicker, tickerNoTexto } = tickerClass
  for (const [r, t] of [['PETR4', 'PETR4'], ['HGLG11', 'HGLG11'], ['BOVA11 (0,10% a.a.)', 'BOVA11'], ['BTC', 'BTC'], ['DOGE', 'DOGE'], ['Tesouro IPCA+ 2035', 'Tesouro IPCA+ 2035'], ['B3SA3', 'B3SA3']] as const) {
    assert.equal(pareceTicker(r), t, r)
  }
  for (const r of ['CDBs e caixinhas', 'Renda fixa', 'Total', 'Ações', 'FIIs (taxa de gestão)', 'Petr4', 'sol', 'Caixa', 'CDI', 'IPCA', '']) {
    assert.equal(pareceTicker(r), null, r)
  }
  assert.equal(tickerNoTexto('VALE3 · -6,1% na semana'), 'VALE3')
  assert.equal(tickerNoTexto('Por que a PETR4 subiu hoje'), 'PETR4')
  assert.equal(tickerNoTexto('Analistas revisam projeções para mineradoras'), null)
  assert.equal(tickerNoTexto('O SOL de 2025 e o Ibovespa'), null)
})
