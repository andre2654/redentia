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
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { COMO_DECLARAR_INVESTIMENTOS_NO_IR_GUIDE as IR } from '../app/content/guias/como-declarar-investimentos-no-ir.ts'
import { CONECTAR_CARTEIRA_AO_CHATGPT_GUIDE as CONECTAR } from '../app/content/guias/conectar-carteira-ao-chatgpt.ts'
import { MCP_PARA_INVESTIMENTOS_GUIDE as MCP } from '../app/content/guias/mcp-para-investimentos.ts'
import { TETO_DESCRICAO } from '../app/utils/serp.ts'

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
 * bancos que traz a carteira, e ela faz parte da assinatura. Quem está lendo sobre a chave ou sobre a
 * carteira lê a frase ali mesmo: a página do MCP, a janela da chave, a seção da conta, o llms.txt e os
 * guias. No convite ela não entra (23/12/2026): ele diz o que a pessoa ganha, e o plano aparece na página
 * da assinatura. A lista de instituições só cita quem conecta pelo Open Finance.
 */
const DE_GRACA = /gr[áa]tis|gratuit|sem custo|de graça/i
const DA_ASSINATURA = /faz(em|er)? parte da assinatura/

test('CV-21: o MCP diz que a carteira depende de conectar os bancos, que é da assinatura', () => {
  const pagina = semComentarios(ler('pages/mcp.vue')).replace(/\s+/g, ' ')
  assert.match(pagina, /q: 'Quanto custa\?', a: '[^']*conecta os seus bancos na Aportou, e essa conexão faz parte da assinatura/)
  assert.match(pagina, /q: 'De onde vem a minha carteira\?', a: '[^']*faz parte da assinatura/)
  assert.match(pagina, /Com os seus bancos conectados, a sua IA responde com a sua carteira/)
  // a frase fica junto de cada promessa, não só nas perguntas do fim da página
  for (const trecho of ['Como está a minha carteira hoje?', 'A carteira que a sua IA lê chega na Aportou'])
    assert.match(paragrafo(pagina, trecho), DA_ASSINATURA, trecho)
  const description = /usePageSeo\(\{.*?description: `([^`]+)`/.exec(pagina)![1]!.replace('${MARCA.nome}', 'Aportou')
  assert.match(description, DA_ASSINATURA)
  assert.ok(description.length <= TETO_DESCRICAO, `${description.length} caracteres`)
  assert.doesNotMatch(pagina, DE_GRACA)
  assert.doesNotMatch(pagina, /Avenue/)
})

test('CV-21: nos dois guias a carteira conectada faz parte da assinatura, e nada é prometido de graça', () => {
  for (const guia of [CONECTAR, MCP]) {
    assert.doesNotMatch(JSON.stringify(guia), DE_GRACA, guia.slug)
    // o que o Google mostra, o cartão do hub e o primeiro passo
    assert.match(guia.description, DA_ASSINATURA, `${guia.slug}: description`)
    // a frase fecha a description: acima do teto, é ela que o Google corta
    assert.ok(guia.description.length <= TETO_DESCRICAO, `${guia.slug}: ${guia.description.length} caracteres`)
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

test('CV-21: o que não dá para garantir no ChatGPT e no Cursor é dito, sem os passos que mudaram', () => {
  for (const [nome, texto] of Object.entries({
    'guia de conectar': JSON.stringify(CONECTAR),
    'guia do MCP': JSON.stringify(MCP),
    'página /mcp': semComentarios(ler('pages/mcp.vue')),
    'janela da chave': semComentarios(ler('components/mcp/McpConexaoModal.vue')),
  })) {
    assert.match(texto, /depende do seu plano no ChatGPT/, nome)
    assert.doesNotMatch(texto, /modo desenvolvedor|[Dd]eveloper mode|mcp-remote|com prints/, nome)
    // a janela só tem o Claude e o ChatGPT
    if (nome !== 'janela da chave') assert.match(texto, /No Cursor, depende da versão do aplicativo/, nome)
    assert.doesNotMatch(texto, /Cursor[^.]*(conectam|é) direto|use o[^.]*Cursor/, nome)
  }
})

test('CV-21: trocar ou desligar a chave vale em até um minuto, e nenhum texto promete na hora', () => {
  // o servidor guarda a validação da chave por sessenta segundos: até lá, a antiga ainda responde
  const textos: [string, string][] = [CONECTAR, MCP].flatMap((g) => textosDe(g).map((t): [string, string] => [g.slug, t]))
  for (const [, r] of ler('pages/mcp.vue').matchAll(/, a: '([^']+)' \}/g)) textos.push(['/mcp', r!])
  const daTroca = textos.filter(([, t]) => /chave/.test(t) && /\b(antiga|anterior)\b/.test(t))
  assert.deepEqual(daTroca.map(([onde]) => onde), [CONECTAR.slug, CONECTAR.slug, MCP.slug, '/mcp'])
  for (const [onde, t] of daTroca) {
    assert.match(t, /em até um minuto/, onde)
    assert.doesNotMatch(t, /na hora|no ato|imediat/i, onde)
  }
})

test('CV-21: o llms.txt, a busca, o cartão do guia e a seção da conta contam a mesma história', () => {
  const llms = readFileSync(new URL('../server/routes/llms.txt.ts', import.meta.url), 'utf8')
  const inicio = llms.indexOf('## ${MARCA.nome} MCP')
  const bloco = llms.slice(inicio, llms.indexOf('\n## ', inicio + 5))
  assert.ok(inicio > 0 && bloco.length > 300)
  assert.match(bloco, DA_ASSINATURA)
  assert.doesNotMatch(bloco, DE_GRACA)
  assert.match(llms.split('\n').find((l) => l.includes('/guias/open-finance)'))!, DA_ASSINATURA)

  const paginas = readFileSync(new URL('../server/utils/site-pages.ts', import.meta.url), 'utf8')
  assert.match(paginas.split('\n').find((l) => l.includes("path: '/mcp'"))!, /assinatura/)
  const hub = ler('content/guias/index.ts')
  assert.match(hub.slice(hub.indexOf("title: 'Como conectar sua carteira ao ChatGPT")).split('\n')[1]!, /assinatura/)

  const conta = semComentarios(ler('components/conta/ContaMcp.vue'))
  assert.match(/class="mcp__desc">([^<]+)</.exec(conta)![1]!, DA_ASSINATURA)
  for (const f of ['components/conta/ContaMcp.vue', 'components/mcp/McpConexaoModal.vue'])
    assert.doesNotMatch(semComentarios(ler(f)), DE_GRACA, f)
})

test('CV-21: o guia que manda para a carteira diz, no mesmo parágrafo, que conectar os bancos é da assinatura', async () => {
  const pasta = new URL('../app/content/guias/', import.meta.url)
  const paragrafos: [string, string][] = []
  // index.ts e cartoes.ts não têm guia escrito: juntam os daqui, pela biblioteca que o Nuxt gera
  for (const f of readdirSync(pasta).filter((f) => f.endsWith('.ts') && !['index.ts', 'cartoes.ts'].includes(f)))
    for (const t of textosDe(await import(new URL(f, pasta).href))) if (t.includes('href="/carteira"')) paragrafos.push([f, t])
  assert.ok(paragrafos.length > 0, 'a varredura achou os guias')
  for (const [f, t] of paragrafos) assert.match(t, DA_ASSINATURA, f)
})

test('CV-21: nenhum convite fala da assinatura: ele diz o que a pessoa ganha', () => {
  for (const f of [
    'components/cta/CtaConectarCarteira.vue', 'components/conta/ContaOpenFinance.vue', 'components/nu/NuWhatsApp.vue',
    'pages/noticias.vue', 'pages/institucional/contact.vue', 'utils/conversasCalculadoras.ts',
    'pages/tesouro/index.vue', 'pages/tesouro/[slug].vue', 'pages/setor/index.vue', 'pages/setor/[slug].vue',
  ]) assert.doesNotMatch(semComentarios(ler(f)), /(parte da|com a|na) assinatura/i, f)
  // nos setores o convite diz o que a conta faz, sem "grátis" na frase
  for (const f of ['pages/setor/index.vue', 'pages/setor/[slug].vue']) {
    const frase = /<template #subtitle>([^<]+)<\/template>\s*<\/MercadoFecho>/.exec(ler(f))?.[1] ?? ''
    assert.match(frase, /^Com a conta, você segue as empresas que escolher/, f)
    assert.doesNotMatch(frase, DE_GRACA, f)
  }
})

test('CV-21: o convite diz o que o botão faz, sem prometer a carteira', () => {
  // nas três calculadoras o botão guarda a conta
  for (const c of ['poupanca', 'renda-fixa', 'ipca']) {
    const faixa = /<CalcFaixaCta[\s\S]*?\/>/.exec(ler(`pages/calculadora/${c}/index.vue`))![0]
    assert.match(faixa, /titulo="Guarde esta simulação"[\s\S]*gesto: 'guardar'/, c)
    assert.doesNotMatch(faixa, /carteira|num lugar só/, c)
  }
  // no guia do imposto, abre as calculadoras
  assert.equal(IR.cta.to, '/calculadoras')
  assert.match(IR.cta.subtitle, /calculadoras da Aportou/)
  assert.doesNotMatch(`${IR.cta.title} ${IR.cta.subtitle}`, /carteira|organizad|num só lugar/i)
  assert.doesNotMatch(`${IR.cta.title} ${IR.cta.subtitle}`, DE_GRACA)
})

test('CV-21: a folha de conta, que não fala da assinatura, manda ao botão que o muro da carteira mostra', () => {
  const folha = semComentarios(ler('components/cadastro/CadastroFolha.vue'))
  const muro = semComentarios(ler('components/assinatura/AssinaturaMuro.vue'))
  const botao = /carteira: \{ titulo: '[^']+', linha: 'Na sua carteira, toque em "([^"]+)"/.exec(folha)?.[1]
  assert.ok(botao && muro.includes(`>${botao}</NuBotaoSeta>`), botao)
  assert.match(muro, /Conecte seus bancos com a assinatura\./)
})

/** o parágrafo do template que contém o trecho */
function paragrafo(template: string, trecho: string): string {
  return (template.match(/<p[\s>][\s\S]*?<\/p>/g) ?? []).find((p) => p.includes(trecho)) ?? ''
}

/** todos os textos guardados num objeto, um por parágrafo, item ou resposta */
function textosDe(v: unknown): string[] {
  if (typeof v === 'string') return [v]
  return v && typeof v === 'object' ? Object.values(v).flatMap(textosDe) : []
}

/** os passos numerados de um guia */
function passosDe(guia: typeof CONECTAR): string[] {
  for (const s of guia.sections) for (const b of s.blocks) if (b.kind === 'steps') return b.items
  return []
}
