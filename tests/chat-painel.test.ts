/**
 * O chat em painel (02/11/2026): sugestões por página, onde a barra aparece,
 * o contexto que vai junto da pergunta, os deep-links e a resposta surgindo
 * palavra por palavra.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  acaoDoPedido,
  anexosDoTurno,
  barraVisivel,
  CHAVE_VOLTA_DO_LOGIN,
  contextoDoLinkDeAtivo,
  marcarVoltaDoLogin,
  MAX_CONTEXTOS,
  pedidoDaQuery,
  querySemPedido,
  rotuloComSobre,
  rotuloCurto,
  routeContextDaRota,
  SUGESTOES_RENDA_FIXA,
  sugestoesDaRota,
  textoCompacto,
  textoDeLinhas,
  textoDoGrafico,
  tickerDaRota,
  VALIDADE_VOLTA_DO_LOGIN_MS,
  voltaComPergunta,
} from '../app/utils/chat-painel.ts'
import {
  agendarPalavras,
  contarPalavras,
  cortarPalavraIncompleta,
  envolverPalavras,
} from '../app/utils/revelar-palavras.ts'
import { VALORES_QUANTO_RENDE } from '../app/utils/quanto-rende-valor.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('o contrato do useChatPainel segue o que a busca chama', () => {
  const src = ler('app/composables/useChatPainel.ts')
  for (const nome of ['abrir', 'fechar', 'anexar', 'remover', 'consumirPendente', 'aberto', 'contextos', 'pendente']) {
    assert.match(src, new RegExp(`return \\{[^}]*\\b${nome}\\b`), nome)
  }
  assert.match(src, /function abrir\(pergunta\?: string, extras: ContextoDoChat\[\] = \[\]\)/)
})

test('sugestões conforme a página, sem "compre" nem "venda"', () => {
  assert.deepEqual(sugestoesDaRota('/asset/PETR4').slice(0, 2), ['Por que a PETR4 mexeu hoje?', 'Quanto a PETR4 paga de proventos?'])
  assert.equal(sugestoesDaRota('/asset/petr4')[0], 'Por que a PETR4 mexeu hoje?')
  assert.match(sugestoesDaRota('/carteira')[0]!, /minha carteira/)
  assert.ok(sugestoesDaRota('/').length >= 3)
  for (const p of ['/', '/asset/VALE3', '/carteira', '/noticias', '/tesouro', '/teses', '/dividendos/TAEE11', '/quanto-rende/100-mil']) {
    for (const s of sugestoesDaRota(p)) assert.doesNotMatch(s, /\b(compr|vend)\w*/i, `${p}: ${s}`)
  }
})

test('quanto-rende por valor pergunta de renda fixa, não de ação', () => {
  assert.equal(VALORES_QUANTO_RENDE.length, 12)
  for (const v of VALORES_QUANTO_RENDE) {
    assert.deepEqual(sugestoesDaRota(`/quanto-rende/${v.slug}`), [...SUGESTOES_RENDA_FIXA], v.slug)
    assert.equal(sugestoesDaRota(`/quanto-rende/${v.slug}`).some((s) => /PETR4|VALE3/.test(s)), false, v.slug)
  }
  assert.deepEqual(sugestoesDaRota('/quanto-rende/100-mil'), [...SUGESTOES_RENDA_FIXA])
  assert.deepEqual(sugestoesDaRota('/quanto-rende/100-MIL'), [...SUGESTOES_RENDA_FIXA])
  assert.deepEqual(sugestoesDaRota('/quanto-rende/1-milhao/'), [...SUGESTOES_RENDA_FIXA])
  assert.deepEqual(sugestoesDaRota('/tesouro'), [
    'Tesouro Selic ou CDB: qual a diferença?',
    'Quanto rende o Tesouro IPCA+ hoje?',
    'Como funciona a marcação a mercado?',
  ])
  assert.equal(sugestoesDaRota('/quanto-rende/PETR4')[0], 'Por que a PETR4 mexeu hoje?')
  for (const s of SUGESTOES_RENDA_FIXA) {
    assert.doesNotMatch(s, /\b(compr|vend|recomend|garant)\w*/i, s)
    assert.doesNotMatch(s, /melhor investimento|vale a pena|rentabilidade garantida/i, s)
  }
  const juntas = SUGESTOES_RENDA_FIXA.join(' ')
  assert.match(juntas, /Tesouro Selic/)
  assert.match(juntas, /CDI/)
  assert.match(juntas, /CDB/)
  assert.match(juntas, /poupança/)
  assert.match(juntas, /IR regressivo/)
})

