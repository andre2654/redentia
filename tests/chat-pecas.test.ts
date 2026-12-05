/**
 * A forma das respostas da IA (05/12/2026, types/chat-pecas.ts): o contrato
 * das 12 peças conferido no cliente, o redutor dos eventos novos do fio
 * (peca, reacao, botoes, lista) e a forma que volta do histórico (meta.forma).
 * Peça malformada nunca quebra a conversa: é ignorada em silêncio.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  TIPOS_DE_PECA, aplicarEventoDeForma, botoesDoEvento, desenhoDaForma, ehPeca, ehReacao, formaDoBloco, formaDoMeta,
  emBolhas, listaDoEvento, motorDoBloco, motorDoEvento, temFormaParaDesenhar, textoDaEscolha, type MensagemComForma,
} from '../app/types/chat-pecas.ts'
import { itensDaResposta } from '../app/utils/chat-forma.ts'

const FIX = JSON.parse(readFileSync(new URL('./fixtures/conversa-pecas.json', import.meta.url), 'utf8')) as Record<string, unknown>
const pecas = TIPOS_DE_PECA.map((t) => FIX[t] as Record<string, unknown>)
const turno = (): { eu: MensagemComForma; ia: MensagemComForma } => ({ eu: { role: 'user', content: 'como tá minha carteira?' }, ia: { role: 'assistant', content: '' } })

test('as 12 peças do brief passam na conferência', () => {
  assert.equal(TIPOS_DE_PECA.length, 12)
  for (const p of pecas) assert.equal(ehPeca(p), true, String(p?.tipo))
})

test('peça malformada não passa (tipo, título e campos obrigatórios)', () => {
  const base = FIX.cartao_de_indicador as Record<string, unknown>
  const ruins: unknown[] = [
    null, 'peca', [], {}, { tipo: 'grafico_3d', titulo: 'x' },
    { ...base, titulo: '' }, { ...base, titulo: undefined }, { ...base, valor: '184320' }, { ...base, valor: Number.NaN },
    { ...base, unidade: 'usd' }, { ...base, linhas: [{ rotulo: 'X', valor: '1' }] }, { ...base, legenda: 3 },
    { ...(FIX.ranking as object), itens: [] },
    { ...(FIX.grafico_de_linha as object), pontos: [{ x: 'jan', y: 1 }] },
    { ...(FIX.barra_de_meta as object), alvo: 0 },
    { ...(FIX.comparativo as object), a: '' },
    { ...(FIX.calendario_de_proventos as object), itens: [{ data: '05', ativo: 'X', valor: null }] },
    { ...(FIX.retrospectiva as object), fichas: ['ok', 2] },
    { tipo: 'cartao_de_noticia', titulo: 'Sem veículo' },
  ]
  for (const r of ruins) assert.equal(ehPeca(r), false, JSON.stringify(r))
  // o que é opcional pode faltar
  assert.equal(ehPeca({ tipo: 'cartao_de_indicador', titulo: 'Só o valor', valor: 10 }), true)
  assert.equal(ehPeca({ tipo: 'tabela_curta', titulo: 'T', linhas: [{ rotulo: 'a', valor: 'texto livre' }] }), true)
})

test('a peça entra na resposta com o ponto do fio em que chegou; repetida ou ruim, some', () => {
  const { eu, ia } = turno()
  ia.content = 'Olha só.\n\n'
  assert.equal(aplicarEventoDeForma(ia, eu, 'peca', { id: 'p1', peca: FIX.cartao_de_indicador }), true)
  assert.equal(ia.pecas?.length, 1)
  assert.equal(ia.pecas![0]!.apos, 'Olha só.\n\n'.length)
  aplicarEventoDeForma(ia, eu, 'peca', { id: 'p1', peca: FIX.ranking })
  aplicarEventoDeForma(ia, eu, 'peca', { id: 'p2', peca: { tipo: 'ranking', titulo: 'x', itens: 'nada' } })
  aplicarEventoDeForma(ia, eu, 'peca', { peca: FIX.ranking })
  aplicarEventoDeForma(ia, eu, 'peca', null)
  assert.equal(ia.pecas?.length, 1)
  aplicarEventoDeForma(ia, eu, 'peca', { id: 'p3', peca: FIX.ranking })
  assert.deepEqual(ia.pecas!.map((p) => p.id), ['p1', 'p3'])
})

test('a reação vai na bolha da pessoa: só uma, só das sete, nunca na da IA', () => {
  const { eu, ia } = turno()
  assert.equal(aplicarEventoDeForma(ia, eu, 'reacao', { emoji: '🤡' }), true)
  assert.equal(eu.reacao, undefined)
  aplicarEventoDeForma(ia, eu, 'reacao', { emoji: '👀' })
  aplicarEventoDeForma(ia, eu, 'reacao', { emoji: '🎉' })
  assert.equal(eu.reacao, '👀')
  assert.equal(ia.reacao, undefined)
  // sem a mensagem da pessoa (ou com outra coisa no lugar), nada muda e nada quebra
  const outra: MensagemComForma = { role: 'assistant', content: '' }
  aplicarEventoDeForma(ia, outra, 'reacao', { emoji: '👍' })
  aplicarEventoDeForma(ia, undefined, 'reacao', { emoji: '👍' })
  assert.equal(outra.reacao, undefined)
  assert.equal(ehReacao('🫡'), true)
  assert.equal(ehReacao('🙂'), false)
})

test('turno só de reação: resposta válida, sem balão (nada a desenhar) e a reação na pessoa', () => {
  const { eu, ia } = turno()
  aplicarEventoDeForma(ia, eu, 'reacao', { emoji: '👍' })
  assert.equal(ia.content, '')
  assert.equal(temFormaParaDesenhar(ia), false)
  assert.equal(eu.reacao, '👍')
  // o useNuChat só cria o erro de "interrompida" sem message.end; com ele, o turno fecha limpo
  const fonte = readFileSync(new URL('../app/composables/useNuChat.ts', import.meta.url), 'utf8')
  assert.match(fonte, /if \(aplicarEventoDeForma\(a, perguntaDe\(a\), name, data\)\) return/)
  assert.match(fonte, /!live\.content && !live\.error && !temFormaParaDesenhar\(live\)/)
  const painel = readFileSync(new URL('../app/components/chat/ChatPainel.vue', import.meta.url), 'utf8')
  assert.match(painel, /m\.role === 'user' \|\| m\.content !== '' \|\| m\.error \|\| temFormaParaDesenhar\(m\)/)
})

test('botões e lista: conferidos, um OU outro, e o texto que volta ao tocar', () => {
  const { eu, ia } = turno()
  aplicarEventoDeForma(ia, eu, 'botoes', { texto: 'Quer o detalhe?', botoes: [{ rotulo: 'Sim' }, { rotulo: 'Sim' }, { rotulo: '' }, { rotulo: 'Agora não', envia: 'não, valeu' }, { rotulo: 'A' }, { rotulo: 'B' }] })
  assert.deepEqual(ia.botoes, { texto: 'Quer o detalhe?', botoes: [{ rotulo: 'Sim' }, { rotulo: 'Agora não', envia: 'não, valeu' }, { rotulo: 'A' }] })
  assert.equal(textoDaEscolha(ia.botoes!.botoes[0]!), 'Sim')
  assert.equal(textoDaEscolha(ia.botoes!.botoes[1]!), 'não, valeu')
  aplicarEventoDeForma(ia, eu, 'lista', { chamada: 'Ver opções', itens: [{ rotulo: 'Como está minha carteira', descricao: 'o cartão de hoje' }, { rotulo: 'Proventos do mês' }] })
  assert.equal(ia.botoes, undefined)
  assert.equal(ia.lista?.chamada, 'Ver opções')
  assert.equal(ia.lista?.itens.length, 2)
  // evento ruim não apaga o que já chegou
  aplicarEventoDeForma(ia, eu, 'lista', { itens: 'x' })
  aplicarEventoDeForma(ia, eu, 'botoes', { botoes: [] })
  assert.equal(ia.lista?.itens.length, 2)
  assert.equal(listaDoEvento({ itens: [{ rotulo: 'só' }] })?.chamada, 'Opções')
  assert.equal(botoesDoEvento({ botoes: [{ envia: 'sem rótulo' }] }), null)
})

test('eventos antigos não são da forma: o redutor devolve false e não mexe em nada', () => {
  const { eu, ia } = turno()
  for (const nome of ['text.delta', 'citation.add', 'asset.card', 'followups', 'message.end', 'error', 'form.show']) {
    assert.equal(aplicarEventoDeForma(ia, eu, nome, { content: 'x' }), false)
  }
  assert.deepEqual(ia, { role: 'assistant', content: '' })
  assert.deepEqual(eu, { role: 'user', content: 'como tá minha carteira?' })
})

test('o histórico reconstrói a forma de meta.forma, peça a peça', () => {
  const meta = {
    forma: {
      pecas: [{ id: 'a', peca: FIX.calendario_de_proventos }, { id: 'b', peca: { tipo: 'ranking' } }, { id: 'c', peca: FIX.barra_de_meta }],
      reacao: '🔥',
      botoes: { botoes: [{ rotulo: 'Ver detalhe' }] },
    },
  }
  const f = formaDoMeta(meta)!
  assert.deepEqual(f.pecas.map((p) => p.id), ['a', 'c'])
  assert.equal(f.pecas[0]!.apos, undefined)
  assert.equal(f.reacao, '🔥')
  assert.equal(f.botoes?.botoes[0]?.rotulo, 'Ver detalhe')
  // a mensagem antiga (sem meta.forma) fica como era
  assert.equal(formaDoMeta({ attachments: [] }), null)
  assert.equal(formaDoMeta(undefined), null)
  assert.deepEqual(desenhoDaForma(null), {})
  // várias mensagens no bloco (as voltas de ferramenta): vale a última com forma
  const bloco = formaDoBloco([{ forma: { pecas: [{ id: 'x', peca: FIX.ranking }] } }, null, { tool: 'x' }])
  assert.deepEqual(bloco?.pecas.map((p) => p.id), ['x'])
  const desenho = desenhoDaForma(f)
  assert.equal(desenho.motor, 'novo')
  assert.equal(desenho.pecas?.length, 2)
  assert.equal('reacao' in desenho, false)
  assert.equal(temFormaParaDesenhar(desenho), true)
  // só reação: nada a desenhar na resposta
  assert.equal(temFormaParaDesenhar(desenhoDaForma(formaDoMeta({ forma: { pecas: [], reacao: '👍' } }))), false)
})

test('o useNuChat põe a reação do histórico na bolha da pessoa e guarda a data da fonte', () => {
  const fonte = readFileSync(new URL('../app/composables/useNuChat.ts', import.meta.url), 'utf8')
  assert.match(fonte, /const forma = formaDoBloco\(block\.map\(\(m\) => m\.meta\)\)/)
  assert.match(fonte, /if \(forma\?\.reacao && pergunta\?\.role === 'user'\) pergunta\.reacao = forma\.reacao/)
  assert.equal((fonte.match(/publishedAt: src\.publishedAt|publishedAt: s\.publishedAt/g) ?? []).length, 2)
})

const LONGA = 'Parágrafo 1.\n\nParágrafo 2.\n\nParágrafo 3.'
const balaoDe = (m: MensagemComForma) => itensDaResposta(LONGA, [], emBolhas(m)).length

test('ao vivo: motor ausente ou atual fica num balão só; só o novo corta em bolhas', () => {
  assert.equal(motorDoEvento({ sessionId: 's1' }), 'atual')
  assert.equal(motorDoEvento({ sessionId: 's1', motor: 'atual' }), 'atual')
  assert.equal(motorDoEvento({ sessionId: 's1', motor: 'NOVO' }), 'atual')
  assert.equal(motorDoEvento(null), 'atual')
  assert.equal(motorDoEvento({ sessionId: 's1', motor: 'novo' }), 'novo')
  assert.equal(balaoDe({ role: 'assistant', content: LONGA }), 1, 'sem motor')
  assert.equal(balaoDe({ role: 'assistant', content: LONGA, motor: motorDoEvento({}) }), 1)
  assert.equal(balaoDe({ role: 'assistant', content: LONGA, motor: motorDoEvento({ motor: 'novo' }) }), 3)
  // o useNuChat guarda o motor do session.start na mensagem e nasce no atual
  const fonte = readFileSync(new URL('../app/composables/useNuChat.ts', import.meta.url), 'utf8')
  assert.match(fonte, /case 'session\.start':[\s\S]*?a\.motor = motorDoEvento\(data\)/)
  assert.match(fonte, /error: null, motor: 'atual' \}/)
  assert.doesNotMatch(fonte, /bolhas: true/)
})

test('no histórico: meta.motor novo ou meta.forma cortam; sem os dois, a conversa antiga fica idêntica', () => {
  assert.equal(motorDoBloco([{ attachments: [] }]), 'atual')
  assert.equal(motorDoBloco([undefined, null]), 'atual')
  assert.equal(motorDoBloco([{ motor: 'atual' }]), 'atual')
  assert.equal(motorDoBloco([{ motor: 'novo' }]), 'novo')
  assert.equal(motorDoBloco([{ tool: 'x' }, { motor: 'novo' }]), 'novo', 'qualquer mensagem do bloco')
  assert.equal(motorDoBloco([{ forma: { pecas: [{ id: 'a', peca: FIX.ranking }] } }]), 'novo')
  assert.equal(motorDoBloco([{ forma: { pecas: [], reacao: '👍' } }]), 'novo')
  assert.equal(balaoDe({ role: 'assistant', content: LONGA, motor: motorDoBloco([{}]) }), 1)
  assert.equal(balaoDe({ role: 'assistant', content: LONGA, motor: motorDoBloco([{ motor: 'novo' }]) }), 3)
  const fonte = readFileSync(new URL('../app/composables/useNuChat.ts', import.meta.url), 'utf8')
  assert.match(fonte, /motor: motorDoBloco\(block\.map\(\(m\) => m\.meta\)\)/)
  const msg = readFileSync(new URL('../app/components/chat/ChatMensagem.vue', import.meta.url), 'utf8')
  assert.match(msg, /itensDaResposta\(visivel, m\.pecas \?\? \[\], emBolhas\(m\)\)/)
  assert.match(msg, /'cms--bolhas': emBolhas\(msg\)/)
})
