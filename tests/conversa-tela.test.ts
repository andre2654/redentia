/**
 * A Conversa em tela cheia e no painel (X1Chat, X1ChatVazio, X1ChatPainel,
 * 07/12/2026): quando foi cada conversa, o título e as perguntas do estado
 * vazio (utils/conversa.ts), e a ligação da página /conversa com o painel.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { diaDaConversa, diaDoPregao, horaDaConversa, perguntasDaCarteira, perguntasDoPregao, quandoNoCabecalho, seloDaConversa, tituloDaConversa } from '../app/utils/conversa.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
// segunda, 07/12/2026, 15h no relógio de São Paulo (18h UTC)
const AGORA = new Date('2026-12-07T18:00:00Z')

test('quando foi: hoje, ontem, o dia da semana e depois a data, no relógio de São Paulo', () => {
  assert.equal(diaDaConversa('2026-12-07T13:42:00Z', AGORA), 'Hoje')
  // 01h30 UTC do dia 07 ainda é dia 06 em São Paulo
  assert.equal(diaDaConversa('2026-12-07T01:30:00Z', AGORA), 'Ontem')
  assert.equal(diaDaConversa('2026-12-03T15:00:00Z', AGORA), 'Quinta')
  assert.equal(diaDaConversa('2026-11-27T15:00:00Z', AGORA), '27/11')
  assert.equal(diaDaConversa(null, AGORA), '')
  assert.equal(diaDaConversa('lixo', AGORA), '')
  assert.equal(horaDaConversa('2026-12-07T13:42:00Z'), '10h42')
  assert.equal(horaDaConversa('2026-12-07T12:05:00Z'), '9h05')
  assert.equal(seloDaConversa('2026-12-07T13:42:00Z', AGORA), 'Hoje, 10h42')
  assert.equal(quandoNoCabecalho('2026-12-07T13:42:00Z', AGORA), 'hoje, 10h42')
  assert.equal(seloDaConversa(undefined, AGORA), '')
})

test('o título: o da sessão, senão a primeira pergunta, senão "Nova conversa"', () => {
  const msgs = [{ role: 'user', content: '  Quanto vou receber\n em dezembro? ' }, { role: 'assistant', content: 'R$ 856,06' }]
  assert.equal(tituloDaConversa('Proventos de dezembro', msgs), 'Proventos de dezembro')
  assert.equal(tituloDaConversa('   ', msgs), 'Quanto vou receber em dezembro?')
  assert.equal(tituloDaConversa(null, []), 'Nova conversa')
})

test('na sua carteira: só pergunta com número de verdade, sem recomendação', () => {
  assert.deepEqual(perguntasDaCarteira(null), [])
  const p = perguntasDaCarteira({
    carteiraPct: 0.16, diaValor: 437.17,
    maiorPeso: { nome: 'Vale', fracao: 0.43 },
    alerta: { ticker: 'BBDC4', nome: 'Bradesco', pct: -6.2, fracao: 0.3 },
    proventoDoDia: { valor: 120.5, tickers: ['MXRF11'] },
  })
  assert.equal(p.length, 3)
  assert.deepEqual(p[0], { texto: 'Por que a minha carteira subiu hoje?', apoio: '+R$ 437,17 hoje (+0,16%)', icone: 'carteira' })
  assert.deepEqual(p[1], { texto: 'Por que Bradesco caiu 6,2%?', apoio: 'A maior queda da sua carteira hoje', ticker: 'BBDC4' })
  // um de cada assunto: o dia, a atenção e os proventos (07/12/2026)
  assert.deepEqual(p[2], { texto: 'Quais proventos caíram hoje?', apoio: 'R$ 120,50 na conta', icone: 'calendario' })
  // fração acima de 100% (os outros andaram ao contrário) não vira "132%"
  const q = perguntasDaCarteira({ carteiraPct: -0.2, diaValor: -50, maiorPeso: { nome: 'Vale', fracao: 1.32 }, alerta: null, proventoDoDia: null }, AGORA)
  assert.equal(q[0]!.texto, 'Por que a minha carteira caiu hoje?')
  assert.equal(q[1]!.apoio, 'Foi quem mais pesou no dia')
  // sem provento hoje, a pergunta de todo mês: o que vem
  assert.equal(q[2]!.texto, 'Quanto vou receber de proventos em dezembro?')
  const r = perguntasDaCarteira({ carteiraPct: 0.1, diaValor: 10, maiorPeso: { nome: 'Vale', fracao: 0.4 }, alerta: null, proventoDoDia: null }, AGORA)
  assert.equal(r[1]!.apoio, '40% do resultado do dia')
  for (const x of [...p, ...q]) assert.doesNotMatch(x.texto, /compr|vend/i)
})

test('no pregão: o índice e quem mais mexeu nele, o lado do dia primeiro', () => {
  assert.deepEqual(perguntasDoPregao(null), [])
  const emp = (nome: string, ticker: string, pct: number, pontos: number) => ({ nome, ticker, tickers: [ticker], pct, pontos })
  const p = perguntasDoPregao({
    ibov: { pontos: 170285.4, pct: -0.24, data: '2026-12-04', asOf: null },
    pesos: { variacao: -0.24, soma: -400, confere: true, negativas: [emp('Itaú Unibanco', 'ITUB4', -2.38, -371)], positivas: [emp('Petrobras', 'PETR4', 1.03, 215)] },
  })
  assert.deepEqual(p.map((x) => x.texto), ['Por que a bolsa caiu 0,24%?', 'Por que Itaú Unibanco caiu 2,38%?', 'Por que Petrobras subiu 1,03%?'])
  assert.equal(p[0]!.apoio, 'Ibovespa em 170.285 pontos')
  assert.equal(p[1]!.apoio, 'Tirou 371 pontos do Ibovespa')
  assert.equal(diaDoPregao('2026-12-04'), 'sexta')
  assert.equal(diaDoPregao(null), '')
})

test('a /conversa: noindex, a caixa da página, e o painel não se desenha nela', () => {
  const pagina = ler('app/pages/conversa.vue')
  // a tela cheia não tem o lançador do canto (temLancadorDaConversa)
  assert.doesNotMatch(pagina, /conversaPropria/)
  assert.match(pagina, /robots: 'noindex, nofollow'/)
  assert.match(pagina, /<ChatTela \/>/)
  const tela = ler('app/components/chat/ChatTela.vue')
  // a caixa de escrever é a NuConversa da moldura, nos dois estados
  assert.match(tela, /<NuConversa encaixada :placeholder="placeholder" :sugestoes="false" \/>/)
  assert.match(tela, /<NuConversa :largura="760" placeholder="Responda ou pergunte" :sugestoes="false" \/>/)
  // o painel não abre por cima da tela cheia
  assert.match(tela, /watch\(\(\) => painel\.aberto\.value, \(a\) => \{ if \(a\) painel\.fechar\(\) \}\)/)
  // o visitante não recebe resposta: o convite abre a folha de conta, não o quiz
  assert.match(tela, /folha\.abrir\(\{ gesto: 'geral' \}, \(\) => true, '\/conversa'\)/)
  assert.doesNotMatch(tela, /\/assinar\?quiz=1/)
  // nada de sessão no HTML do servidor: o nome e as conversas só depois de montar
  assert.match(tela, /nome\.value = firstName\.value \?\? ''/)
  // o fundo é o bloco de rabiscos aprovado, estático
  assert.match(ler('app/components/chat/ChatFundo.vue'), /url\('\/img\/rabiscos-da-conversa\.svg'\)/)
  // a galeria do dev não existe fora do nuxi dev
  assert.match(ler('app/pages/dev/conversa.vue'), /if \(!import\.meta\.dev\) return abortNavigation/)
})