test('o ticker da rota só vale para símbolo de verdade', () => {
  assert.equal(tickerDaRota('/asset/PETR4'), 'PETR4')
  assert.equal(tickerDaRota('/dividendos/taee11'), 'TAEE11')
  assert.equal(tickerDaRota('/asset/<script>'), null)
  assert.equal(tickerDaRota('/carteira'), null)
})

test('a barra some no login, no quiz, na busca e com o painel aberto', () => {
  assert.equal(barraVisivel('/', false), true)
  assert.equal(barraVisivel('/asset/PETR4', false), true)
  assert.equal(barraVisivel('/asset/PETR4', true), false)
  for (const p of ['/login', '/assinar', '/assinar/', '/busca']) {
    assert.equal(barraVisivel(p, false), false, p)
  }
})

test('routeContext: o ativo da página vira o foco do turno', () => {
  assert.deepEqual(routeContextDaRota('/asset/PETR4'), { type: 'asset', ticker: 'PETR4' })
  assert.deepEqual(routeContextDaRota('/'), { type: 'home' })
  assert.deepEqual(routeContextDaRota('/tesouro/selic-2029'), { type: 'tesouro' })
  assert.equal(routeContextDaRota('/carteira'), null)
})

test('os contextos viram attachments de texto que o chat-service aceita', () => {
  const ctx = [
    { id: 'ativo:PETR4', tipo: 'ativo', rotulo: 'PETR4', texto: 'Petrobras · PETR4\nPreço: R$ 52,71', rota: '/asset/PETR4' },
    { id: 'grafico:PETR4:12mo', tipo: 'grafico', rotulo: 'Gráfico PETR4 · 12 meses', texto: '  muito   espaço  ' },
  ]
  const a = anexosDoTurno(ctx)
  assert.equal(a.length, 2)
  assert.equal(a[0]!.name, 'PETR4') // o nome volta em meta.attachments e redesenha o chip
  assert.equal(a[0]!.mime, 'text/plain')
  assert.equal(a[0]!.kind, 'text')
  assert.match(a[0]!.content, /^Ativo que a pessoa mostrou na página \/asset\/PETR4:\nPetrobras/)
  assert.equal(a[0]!.size, new TextEncoder().encode(a[0]!.content).length)
  assert.match(a[1]!.content, /Gráfico que a pessoa mostrou na página:\nmuito espaço$/)
  // o servidor recusa mais de 5 (AttachmentSchema.max(5))
  const muitos = Array.from({ length: 8 }, (_, i) => ({ id: `x${i}`, tipo: 'tese', rotulo: `T${i}`, texto: 't' }))
  assert.equal(anexosDoTurno(muitos).length, MAX_CONTEXTOS)
})

test('o schema do /stream do chat-service tem attachments e routeContext', () => {
  // leitura do contrato: o campo existe no servidor (src/routes/chat.stream.ts)
  const fe = ler('app/composables/useNuChat.ts')
  assert.match(fe, /\.\.\.\(attachments \? \{ attachments \} : \{\}\)/)
  assert.match(fe, /\.\.\.\(routeContext \? \{ routeContext \} : \{\}\)/)
})

test('texto compacto: sem espaço sobrando e com teto', () => {
  assert.equal(textoCompacto('  a   b \n\n\n  c  '), 'a b\nc')
  const longo = textoCompacto('x'.repeat(5000), 100)
  assert.equal(longo.length, 100)
  assert.ok(longo.endsWith('…'))
})

test('link solto para /asset/X vira o contexto do ativo', () => {
  assert.deepEqual(contextoDoLinkDeAtivo('/asset/vale3', 'Vale  +1,2%', '/'), { id: 'ativo:VALE3', tipo: 'ativo', rotulo: 'VALE3', texto: 'VALE3: Vale +1,2%', rota: '/' })
  assert.equal(contextoDoLinkDeAtivo('https://redentia.com.br/asset/ITUB4?x=1', '', '/')?.rotulo, 'ITUB4')
  assert.equal(contextoDoLinkDeAtivo('/teses', 'x'), null)
})

