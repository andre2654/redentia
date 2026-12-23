/**
 * A janela que liga a Aportou ao Claude e ao ChatGPT (23/12/2026). Com a chave
 * na mão, o Claude abre já preenchido, pelo link oficial dele. O ChatGPT não
 * tem um link assim: segue à mão, e a janela avisa que depende do plano. A
 * chave nunca entra num endereço.
 *
 * A chave é uma por pessoa: gerar outra desliga o assistente que usava a
 * atual. A janela e a seção MCP de Configurações avisam antes do clique.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import postcss, { type Rule } from 'postcss'
import { defineComponent, h, ref, toRef } from 'vue'
import { MCP_ENDPOINT, linkConectorClaude } from '../app/utils/mcpConexao.ts'
import { MARCA } from '../shared/utils/marca.ts'
import { globais, ladoDoNuxt, montarNoCliente, urlDe } from './montar-sfc.ts'

const CHAVE = 'rdt_mcp_chave_inventada_do_teste'

/** o que a seção MCP de Configurações lê; cada teste dela troca */
let conta: Record<string, unknown> = {}
globais({ toRef, MARCA, MCP_ENDPOINT, linkConectorClaude, useModalA11y: () => {}, useMcp: () => conta })
const Janela = (await import(urlDe('app/components/mcp/McpConexaoModal.vue'))).default
const SecaoMcp = (await import(urlDe('app/components/conta/ContaMcp.vue'))).default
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

type Assistente = 'Claude' | 'ChatGPT'
/** os dois assistentes, com e sem a chave na mão */
const CASOS: [Assistente, string | null][] = [['Claude', CHAVE], ['Claude', null], ['ChatGPT', CHAVE], ['ChatGPT', null]]

/** todas as telas de um caminho, da escolha à última, como a pessoa lê */
async function percorrer(assistente: Assistente, plainKey: string | null) {
  const j = await abrir(plainKey)
  const telas = [j.tela()]
  await j.opcao(assistente).clicar()
  telas.push(j.tela())
  while (telas.length < 8 && j.seguir().texto !== 'Concluir') {
    await j.seguir().clicar()
    telas.push(j.tela())
  }
  j.fim()
  return telas
}

type Estado = 'com chave' | 'desligada' | 'sem chave' | 'não carregou'
const MASCARADA = 'rdt_mcp_••••'
/** deixa os pedidos e as telas que eles trocam terminarem */
const assentar = () => new Promise((r) => setTimeout(r, 0))

/** a seção MCP de Configurações: o servidor é de mentira, e da janela fica só o que ela recebe */
async function abrirSecao(estado: Estado) {
  const slot = (tag: string) => defineComponent({ setup: (_, { slots }) => () => h(tag, slots.default?.()) })
  let recebido: Record<string, unknown> = {}
  const McpConexaoModal = defineComponent({
    props: ['open', 'plainKey'],
    setup: (p) => () => { recebido = { open: p.open, plainKey: p.plainKey }; return h('i') },
  })
  const temChave = estado !== 'sem chave'
  const guardado = { has_key: temChave, enabled: temChave && estado !== 'desligada', key_masked: temChave ? MASCARADA : null, last_used_at: null, permissions: { carteira: true, mercado: true, teses: true, news: true } }
  const status = ref<Record<string, unknown> | null>(null)
  const plainKey = ref<string | null>(null)
  let cargas = 0
  let geradas = 0
  conta = {
    status, plainKey, busy: ref(false), loading: ref(false),
    hydrate: async () => {
      if (++cargas === 1 && estado === 'não carregou') throw new Error('fora do ar')
      status.value = guardado
    },
    rotate: async () => { geradas++; plainKey.value = CHAVE; status.value = { ...guardado, has_key: true, enabled: true } },
  }
  ladoDoNuxt('client')
  const m = await montarNoCliente(SecaoMcp, {
    NuxtLink, McpConexaoModal, NuBotaoSeta: slot('button'), NuEyebrow: slot('span'), NuLinkSeta: slot('a'), MarcaCorte: slot('i'),
  })
  await assentar()
  return {
    ...m,
    cargas: () => cargas, geradas: () => geradas, janela: () => recebido,
    fim: () => { ladoDoNuxt('server'); m.desmontar(); ladoDoNuxt(null) },
  }
}

/**
 * Se o toque chega ao elemento: o `pointer-events` que o estilo do arquivo dá a
 * ele, herdado de quem está por fora. A montagem não tem CSS, e uma trava dessas
 * deixa o botão mudo com o clique dele funcionando no teste.
 */
