/**
 * O link de conexão do WhatsApp (/conectar/<token>, 08/12/2026): os textos de cada estado, a leitura dos
 * erros do backend, a volta do banco (?itemId=&status=), e as guardas da página (sem login, sem layout,
 * fora de cache, fora do índice, sem o lançador da conversa, nada de preço nem de "Redentia").
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  CHAVES_DA_VOLTA, ESTADOS_DO_LINK_DE_DEV, FRASE_BANCO_RECUSOU, FRASE_INDISPONIVEL, FRASE_NAO_REGISTROU, FRASE_SEM_ASSINATURA, FRASE_VENCIDO,
  artigoDoBanco, caminhoDaConexaoPorLink, comArtigoDoBanco, estadoDoErroDoLink, textoDoLink, textoDoSucesso, tokenDoLinkValido, voltaDoBanco, voltarAoWhatsapp,
} from '../app/utils/conexaoPorLink.ts'
import { temLancadorDaConversa } from '../app/utils/moldura.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const sp = (s: string) => s.replace(/ /g, ' ')

test('reconectar: o título e a frase do contrato, com o primeiro nome', () => {
  const t = textoDoLink({ modo: 'reconectar', instituicao: 'Nubank', primeiro_nome: 'André' })
  assert.equal(sp(t.titulo), 'Reconectar o Nubank')
  assert.equal(sp(t.frase), 'Oi, André. Autorize de novo o Nubank para a Aportou voltar a ler a sua carteira. Leva um minuto, e a Aportou só lê: não movimenta nada.')
  assert.equal(t.botao, 'Reconectar agora')
})

test('conectar (ou reconectar sem banco, a órfã que virou conexão nova): "Conectar um banco"', () => {
  for (const l of [{ modo: 'conectar' as const, instituicao: null }, { modo: 'reconectar' as const, instituicao: null }]) {
    const t = textoDoLink({ ...l, primeiro_nome: null })
    assert.equal(t.titulo, 'Conectar um banco')
    assert.doesNotMatch(t.frase, /^Oi/, 'sem nome, sem "Oi, ."')
  }
})

test('o artigo: o Nubank, o Itaú, a XP, a Caixa; o nome não quebra longe do artigo', () => {
  assert.equal(artigoDoBanco('Nubank'), 'o')
  assert.equal(artigoDoBanco('Itaú'), 'o')
  assert.equal(artigoDoBanco('XP Investimentos'), 'a')
  assert.equal(artigoDoBanco('Caixa'), 'a')
  assert.equal(artigoDoBanco('Ágora Investimentos'), 'a')
  assert.equal(comArtigoDoBanco('Nubank'), 'o Nubank')
  assert.equal(comArtigoDoBanco(null), 'o seu banco')
})

test('o sucesso: "Pronto. O Nubank voltou." e a XP "conectada"', () => {
  assert.equal(sp(textoDoSucesso('reconectar', 'Nubank').titulo), 'Pronto. O Nubank voltou.')
  assert.match(textoDoSucesso('reconectar', 'Nubank').frase, /^Pode voltar ao WhatsApp\./)
  assert.equal(sp(textoDoSucesso('conectar', 'XP Investimentos').titulo), 'Pronto. A XP Investimentos está conectada.')
  assert.equal(textoDoSucesso('conectar', null).titulo, 'Pronto. O banco está conectado.')
})

test('os erros do backend viram os estados da tela', () => {
  assert.deepEqual(estadoDoErroDoLink({ statusCode: 410, data: { code: 'link_vencido' } }), { estado: 'vencido', frase: FRASE_VENCIDO })
  assert.equal(estadoDoErroDoLink({ status: 404 }).estado, 'vencido', 'link que não existe: a mesma tela do vencido')
  assert.deepEqual(estadoDoErroDoLink({ statusCode: 402, data: { code: 'sem_assinatura' } }), { estado: 'sem-assinatura', frase: FRASE_SEM_ASSINATURA })
  assert.equal(estadoDoErroDoLink({ statusCode: 403 }).estado, 'sem-assinatura')
  const m = 'A conexão com os bancos está com problema do nosso lado.'
  assert.deepEqual(estadoDoErroDoLink({ statusCode: 503, data: { code: 'open_finance_indisponivel', message: m } }), { estado: 'indisponivel', frase: m })
  assert.deepEqual(estadoDoErroDoLink(new Error('rede')), { estado: 'indisponivel', frase: FRASE_INDISPONIVEL })
  assert.equal(estadoDoErroDoLink({ statusCode: 500 }, FRASE_NAO_REGISTROU).frase, FRASE_NAO_REGISTROU)
})

test('o token: só o formato opaco vai ao backend, e o caminho é o do contrato', () => {
  assert.equal(tokenDoLinkValido('eyJpdiI6IkFCQyIsInZhbHVlIjoiWFlaIn0_-abc'), true)
  for (const t of ['', 'curto', '../../admin/x', 'a b c d e f g h i j k', 'x'.repeat(3000), 42]) assert.equal(tokenDoLinkValido(t), false, String(t))
  assert.equal(caminhoDaConexaoPorLink('abc_DEF-123'), '/conexao-por-link/abc_DEF-123')
})

test('a volta do banco: SUCCESS com o item conclui, CLOSED volta ao começo, ERROR mostra a frase', () => {
  assert.deepEqual(voltaDoBanco({ itemId: '0b2e7a4c-1111-2222-3333-444455556666', status: 'SUCCESS', malvoFlowId: 'x' }), { tipo: 'concluir', itemId: '0b2e7a4c-1111-2222-3333-444455556666' })
  assert.deepEqual(voltaDoBanco({ status: 'CLOSED', itemId: '0b2e7a4c-1111' }), { tipo: 'fechou' })
  assert.deepEqual(voltaDoBanco({ status: 'SUCCESS' }), { tipo: 'fechou' }, 'SUCCESS sem item não registra nada')
  assert.deepEqual(voltaDoBanco({ status: 'ERROR' }), { tipo: 'erro', frase: FRASE_BANCO_RECUSOU })
  assert.deepEqual(voltaDoBanco({ status: 'ERROR', message: 'Consentimento recusado.' }), { tipo: 'erro', frase: 'Consentimento recusado. Tente de novo.' })
  assert.equal(voltaDoBanco({}), null)
  assert.equal(voltaDoBanco({ status: 'SUCCESS', itemId: '<script>' }).tipo, 'fechou', 'item com forma estranha não vai ao backend')
  assert.deepEqual(CHAVES_DA_VOLTA.sort(), ['itemId', 'item_id', 'malvoFlowId', 'message', 'status'])
})

test('voltar ao WhatsApp: wa.me com o número, sem mensagem pronta', () => {
  assert.equal(voltarAoWhatsapp('5511940804337'), 'https://wa.me/5511940804337')
})

test('os estados de dev cobrem a lista do contrato', () => {
  assert.deepEqual([...ESTADOS_DO_LINK_DE_DEV], ['carregando', 'pronto', 'reconectar', 'abrindo', 'sucesso', 'vencido', 'sem-assinatura', 'indisponivel'])
})

test('a página: sem layout, sem rodapé, fora do índice, lê o link só no cliente pelo proxy público', () => {
  const p = ler('app/pages/conectar/[token].vue')
  assert.match(p, /definePageMeta\(\{ layout: false, rodape: false \}\)/)
  assert.match(p, /robots: 'noindex, nofollow'/)
  assert.match(p, /referrer', content: 'no-referrer'/)
  const c = ler('app/composables/useConexaoPorLink.ts')
  assert.match(c, /publicFetch<LinkDeConexao>\(caminhoDaConexaoPorLink/)
  assert.doesNotMatch(c, /authFetch/, 'a página não pede sessão')
  assert.match(c, /abrirWidgetOpenFinance\(/)
  assert.match(c, /onMounted\(/)
  const cfg = ler('nuxt.config.ts')
  assert.match(cfg, /'\/conectar\/\*\*': \{ headers: \{ 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' \} \}/)
})

test('nada de preço, de convite para assinar, de "Redentia" nem de travessão no texto da tela', () => {
  const textos = [ler('app/pages/conectar/[token].vue'), ler('app/utils/conexaoPorLink.ts')]
    .map((s) => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, ''))
    .join('\n')
  assert.doesNotMatch(textos, /Redentia/)
  assert.doesNotMatch(textos, /R\$|grátis|Assinar|\/assinar/)
  assert.doesNotMatch(textos, /—/)
})

test('o lançador da conversa não aparece no link', () => {
  assert.equal(temLancadorDaConversa('/conectar/abc'), false)
  assert.equal(temLancadorDaConversa('/dev/conectar'), false)
})