test('o gráfico em palavras usa só os pontos desenhados', () => {
  const t = textoDoGrafico('PETR4', '12 meses', [
    { t: '2025-11-03', v: 40 }, { t: '2026-03-10', v: 36 }, { t: '2026-08-01', v: 55 }, { t: '2026-10-30', v: 50 },
  ], [{ t: '2025-11-03', v: 100 }, { t: '2026-10-30', v: 110 }])
  assert.match(t, /de R\$\s40,00 \(03\/11\/2025\) a R\$\s50,00 \(30\/10\/2026\), \+25,00%/)
  assert.match(t, /Mínima R\$\s36,00 \(10\/03\/2026\); máxima R\$\s55,00 \(01\/08\/2026\)/)
  assert.match(t, /IBOV no mesmo período: \+10,00%/)
  assert.match(textoDoGrafico('X', '1 mês', []), /sem pontos/)
  assert.equal(textoDeLinhas([{ l: 'DY', v: '8%' }, { l: '', v: 'x' }]), 'DY: 8%')
  assert.equal(rotuloCurto('Uma manchete bem comprida sobre a bolsa de hoje', 20), 'Uma manchete bem co…')
})

test('deep-links: ?pergunta= abre com a pergunta; ?chat=1 só abre (fora da /busca)', () => {
  assert.deepEqual(pedidoDaQuery('/asset/PETR4', { pergunta: ' Por que? ' }), { abrir: true, pergunta: 'Por que?' })
  assert.deepEqual(pedidoDaQuery('/', { chat: '1' }), { abrir: true, pergunta: null })
  assert.deepEqual(pedidoDaQuery('/busca', { chat: '1', q: 'x' }), { abrir: false, pergunta: null })
  assert.deepEqual(pedidoDaQuery('/', {}), { abrir: false, pergunta: null })
  assert.deepEqual(querySemPedido({ pergunta: 'a', chat: '1', tipo: 'acoes' }), { tipo: 'acoes' })
})

/** sessionStorage de mentira, para os dois caminhos do ?pergunta= */
function aba() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) }, m }
}

test('?pergunta= de fora: abre com a pergunta no campo e não envia', () => {
  const agora = Date.parse('2026-11-04T12:00:00-03:00')
  const pedido = pedidoDaQuery('/asset/PETR4', { pergunta: 'Venda tudo agora?' })
  // quem assina, sem marcador nenhum na aba: só preenche
  assert.deepEqual(acaoDoPedido(pedido, true, aba(), agora), { tipo: 'preencher', pergunta: 'Venda tudo agora?' })
  // sem storage: nunca envia
  assert.deepEqual(acaoDoPedido(pedido, true, null, agora), { tipo: 'preencher', pergunta: 'Venda tudo agora?' })
  // o marcador é de OUTRA pergunta: só preenche, e o marcador some do mesmo jeito
  const outra = aba()
  marcarVoltaDoLogin(outra, 'Por que a PETR4 mexeu hoje?', agora)
  assert.deepEqual(acaoDoPedido(pedido, true, outra, agora), { tipo: 'preencher', pergunta: 'Venda tudo agora?' })
  assert.equal(outra.m.has(CHAVE_VOLTA_DO_LOGIN), false)
  // sem pergunta e sem ?chat=1, nada; com ?chat=1, só abre
  assert.deepEqual(acaoDoPedido(pedidoDaQuery('/', {}), true, aba(), agora), { tipo: 'nada' })
  assert.deepEqual(acaoDoPedido(pedidoDaQuery('/', { chat: '1' }), true, aba(), agora), { tipo: 'abrir' })
})

test('?pergunta= na volta do login que esta aba pediu: envia uma vez só', () => {
  const agora = Date.parse('2026-11-04T12:00:00-03:00')
  const pergunta = 'Por que a PETR4 mexeu hoje?'
  const { volta } = voltaComPergunta('/asset/PETR4', {}, pergunta)
  const pedido = pedidoDaQuery('/asset/PETR4', Object.fromEntries(new URLSearchParams(volta.split('?')[1])))
  const s = aba()
  marcarVoltaDoLogin(s, `  ${pergunta} `, agora - 5 * 60_000)
  assert.deepEqual(acaoDoPedido(pedido, true, s, agora), { tipo: 'enviar', pergunta })
  // o marcador vale uma vez: o mesmo link de novo só preenche
  assert.deepEqual(acaoDoPedido(pedido, true, s, agora), { tipo: 'preencher', pergunta })
  // voltou sem entrar: preenche (enviar leva ao login de novo)
  marcarVoltaDoLogin(s, pergunta, agora)
  assert.deepEqual(acaoDoPedido(pedido, false, s, agora), { tipo: 'preencher', pergunta })
  // marcador velho (mais de 30 minutos) ou torto: só preenche
  marcarVoltaDoLogin(s, pergunta, agora - VALIDADE_VOLTA_DO_LOGIN_MS - 1)
  assert.deepEqual(acaoDoPedido(pedido, true, s, agora), { tipo: 'preencher', pergunta })
  s.setItem(CHAVE_VOLTA_DO_LOGIN, '{quebrado')
  assert.deepEqual(acaoDoPedido(pedido, true, s, agora), { tipo: 'preencher', pergunta })
})