function toqueChega(arquivo: string, caminho: string[][]): boolean {
  const estilo = /<style scoped>([\s\S]*)<\/style>/.exec(readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8'))![1]!
  const regras: { partes: string[][]; valor: string }[] = []
  postcss.parse(estilo).walkDecls('pointer-events', (d) => {
    for (const s of (d.parent as Rule).selectors) regras.push({ partes: s.split(/\s+/).map((p) => p.split('.').slice(1)), valor: d.value })
  })
  const casa = (partes: string[][], ate: string[][]): boolean =>
    partes.at(-1)!.every((c) => ate.at(-1)!.includes(c))
    && (partes.length === 1 || ate.some((_, i) => i > 0 && casa(partes.slice(0, -1), ate.slice(0, i))))
  let valor = 'auto'
  for (let i = 1; i <= caminho.length; i++) {
    // vale a regra mais específica; no empate, a última
    const venceu = regras.filter((r) => casa(r.partes, caminho.slice(0, i))).sort((a, b) => a.partes.flat().length - b.partes.flat().length).at(-1)
    if (venceu) valor = venceu.valor
  }
  return valor !== 'none'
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
  assert.match(j.opcao('Claude').texto, /em conta de empresa, quem administra adiciona/)
  await j.opcao('Claude').clicar()

  assert.match(j.tela(), /Passo 1 de 2/)
  assert.ok(j.tela().includes(CHAVE))
  assert.ok(j.tela().includes('O Claude abre uma janela para você conferir o endereço. Clique em Conectar e cole a sua chave.'))
  // quem confere o endereço precisa saber qual é o certo, e o Claude tem duas etapas antes de Conectar
  assert.ok(j.tela().includes(`O endereço certo é ${MCP_ENDPOINT}. Se aparecerem Continuar e Adicionar, clique neles antes de Conectar.`))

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
    links.push(...[...j.todos('rbcx__acao'), ...j.todos('rbcx__link')].map((a) => a.props.href))
    if (n < 4) await j.seguir().clicar()
  }
  assert.deepEqual(links, ['https://chatgpt.com/plugins', 'https://chatgpt.com/plugins?view=personal'],
    'só as páginas oficiais, a de criar e a de instalar, e sem a chave')
  assert.match(telas[0]!, /Add custom MCP server/)
  assert.match(telas[0]!, /depende do seu plano/)
  assert.ok(telas[1]!.includes(MCP_ENDPOINT))
  assert.match(telas[1]!, /OAuth/)
  assert.match(telas[1]!, /Create as a plugin/)
  assert.ok(telas[2]!.includes(CHAVE))
  assert.match(telas[2]!, /[Ii]nstale o plugin/)
  assert.match(telas[2]!, /abra o que você criou e clique no \+ para instalar/)
  assert.match(telas[2]!, /Autorizar/)
  assert.match(telas[3]!, /Se aparecerem as opções Chat e Work, escolha Work\. Digite @/)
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
    // quem já guardou a chave segue daqui, pela página oficial de cada um
    assert.deepEqual(j.todos('rbcx__link').map((a) => a.props.href),
      [assistente === 'Claude' ? linkConectorClaude(MARCA.nome) : 'https://chatgpt.com/plugins?view=personal'], assistente)
    // a chave só aparece ao ser gerada: não dá para copiar depois
    assert.match(j.tela(), /aparece uma única vez/, assistente)
    assert.doesNotMatch(j.tela(), /Copie de lá/, assistente)
    // o gesto da tela é gerar a chave: seguir é de quem já ligou, e fica em segundo plano
    assert.equal(j.seguir().texto, 'Já conectei', assistente)
    assert.match(String(j.seguir().props.class), /rbcx__btn--ghost/, assistente)
    j.fim()
  }
})

test('a última tela diz de onde vem a carteira, e nenhuma outra fala dela', async () => {
  const nota = 'Para o assistente ler a sua carteira, conecte os seus bancos na Aportou. A conexão faz parte da assinatura.'
  for (const [assistente, chave] of CASOS) {
    const caso = `${assistente}, ${chave ? 'com' : 'sem'} a chave`
    const telas = await percorrer(assistente, chave)
    assert.equal(telas.length, assistente === 'Claude' ? 3 : 5, caso)
    assert.ok(telas.at(-1)!.includes(nota), caso)
    // a frase pronta também fica fora: ela responde com qualquer chave
    for (const t of telas) assert.doesNotMatch(t.replace(nota, ''), /carteira/i, caso)
  }
})

test('a chave serve nos dois assistentes: a janela manda usar a mesma e avisa que gerar outra derruba a atual', async () => {
  for (const [assistente, chave] of CASOS) {
    const caso = `${assistente}, ${chave ? 'com' : 'sem'} a chave`
    const telas = await percorrer(assistente, chave)
    assert.match(telas[0]!, /conectar os dois com a mesma chave/, caso)
    const daChave = telas.at(-2)!
    if (chave) {
      assert.match(daChave, /Guarde a chave: ela não aparece de novo depois que você sair desta página\. Se gerar outra, esta para de valer\./, caso)
    } else {
      assert.match(daChave, /Já guardou a sua chave\? Use a mesma/, caso)
      assert.match(daChave, /Se gerar outra, a antiga para de valer e o assistente já ligado precisa da nova\./, caso)
    }
  }
})

