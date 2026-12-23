/**
 * A janela que liga a Aportou ao Claude e ao ChatGPT (23/12/2026). Com a chave
 * na mão, o Claude abre já preenchido, pelo link oficial dele. O ChatGPT não
 * tem um link assim: segue à mão, e a janela avisa que depende do plano. A
 * chave nunca entra num endereço.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { defineComponent, h, toRef } from 'vue'
import { MCP_ENDPOINT, linkConectorClaude } from '../app/utils/mcpConexao.ts'
import { MARCA } from '../shared/utils/marca.ts'
import { globais, ladoDoNuxt, montarNoCliente, urlDe } from './montar-sfc.ts'

const CHAVE = 'rdt_mcp_chave_inventada_do_teste'

globais({ toRef, MARCA, MCP_ENDPOINT, linkConectorClaude, useModalA11y: () => {} })
const Janela = (await import(urlDe('app/components/mcp/McpConexaoModal.vue'))).default
const NuxtLink = defineComponent({ props: ['to'], setup: (p, { slots }) => () => h('a', { href: p.to }, slots.default?.()) })

async function abrir(plainKey: string | null) {
  ladoDoNuxt('client')
  let fechou = 0
  const m = await montarNoCliente(
    defineComponent({ setup: () => () => h(Janela, { open: true, plainKey, onClose: () => { fechou++ } }) }),
    { NuxtLink },
  )
  const tela = () => m.texto().replace(/\s+/g, ' ')
  const opcao = (nome: string) => m.todos('rbcx__opcao').find((o) => o.texto.startsWith(nome))!
  // o rodapé tem Voltar e o botão que segue (Continuar ou Concluir)
  const seguir = () => m.todos('rbcx__btn').at(-1)!
  return {
    ...m, tela, opcao, seguir,
    fechou: () => fechou,
    fim: () => { ladoDoNuxt('server'); m.desmontar(); ladoDoNuxt(null) },
  }
}

test('o link do Claude leva o nome e o endereço, no formato da documentação oficial', () => {
  const u = new URL(linkConectorClaude('Aportou'))
  assert.equal(u.origin + u.pathname, 'https://claude.ai/customize/connectors')
  assert.deepEqual([...u.searchParams], [
    ['modal', 'add-custom-connector'],
    ['connectorName', 'Aportou'],
    ['connectorUrl', MCP_ENDPOINT],
  ])
  assert.ok(u.search.includes('connectorUrl=https%3A%2F%2F'), 'o endereço vai codificado')
})

test('Claude, com a chave: copia a chave, abre preenchido e testa', async () => {
  const j = await abrir(CHAVE)
  assert.doesNotMatch(j.tela(), /Passo \d/, 'antes da escolha, a conta de passos ainda não existe')
  await j.opcao('Claude').clicar()

  assert.match(j.tela(), /Passo 1 de 2/)
  assert.ok(j.tela().includes(CHAVE))
  assert.ok(j.tela().includes('O Claude abre uma janela para você conferir o endereço. Clique em Conectar e cole a sua chave.'))
  // quem confere o endereço precisa saber qual é o certo
  assert.ok(j.tela().includes(MCP_ENDPOINT))

  const botoes = j.todos('rbcx__acao')
  assert.equal(botoes.length, 1)
  assert.equal(botoes[0]!.texto, 'Abrir no Claude')
  assert.equal(botoes[0]!.props.href, linkConectorClaude(MARCA.nome))
  assert.ok(!String(botoes[0]!.props.href).includes('rdt_mcp'), 'a chave nunca vai no endereço')
  assert.equal(botoes[0]!.props.target, '_blank')
  assert.match(String(botoes[0]!.props.rel), /noopener/)

  await j.seguir().clicar()
  assert.match(j.tela(), /Passo 2 de 2/)
  assert.match(j.tela(), /o que mudou hoje em PETR4/)
  assert.equal(j.seguir().texto, 'Concluir')
  await j.seguir().clicar()
  assert.equal(j.fechou(), 1)
  j.fim()
})

test('ChatGPT, com a chave: cria o plugin, instala, cola a chave e chama pelo @', async () => {
  const j = await abrir(CHAVE)
  assert.match(j.opcao('ChatGPT').texto, /depende do seu plano no ChatGPT/)
  await j.opcao('ChatGPT').clicar()

  const telas: string[] = []
  const links: unknown[] = []
  for (let n = 1; n <= 4; n++) {
    assert.match(j.tela(), new RegExp(`Passo ${n} de 4`))
    telas.push(j.tela())
    links.push(...j.todos('rbcx__acao').map((a) => a.props.href))
    if (n < 4) await j.seguir().clicar()
  }
  assert.deepEqual(links, ['https://chatgpt.com/plugins'], 'um link só, o da página oficial, e sem a chave')
  assert.match(telas[0]!, /Add custom MCP server/)
  assert.match(telas[0]!, /depende do seu plano/)
  assert.ok(telas[1]!.includes(MCP_ENDPOINT))
  assert.match(telas[1]!, /OAuth/)
  assert.match(telas[1]!, /Create as a plugin/)
  assert.ok(telas[2]!.includes(CHAVE))
  assert.match(telas[2]!, /[Ii]nstale o plugin/)
  assert.match(telas[2]!, /Autorizar/)
  assert.match(telas[3]!, /digite @/)
  for (const t of telas) {
    assert.doesNotMatch(t, /Abrir no Claude|modo desenvolvedor|[Dd]eveloper mode|Não precisa instalar nada/)
  }
  j.fim()
})

test('sem a chave na mão, a janela manda gerar a chave e não mostra o botão do Claude', async () => {
  for (const [assistente, passos] of [['Claude', 0], ['ChatGPT', 2]] as const) {
    const j = await abrir(null)
    await j.opcao(assistente).clicar()
    for (let i = 0; i < passos; i++) await j.seguir().clicar()
    assert.equal(j.todos('rbcx__acao').length, 0, assistente)
    assert.equal(j.todos('rbcx__aviso-btn')[0]?.props.href, '/conta#mcp', assistente)
    // a chave só aparece ao ser gerada: não dá para copiar depois
    assert.match(j.tela(), /aparece uma única vez/, assistente)
    assert.doesNotMatch(j.tela(), /Copie de lá/, assistente)
    j.fim()
  }
})

test('voltar do primeiro passo devolve a escolha do assistente', async () => {
  const j = await abrir(CHAVE)
  await j.opcao('Claude').clicar()
  await j.todos('rbcx__btn')[0]!.clicar()
  assert.equal(j.todos('rbcx__opcao').length, 2)
  j.fim()
})

test('a janela, a página e o llms.txt dizem o mesmo endereço', () => {
  const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
  for (const p of ['app/pages/mcp.vue', 'server/routes/llms.txt.ts']) assert.ok(ler(p).includes(MCP_ENDPOINT), p)
})