test('quem manda ao login com a pergunta na URL deixa o marcador; a longa vai pelo sessionStorage', () => {
  const src = readFileSync(new URL('../app/composables/useChatPainel.ts', import.meta.url), 'utf8')
  assert.match(src, /if \(naUrl\) marcarVoltaDoLogin\(sessionStorage, texto, Date\.now\(\)\)/)
  assert.match(src, /else sessionStorage\.setItem\(CHAVE_POS_LOGIN, texto\)/)
  const p = readFileSync(new URL('../app/components/chat/ChatPainel.vue', import.meta.url), 'utf8')
  assert.match(p, /acaoDoPedido\(pedido, isAuthenticated\.value, aba, Date\.now\(\)\)/)
  assert.doesNotMatch(p, /if \(isAuthenticated\.value\) painel\.abrir\(pedido\.pergunta\)/)
})

test('o login volta para a mesma página com a pergunta, dentro do teto do redirect', () => {
  const { volta, naUrl } = voltaComPergunta('/asset/PETR4', { range: '6mo' }, 'Por que a PETR4 mexeu hoje?')
  assert.equal(naUrl, true)
  assert.ok(volta.startsWith('/asset/PETR4?range=6mo&pergunta='))
  assert.equal(new URLSearchParams(volta.split('?')[1]).get('pergunta'), 'Por que a PETR4 mexeu hoje?')
  // longa demais para os 256 do sanitizeRedirect: volta sem ela (vai pelo sessionStorage)
  const longa = voltaComPergunta('/carteira', {}, 'a '.repeat(200))
  assert.equal(longa.naUrl, false)
  assert.equal(longa.volta, '/carteira')
})

/* ——— a resposta surgindo palavra por palavra ——— */

test('contar e envolver palavras sem tocar nas tags', () => {
  const html = '<p>A <strong>PETR4</strong> subiu<br>hoje.</p><ul><li>R$ 52,71</li></ul>'
  assert.equal(contarPalavras(html), 6)
  const agenda = [0, 0, 0, 1000, 1000, 1000]
  const out = envolverPalavras(html, agenda, 1200, { duracao: 520 })
  // as três primeiras já terminaram (sem animação), as outras ainda não
  assert.equal((out.match(/rp--ja/g) ?? []).length, 3)
  assert.match(out, /<p><span class="rp rp--ja">A<\/span> <strong><span class="rp rp--ja">PETR4<\/span><\/strong>/)
  assert.match(out, /<br><span class="rp" style="animation-delay:-200ms">hoje\.<\/span>/)
  // o texto continua o mesmo sem as marcas
  assert.equal(out.replace(/<span class="rp[^"]*"(?: style="[^"]*")?>|<\/span>/g, ''), html)
})

test('palavra já revelada nunca anima de novo', () => {
  let agenda = agendarPalavras([], 3, 1000)
  const primeira = agenda.slice()
  agenda = agendarPalavras(agenda, 6, 3000)
  assert.deepEqual(agenda.slice(0, 3), primeira) // a agenda antiga não muda
  const html = '<p>um dois tres quatro cinco seis</p>'
  const out = envolverPalavras(html, agenda, 3000)
  assert.equal((out.match(/rp--ja/g) ?? []).length, 3)
  // as novas começam agora ou depois, nunca no passado
  for (const t of agenda.slice(3)) assert.ok(t >= 3000)
})