test('em Configurações, o aviso vem ao lado de "Gerar nova chave", antes do clique', async () => {
  const comChave = await abrirSecao('com chave')
  const aviso = comChave.todos('mcp__key-nota')[0]
  const botao = comChave.todos('mcp__regen')[0]!
  assert.equal(botao.texto, 'Gerar nova chave')
  assert.equal(aviso?.texto, 'Se gerar outra, a atual para de valer e o assistente já ligado precisa da nova.')
  assert.equal(botao.props['aria-describedby'], aviso.props.id, 'o leitor de tela lê o aviso junto do botão')
  assert.equal(comChave.geradas(), 0)
  assert.equal(comChave.janela().open, false)
  await botao.clicar()
  await assentar()
  assert.equal(comChave.geradas(), 1)
  assert.deepEqual(comChave.janela(), { open: true, plainKey: CHAVE }, 'a janela abre com a chave nova')
  comChave.fim()

  // a primeira chave não derruba nada: sem aviso
  const semChave = await abrirSecao('sem chave')
  assert.match(semChave.texto(), /Você ainda não tem uma chave/)
  assert.equal(semChave.todos('mcp__key-nota').length, 0)
  semChave.fim()
})

test('em Configurações, o toque chega a quem liga o MCP, e só a ele quando a pessoa desligou', async () => {
  // o interruptor sempre responde. Sem chave, ou se ela não carregou, o botão do painel também
  const RESPONDEM: Record<Estado, string[]> = {
    'com chave': ['msw', 'mcp__regen', 'mcp__perm', 'mcp__docs'],
    'desligada': ['msw'],
    'sem chave': ['msw', 'mcp__gerar', 'mcp__docs'],
    'não carregou': ['msw', 'mcp__gerar', 'mcp__docs'],
  }
  for (const [estado, respondem] of Object.entries(RESPONDEM) as [Estado, string[]][]) {
    const s = await abrirSecao(estado)
    const naTela = ['msw', 'mcp__regen', 'mcp__gerar', 'mcp__perm', 'mcp__docs'].filter((c) => s.todos(c).length)
    assert.deepEqual(naTela.filter((c) => toqueChega('app/components/conta/ContaMcp.vue', s.todos(c)[0]!.caminho)), respondem, estado)
    s.fim()
  }
})

test('sem chave, "Gerar minha chave" gera a chave e abre a janela com ela', async () => {
  const s = await abrirSecao('sem chave')
  const gerar = s.todos('mcp__gerar')[0]!
  assert.equal(gerar.texto, 'Gerar minha chave')
  await gerar.clicar()
  await assentar()
  assert.equal(s.geradas(), 1)
  assert.deepEqual(s.janela(), { open: true, plainKey: CHAVE })
  s.fim()
})

test('se a chave não carregou, "Tentar de novo" busca outra vez e ela aparece', async () => {
  const s = await abrirSecao('não carregou')
  assert.match(s.texto(), /Não consegui carregar sua chave agora/)
  const tentar = s.todos('mcp__gerar')[0]!
  assert.equal(tentar.texto, 'Tentar de novo')
  await tentar.clicar()
  await assentar()
  assert.equal(s.cargas(), 2)
  assert.doesNotMatch(s.texto(), /Não consegui carregar/)
  assert.equal(s.todos('mcp__key')[0]?.texto, MASCARADA)
  s.fim()
})

test('cada botão Copiar copia o que está ao lado dele', async () => {
  let copiado = ''
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => { copiado = t } } })
  const frase = `${MARCA.nome}, o que mudou hoje em PETR4, VALE3 e HGLG11?`
  for (const [assistente, esperado] of [['Claude', [CHAVE, frase]], ['ChatGPT', [MCP_ENDPOINT, CHAVE, frase]]] as const) {
    const j = await abrir(CHAVE)
    await j.opcao(assistente).clicar()
    const copiados: string[] = []
    for (let ultima = false; !ultima;) {
      const quadros = j.todos('rbcx__code')
      for (const [i, botao] of j.todos('rbcx__copy').entries()) {
        await botao.clicar()
        assert.equal(copiado, quadros[i]!.texto, assistente)
        copiados.push(copiado)
      }
      ultima = j.seguir().texto === 'Concluir'
      if (!ultima) await j.seguir().clicar()
    }
    assert.deepEqual(copiados, esperado, assistente)
    j.fim()
  }

  // em Configurações, logo depois de gerar
  const s = await abrirSecao('sem chave')
  await s.todos('mcp__gerar')[0]!.clicar()
  await assentar()
  copiado = ''
  await s.todos('mcp__copy')[0]!.clicar()
  assert.equal(copiado, CHAVE)
  s.fim()
})

test('trocar de passo leva o foco ao título novo, na ida e na volta', async () => {
  for (const assistente of ['Claude', 'ChatGPT'] as const) {
    const j = await abrir(CHAVE)
    // o botão clicado some com a tela: sem isto, o foco cai fora da janela e o passo não é lido
    const noTitulo = () => assert.equal(j.foco(), 'rbcx__title', j.tela())
    await j.opcao(assistente).clicar()
    noTitulo()
    assert.equal(j.props('rbcx__title')?.tabindex, '-1', 'sem tabindex, um título não recebe foco')
    while (j.seguir().texto !== 'Concluir') { await j.seguir().clicar(); noTitulo() }
    while (!j.todos('rbcx__opcao').length) { await j.todos('rbcx__btn')[0]!.clicar(); noTitulo() }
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
