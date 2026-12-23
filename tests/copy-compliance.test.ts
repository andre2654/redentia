/**
 * Copy de compliance conferida contra o que o código faz (revisão de
 * 07/10/2026). Cada caso trava uma frase que afirmava algo falso e a troca que
 * a deixou verdadeira. Lê os arquivos como texto: não depende do Nuxt.
 *
 * Os casos do produto de escritório (CV-01, 06, 09, 14, 16, 18, 19 e 20)
 * saíram com o B2B em 12/11/2026: as telas que eles travavam não moram mais
 * neste front. Ficam os do site de investidor.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { CONECTAR_CARTEIRA_AO_CHATGPT_GUIDE as CONECTAR } from '../app/content/guias/conectar-carteira-ao-chatgpt.ts'
import { MCP_PARA_INVESTIMENTOS_GUIDE as MCP } from '../app/content/guias/mcp-para-investimentos.ts'
import { conversasCalculadoras } from '../app/utils/conversasCalculadoras.ts'

const ler = (f: string) => readFileSync(new URL(`../app/${f}`, import.meta.url), 'utf8')
// Junta quebras de linha do template para a frase não escapar do grep.
const plano = (f: string) => ler(f).replace(/\s+/g, ' ')

/*
 * CV-10 travava a copy do pop-up de anúncio (NuMcpPromo). O pop-up saiu de vez
 * em 15/10/2026, a pedido do dono, e a trava passou a ser a ausência dele.
 */
test('CV-10: o pop-up de anúncio não volta ao layout', () => {
  assert.equal(existsSync(new URL('../app/components/nu/NuMcpPromo.vue', import.meta.url)), false)
  for (const f of ['layouts/default.vue'])
    assert.doesNotMatch(semComentarios(ler(f)), /<NuMcpPromo/, f)
})

/**
 * Texto do arquivo sem os comentários (bloco, HTML e linha inteira de //):
 * comentário de código pode citar o modo interno; o que a pessoa lê, não.
 */
function semComentarios(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .split('\n').filter(l => !l.trim().startsWith('//')).join('\n')
}

test('CV-17: o guia de MCP restringe o "somente leitura" à chave pessoal', () => {
  const g = plano('content/guias/mcp-para-investimentos.ts')
  assert.doesNotMatch(g, /O (Redentia|Aportou) MCP é <strong>somente leitura<\/strong>\./)
  assert.match(g, /Na chave pessoal, o Aportou MCP é <strong>somente leitura<\/strong>/)
})

/*
 * CV-21: a chave do MCP vem com qualquer conta e responde cotações, teses e notícias. É a conexão com os
 * bancos que traz a carteira, e ela faz parte da assinatura. A página do MCP, os dois guias, a janela da
 * chave e o llms.txt dizem isso, e a lista de instituições só cita quem conecta pelo Open Finance.
 */
const DE_GRACA = /gr[áa]tis|gratuit|sem custo|de graça/i
const DA_ASSINATURA = /faz(em|er)? parte da assinatura/

test('CV-21: o MCP diz que a carteira depende de conectar os bancos, que é da assinatura', () => {
  const pagina = semComentarios(ler('pages/mcp.vue')).replace(/\s+/g, ' ')
  assert.match(pagina, /q: 'Quanto custa\?', a: '[^']*conecta os seus bancos na Aportou, e essa conexão faz parte da assinatura/)
  assert.match(pagina, /q: 'De onde vem a minha carteira\?', a: '[^']*faz parte da assinatura/)
  assert.match(pagina, /Com os seus bancos conectados, a sua IA responde com a sua carteira/)
  assert.doesNotMatch(pagina, DE_GRACA)
  assert.doesNotMatch(pagina, /Avenue/)
})

test('CV-21: nos dois guias a carteira conectada faz parte da assinatura, e nada é prometido de graça', () => {
  for (const guia of [CONECTAR, MCP]) {
    assert.doesNotMatch(JSON.stringify(guia), DE_GRACA, guia.slug)
    // o que o Google mostra, o cartão do hub e o primeiro passo
    assert.match(guia.description, DA_ASSINATURA, `${guia.slug}: description`)
    assert.match(guia.summary, DA_ASSINATURA, `${guia.slug}: summary`)
    assert.match(passosDe(guia)[0]!, DA_ASSINATURA, `${guia.slug}: passo 1`)
    // a chave só aparece uma vez: quem não copia tem que gerar outra
    assert.match(passosDe(guia)[1]!, /aparece uma única vez, copie na hora/, `${guia.slug}: passo 2`)
  }
  const pagar = 'A chave vem com qualquer conta da Aportou, e com ela cotações, teses e notícias já respondem. Para a IA ler a sua carteira, você conecta os seus bancos na Aportou, e essa conexão faz parte da assinatura.'
  assert.equal(CONECTAR.faq.find((f) => f.q === 'Preciso pagar alguma coisa?')?.a, pagar)
  assert.equal(MCP.faq.find((f) => f.q === 'Quanto custa o Aportou MCP?')?.a, pagar)
})