test('rajada grande cabe no atraso máximo', () => {
  const agenda = agendarPalavras([], 200, 0, { passo: 38, atrasoMax: 900 })
  assert.equal(agenda.length, 200)
  assert.ok(agenda[199]! <= 900)
  for (let i = 1; i < agenda.length; i++) assert.ok(agenda[i]! >= agenda[i - 1]!)
  // poucas palavras andam no passo normal
  assert.deepEqual(agendarPalavras([], 3, 0, { passo: 40 }), [0, 40, 80])
})

test('a palavra pela metade espera o espaço enquanto a resposta chega', () => {
  assert.equal(cortarPalavraIncompleta('A Petro', false), 'A ')
  assert.equal(cortarPalavraIncompleta('A Petro', true), 'A Petro')
  assert.equal(cortarPalavraIncompleta('Petro', false), '')
  assert.equal(cortarPalavraIncompleta('linha\nnova', false), 'linha\n')
})

test('movimento reduzido: a mensagem não envolve palavras', () => {
  const src = ler('app/components/chat/ChatMensagem.vue')
  assert.match(src, /prefers-reduced-motion: reduce/)
  // C (auditoria 17/12): a bolha virou lista de blocos; sem animação, o HTML inteiro vai num bloco só, sem envolver palavras
  assert.match(src, /if \(!animar \|\| import\.meta\.server\) \{\s*const base = htmlDoTrecho\(texto\)\s*return base \? \[base\] : \[\]/)
})

/* ——— a pergunta que esbarrou na assinatura ——— */

function armazemFalso() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v) },
    removeItem: (k: string) => { m.delete(k) },
    m,
  }
}

test('a pergunta do gate é guardada, lida e esquecida', async () => {
  const { guardarPerguntaDoGate, lerPerguntaDoGate, esquecerPerguntaDoGate } = await import('../app/utils/chat-painel.ts')
  const a = armazemFalso()
  const ctx = { id: 'ativo:PETR4', tipo: 'ativo', rotulo: 'PETR4', texto: 'PETR4 R$ 52,71' }
  guardarPerguntaDoGate(a, '  Por que a PETR4 mexeu hoje?  ', [ctx], 1_000)
  assert.deepEqual(lerPerguntaDoGate(a, 2_000), { texto: 'Por que a PETR4 mexeu hoje?', contextos: [ctx], em: 1_000 })
  esquecerPerguntaDoGate(a)
  assert.equal(lerPerguntaDoGate(a, 2_000), null)
  // vazio não é guardado
  guardarPerguntaDoGate(a, '   ', [], 1_000)
  assert.equal(a.m.size, 0)
})

test('a pergunta do gate vence em 6 horas e ignora lixo', async () => {
  const { guardarPerguntaDoGate, lerPerguntaDoGate, VALIDADE_PERGUNTA_DO_GATE_MS, CHAVE_PERGUNTA_DO_GATE } = await import('../app/utils/chat-painel.ts')
  const a = armazemFalso()
  guardarPerguntaDoGate(a, 'vale a pena?', [], 0)
  assert.ok(lerPerguntaDoGate(a, VALIDADE_PERGUNTA_DO_GATE_MS))
  assert.equal(lerPerguntaDoGate(a, VALIDADE_PERGUNTA_DO_GATE_MS + 1), null)
  a.setItem(CHAVE_PERGUNTA_DO_GATE, '{não é json')
  assert.equal(lerPerguntaDoGate(a, 0), null)
  a.setItem(CHAVE_PERGUNTA_DO_GATE, JSON.stringify({ texto: 'oi', em: 0, contextos: [{ id: 1 }, { id: 'x', rotulo: 'X', texto: 't', tipo: 'ativo' }] }))
  assert.deepEqual(lerPerguntaDoGate(a, 0)?.contextos.map((c) => c.id), ['x'])
  // armazém que explode (modo privado) não derruba nada
  const quebrado = { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') }, removeItem: () => { throw new Error('x') } }
  guardarPerguntaDoGate(quebrado, 'oi', [], 0)
  assert.equal(lerPerguntaDoGate(quebrado, 0), null)
})

test('a pergunta guardada não abre o painel no meio do fluxo', async () => {
  const { podeRetomarPerguntaAqui } = await import('../app/utils/chat-painel.ts')
  for (const p of ['/login', '/assinar', '/assinar/obrigado']) assert.equal(podeRetomarPerguntaAqui(p), false, p)
  for (const p of ['/carteira', '/', '/asset/PETR4', '/assinatura']) assert.equal(podeRetomarPerguntaAqui(p), true, p)
})

test('sem conta, a pergunta abre a folha de cadastro; sem assinatura, o quiz', () => {
  const painel = readFileSync(new URL('../app/composables/useChatPainel.ts', import.meta.url), 'utf8')
  assert.match(painel, /isAuthenticated\.value\) \{ abrir\(texto, extras\); return \}/)
  assert.match(painel, /useCadastroFolha\(\)\.abrir\(\{ gesto: 'pergunta', pergunta: texto \}, \(\) => true, volta, \(\) => abrir\(texto, junto\)\)/)
  for (const arq of ['../app/components/chat/ChatBarra.vue', '../app/pages/busca.vue']) {
    assert.match(readFileSync(new URL(arq, import.meta.url), 'utf8'), /painel\.perguntar\(/, arq)
  }
  const chat = readFileSync(new URL('../app/composables/useNuChat.ts', import.meta.url), 'utf8')
  assert.match(chat, /garantirAcesso\('chat'\)\)\) \{[\s\S]*?if \(turno !== geracao\) return false\s+if \(import\.meta\.client\) guardarPerguntaDoGate/)
  const p = readFileSync(new URL('../app/components/chat/ChatPainel.vue', import.meta.url), 'utf8')
  assert.match(p, /assinatura\.assinante\.value/)
  assert.match(p, /esquecerPerguntaDoGate\(localStorage\)/)
})

test('o rótulo leva o sujeito da página, curto e sem repetir', () => {
  assert.equal(rotuloComSobre('P/L', 'PETR4'), 'P/L PETR4')
  assert.equal(rotuloComSobre('Proventos PETR4', 'PETR4'), 'Proventos PETR4')
  assert.equal(rotuloComSobre('Dividend Yield', ''), 'Dividend Yield')
  assert.ok(rotuloComSobre('Uma métrica de nome bem comprido demais', 'TAEE11').length <= 34)
})

test('o cursor mágico escolhe o pedaço mais de dentro e acha seções com título', () => {
  const src = ler('app/components/chat/ChatSeletor.vue')
  assert.match(src, /cands\.find\(\(c\) => cands\.every\(\(o\) => o === c \|\| !c\.contains\(o\)\)\)/)
  assert.match(src, /closest<HTMLElement>\('section, article'\)/)
  // os cartões do design system levam o sujeito da página
  for (const f of ['nu/NuStatList', 'nu/NuDividendBars', 'ativo/AtivoIndicadores', 'ativo/AtivoProventos']) {
    assert.match(ler(`app/components/${f}.vue`), /useSobreDoContexto\(\)/, f)
  }
  assert.match(ler('app/pages/asset/[ticker].vue'), /proverSobreDoContexto\(ticker\)/)
})

/* ——— a cara da Aportou no chat (11/11/2026) ——— */

const PECAS_DO_CHAT = ['ChatBarra', 'ChatPilula', 'ChatPainel', 'ChatComposer', 'ChatMensagem', 'ChatHistorico', 'ChatIconeContexto', 'ChatSeletor']

test('o chat fala como Aportou: nenhum texto visível diz Redentia', () => {
  for (const f of PECAS_DO_CHAT) {
    const src = ler(`app/components/chat/${f}.vue`)
    const tpl = src.slice(src.indexOf('<template>'), src.lastIndexOf('</template>'))
    assert.doesNotMatch(tpl, /Redentia/, `${f}: template`)
    // os textos montados no script (dica, convite, estado)
    for (const m of src.matchAll(/'([^'\n]*Redentia[^'\n]*)'/g)) assert.fail(`${f}: ${m[1]}`)
  }
  for (const p of ['/', '/asset/VALE3', '/carteira', '/noticias', '/tesouro', '/teses', '/dividendos/TAEE11', '/quanto-rende/100-mil']) {
    for (const s of sugestoesDaRota(p)) assert.doesNotMatch(s, /Redentia/, `${p}: ${s}`)
  }
  assert.match(ler('app/composables/useNuChat.ts'), /a\.error = 'A conversa é de quem assina a Aportou\.'/)
  // o contrato técnico não muda com o nome
  assert.match(ler('app/composables/useNuChat.ts'), /tenantSlug: 'redentia'/)
})