test('CV-21: o guia de conectar abre com a resposta: o que dá, o que precisa e quantos passos', () => {
  assert.equal(CONECTAR.title, 'Como conectar sua carteira ao ChatGPT e ao Claude')
  const primeira = CONECTAR.dek.split(/(?<=\.) /)[0]!
  const extenso = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis'][passosDe(CONECTAR).length]!
  assert.match(primeira, /sua carteira/)
  assert.match(primeira, new RegExp(`em ${extenso} passos`), 'o número da abertura é o da lista de passos')
  assert.match(primeira, /conta na Aportou/)
  assert.match(primeira, DA_ASSINATURA)
  assert.ok(primeira.length <= 160, `${primeira.length} caracteres`)
})

test('CV-21: o que não dá para garantir no ChatGPT é dito, sem os passos que mudaram', () => {
  for (const [nome, texto] of Object.entries({
    'guia de conectar': JSON.stringify(CONECTAR),
    'guia do MCP': JSON.stringify(MCP),
    'página /mcp': semComentarios(ler('pages/mcp.vue')),
    'janela da chave': semComentarios(ler('components/mcp/McpConexaoModal.vue')),
  })) {
    assert.match(texto, /depende do seu plano no ChatGPT/, nome)
    assert.doesNotMatch(texto, /modo desenvolvedor|[Dd]eveloper mode|mcp-remote|com prints/, nome)
  }
})

test('CV-21: o llms.txt, a busca, o cartão do guia e a seção da conta contam a mesma história', () => {
  const llms = readFileSync(new URL('../server/routes/llms.txt.ts', import.meta.url), 'utf8')
  const inicio = llms.indexOf('## ${MARCA.nome} MCP')
  const bloco = llms.slice(inicio, llms.indexOf('\n## ', inicio + 5))
  assert.ok(inicio > 0 && bloco.length > 300)
  assert.match(bloco, DA_ASSINATURA)
  assert.doesNotMatch(bloco, DE_GRACA)

  const paginas = readFileSync(new URL('../server/utils/site-pages.ts', import.meta.url), 'utf8')
  assert.match(paginas.split('\n').find((l) => l.includes("path: '/mcp'"))!, /assinatura/)
  const hub = ler('content/guias/index.ts')
  assert.match(hub.slice(hub.indexOf("title: 'Como conectar sua carteira ao ChatGPT")).split('\n')[1]!, /assinatura/)

  const conta = semComentarios(ler('components/conta/ContaMcp.vue'))
  assert.match(/class="mcp__desc">([^<]+)</.exec(conta)![1]!, DA_ASSINATURA)
  for (const f of ['components/conta/ContaMcp.vue', 'components/mcp/McpConexaoModal.vue'])
    assert.doesNotMatch(semComentarios(ler(f)), DE_GRACA, f)
})

test('CV-21: onde o site convida a conectar a carteira, diz que a conexão é da assinatura', () => {
  for (const f of [
    'components/cta/CtaConectarCarteira.vue', 'components/conta/ContaOpenFinance.vue', 'components/nu/NuWhatsApp.vue',
    'pages/noticias.vue', 'pages/institucional/contact.vue', 'content/guias/reserva-de-emergencia.ts',
    'pages/tesouro/index.vue', 'pages/tesouro/[slug].vue', 'pages/setor/index.vue', 'pages/setor/[slug].vue',
  ]) assert.match(semComentarios(ler(f)), DA_ASSINATURA, f)
  // aqui o botão guarda a conta da calculadora: o convite não fala da carteira
  for (const c of ['poupanca', 'renda-fixa', 'ipca'])
    assert.doesNotMatch(semComentarios(ler(`pages/calculadora/${c}/index.vue`)), /num lugar só|sua carteira ganha da inflação|conta grátis da Aportou/, c)
  for (const c of Object.values(conversasCalculadoras)) assert.doesNotMatch(c.beneficio, /bancos conectados/, c.beneficio)
})

test('CV-21: a folha de conta, que não fala da assinatura, manda ao botão que o muro da carteira mostra', () => {
  const folha = semComentarios(ler('components/cadastro/CadastroFolha.vue'))
  const muro = semComentarios(ler('components/assinatura/AssinaturaMuro.vue'))
  const botao = /carteira: \{ titulo: '[^']+', linha: 'Na sua carteira, toque em "([^"]+)"/.exec(folha)?.[1]
  assert.ok(botao && muro.includes(`>${botao}</NuBotaoSeta>`), botao)
  assert.match(muro, /Conecte seus bancos com a assinatura\./)
})

/** os passos numerados de um guia */
function passosDe(guia: typeof CONECTAR): string[] {
  for (const s of guia.sections) for (const b of s.blocks) if (b.kind === 'steps') return b.items
  return []
}