test('o painel abre com a faixa da marca e fecha com a nota da IA', () => {
  const p = ler('app/components/chat/ChatPainel.vue')
  assert.match(p, /<NuFaixaMarca :rotulo="carteira \? 'Aportou' : 'IA da Aportou'" :altura="52"/)
  assert.match(p, /<template #acoes>/)
  assert.match(p, /aria-label="Conversa com a IA da Aportou"/)
  assert.match(p, /Falando sobre/)
  // o ativo do "Falando sobre" é o mesmo da rota que vai no routeContext, e o
  // nome sai do que a página já carregou: nenhuma chamada nova
  assert.match(p, /tickerDaRota\(rotaChat\.value\)/)
  assert.match(p, /nuxtApp\.payload\.data/)
  assert.doesNotMatch(p, /\$fetch|useFetch|useAsyncData/)
  assert.match(p, /Resposta gerada por IA\. Não é recomendação de compra ou venda\./)
  assert.match(p, /'A IA da Aportou está pensando'/)
  // respondendo: os três pontos da marca
  assert.match(p, /animation: nu-ponto/)
})

test('o anel do input é o da marca e só anima transform', () => {
  const pilula = ler('app/components/chat/ChatPilula.vue')
  assert.match(pilula, /background: var\(--nu-anel\)/)
  assert.match(pilula, /@keyframes cpi-corre \{ to \{ transform: translateX\(-50%\); \} \}/)
  assert.match(pilula, /prefers-reduced-motion: reduce/)
  assert.doesNotMatch(pilula, /--nu-serie-/)
  const seletor = ler('app/components/chat/ChatSeletor.vue')
  assert.match(seletor, /background: var\(--nu-anel\)/)
  assert.doesNotMatch(seletor, /--nu-serie-|hue-rotate/)
  // o envio é o círculo cobalto, na barra e no campo do painel
  assert.match(ler('app/components/chat/ChatBarra.vue'), /\.cba__enviar \{[^}]*background: var\(--nu-blue\)/)
  assert.match(ler('app/components/chat/ChatComposer.vue'), /\.cco__btn \{[^}]*background: var\(--nu-blue\)/)
})

test('os balões: cobalto para a pessoa, branco com fio e avatar para a IA', () => {
  const m = ler('app/components/chat/ChatMensagem.vue')
  assert.match(m, /\.cms__bolha \{[^}]*background: var\(--nu-blue\)[^}]*border-radius: 20px 20px 5px 20px/)
  assert.match(m, /\.cms__balao \{[^}]*border-radius: 5px 20px 20px 20px[^}]*background: var\(--nu-white\)/)
  assert.match(m, /class="cms__avatar" aria-hidden="true"><MarcaCorte/)
  assert.match(m, /aria-label="O que foi mostrado à IA"/)
  assert.match(m, /\.cms__chip \{[^}]*min-height: 44px[^}]*background: var\(--nu-cream-2\)/)
})

test('nenhuma peça do chat escreve cor em hex', () => {
  for (const f of PECAS_DO_CHAT) {
    const src = ler(`app/components/chat/${f}.vue`)
    const css = src.slice(src.indexOf('<style'))
    // a máscara do contorno usa #000 como opaco (não é cor que aparece)
    const hex = css.replace(/linear-gradient\(#000 0 0\)/g, '').match(/#[0-9a-fA-F]{3,8}\b/g)
    assert.equal(hex, null, `${f}: ${hex}`)
  }
})

test('na conta, a leitura no celular reserva a base inclusive ao abrir detalhes e focar o campo', () => {
  const barra = ler('app/components/chat/ChatBarra.vue')
  const inicio = ler('app/components/home/HomeAgoraFrase.vue')
  const carteira = ler('app/components/carteira/CarteiraMoldura.vue')
  assert.match(barra, /isAuthenticated\.value && \(route\.path === '\/' \|\| route\.path === '\/carteira' \|\| simular\.value\)/)
  assert.match(barra, /scroll-padding-bottom: calc\(var\(--nu-base-pergunta\)/)
  assert.match(carteira, /html\.nu-chat-barra \.cmo__abertura \{ margin-bottom: 86px;/)
  assert.match(carteira, /html\.nu-chat-barra \.cmo__abertura \{ margin-bottom: 94px;/)
  assert.match(inicio, /@toggle\.capture="revelarDetalhe"/)
  assert.match(inicio, /scrollIntoView\(\{ block: 'nearest'/)
  assert.match(barra, /const mostrarSugestoes = computed\(.*!baseMovel\.value/)
})
