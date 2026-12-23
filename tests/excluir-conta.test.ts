/**
 * Excluir a própria conta pelo site (23/12/2026). Primeiro a regra, sem Nuxt: a palavra que confirma, a
 * frase de cada resposta da API, o que some do navegador e a ordem do que acontece depois do 200. Depois
 * a tela de verdade: o bloco no fim da Segurança de /conta, a /conta-excluida e a página pública
 * /excluir-conta. A rota nunca é chamada: a rede aqui é uma lista anotada.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { defineComponent, h, nextTick, ref } from 'vue'
import type { EntitlementsApi } from '../app/types/assinatura.ts'
import {
  APAGADO_COM_A_CONTA,
  AVISOS_DA_EXCLUSAO,
  CONTA_EXCLUIDA,
  DEVOLUCAO_AO_EXCLUIR,
  ENTRAR_PARA_EXCLUIR,
  criarControleExclusao,
  falhaDaExclusao,
  limparNavegador,
  linhaDaAssinaturaAoExcluir,
  palavraConfere,
  podeTerDevolucao,
  type FalhaDaExclusao,
} from '../app/utils/excluirConta.ts'
import { CONSENT_COOKIE, CONSENT_STORAGE_KEY } from '../app/utils/consent.ts'
import { EMAIL_SUPORTE } from '../app/utils/json-ld.ts'
import { sanitizeRedirect } from '../app/utils/auth.ts'
import { EMPRESA } from '../shared/utils/empresa.ts'
import { MARCA } from '../shared/utils/marca.ts'
import { globais, ladoDoNuxt, montarNoCliente, renderizar, urlDe } from './montar-sfc.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
/** o texto que a pessoa lê, sem as etiquetas do HTML */
const limpo = (html: string) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
/** o erro que o $fetch joga: com status quando a API respondeu, sem quando a rede caiu */
const erroHttp = (status?: number) => Object.assign(new Error('falhou'), status === undefined ? {} : { statusCode: status })
const plano = (status: string | null): EntitlementsApi => ({
  plan: status ? { slug: 'redentia', name: 'Redentia' } : null,
  subscription: status ? { status, trial_ends_at: null, current_period_end: null } : null,
  has_active_subscription: status === 'active' || status === 'trialing',
})

/* ————— a regra ————— */

test('só a palavra EXCLUIR confirma; caixa e espaço nas pontas não contam', () => {
  for (const s of ['EXCLUIR', 'excluir', 'Excluir', ' EXCLUIR ', 'excluir\t']) assert.equal(palavraConfere(s), true, JSON.stringify(s))
  for (const s of ['', ' ', 'EXCLUI', 'EXCLUIRR', 'EXCLUIR CONTA', 'EX CLUIR', 'APAGAR', 'sim']) assert.equal(palavraConfere(s), false, JSON.stringify(s))
})

test('cada resposta da API vira o aviso certo', () => {
  const casos: Array<[number | undefined, FalhaDaExclusao]> = [
    [409, 'suporte'],
    [401, 'sessao'],
    [503, 'tente'], [500, 'tente'], [429, 'tente'], [403, 'tente'], [422, 'tente'],
    // sem resposta: a rede caiu, ou o caminho desistiu de esperar a API
    [undefined, 'rede'], [0, 'rede'], [502, 'rede'], [504, 'rede'], [524, 'rede'],
  ]
  for (const [status, esperado] of casos) assert.equal(falhaDaExclusao(status, false), esperado, String(status))
  // depois de um pedido sem resposta, o 401 pode ser a conta que já saiu: não é "sessão vencida"
  assert.equal(falhaDaExclusao(401, true), 'talvez')
  assert.equal(falhaDaExclusao(409, true), 'suporte')
  assert.equal(falhaDaExclusao(503, true), 'tente')
})

test('os avisos dizem o que fazer e não prometem o que o site não sabe', () => {
  assert.deepEqual(Object.keys(AVISOS_DA_EXCLUSAO).sort(), ['rede', 'sessao', 'suporte', 'talvez', 'tente'])
  assert.equal(AVISOS_DA_EXCLUSAO.suporte.saida, 'suporte')
  assert.equal(AVISOS_DA_EXCLUSAO.talvez.saida, 'suporte')
  assert.equal(AVISOS_DA_EXCLUSAO.sessao.saida, 'entrar')
  assert.equal(AVISOS_DA_EXCLUSAO.rede.saida, undefined)
  assert.equal(AVISOS_DA_EXCLUSAO.tente.saida, undefined)
  for (const [nome, a] of Object.entries(AVISOS_DA_EXCLUSAO)) {
    assert.ok(a.texto.length > 0, nome)
    // um 503 pode chegar no meio do caminho: nenhum aviso garante que ficou tudo como estava
    assert.doesNotMatch(a.texto, /nada foi|continua (?:como|igual)|segue (?:como|igual)|—|–/i, nome)
  }
})

test('a assinatura só aparece quando está viva; sem a leitura do plano, a frase é condicional', () => {
  for (const s of ['trialing', 'active', 'past_due', 'incomplete']) {
    assert.equal(linhaDaAssinaturaAoExcluir(plano(s)), 'A sua assinatura é encerrada na hora, sem esperar o fim do período.', s)
  }
  for (const s of ['canceled', 'incomplete_expired', null]) assert.equal(linhaDaAssinaturaAoExcluir(plano(s)), null, String(s))
  assert.equal(linhaDaAssinaturaAoExcluir(null), 'Se você tem assinatura, ela é encerrada na hora.')
})

test('a devolução é dita a quem pode ter pago há pouco, e não a quem ainda não pagou nada', () => {
  assert.equal(podeTerDevolucao(plano('active')), true)
  assert.equal(podeTerDevolucao(null), true, 'sem a leitura do plano, a frase já é condicional')
  for (const s of ['trialing', 'past_due', 'incomplete', 'canceled', 'incomplete_expired', null]) assert.equal(podeTerDevolucao(plano(s)), false, String(s))
  // a frase é a dos Termos: se o prazo ou os casos mudarem lá, mudam aqui
  assert.match(DEVOLUCAO_AO_EXCLUIR, /assinou, renovou ou mudou de plano nos últimos 7 dias/)
  assert.match(ler('app/pages/institucional/terms.vue'), /em até 7 \(sete\) dias da aquisição, renovação ou alteração do Plano/)
  // um fato, sem pergunta nem oferta
  assert.doesNotMatch(DEVOLUCAO_AO_EXCLUIR, /\?|desconto|—|–/)
})

/** Um Storage de mentira que se comporta como o do navegador: tirar uma chave muda o índice das outras. */
function armazem(inicial: Record<string, string>) {
  const m = new Map(Object.entries(inicial))
  return {
    chaves: () => [...m.keys()],
    get length() { return m.size },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v) },
    removeItem: (k: string) => { m.delete(k) },
    clear: () => { m.clear() },
  }
}

test('a limpeza tira do navegador tudo o que é da pessoa e guarda só a escolha dos cookies', () => {
  const local = armazem({ 'nu:hidden-values': '1', 'nu:sim-pending': '{}', [CONSENT_STORAGE_KEY]: '1.granted', 'nu:busca:recentes': '[]', redentia_chat_client_id: 'x' })
  const sessao = armazem({ 'nu:chat:pergunta-pos-login': 'x', 'aportou:perguntas': '{}' })
  limparNavegador(() => local, () => sessao)
  assert.deepEqual(local.chaves(), [CONSENT_STORAGE_KEY])
  assert.deepEqual(sessao.chaves(), [])
})

test('navegador que bloqueia o armazenamento não derruba a limpeza', () => {
  const sessao = armazem({ 'aportou:assunto': 'x' })
  assert.doesNotThrow(() => limparNavegador(() => { throw new Error('bloqueado') }, () => sessao))
  assert.deepEqual(sessao.chaves(), [], 'um que falha não impede o outro')
  const local = armazem({ 'nu:briefing-prefs': '{}' })
  assert.doesNotThrow(() => limparNavegador(() => local, () => { throw new Error('bloqueado') }))
  assert.deepEqual(local.chaves(), [])
})

/* ————— o controle ————— */

function montarControle(pedir: () => Promise<unknown> = async () => ({}), limpar: () => void = () => {}) {
  const ordem: string[] = []
  const estado = { aberto: { value: false }, palavra: { value: '' }, enviando: { value: false }, falha: { value: null as FalhaDaExclusao | null } }
  const controle = criarControleExclusao({
    estado,
    pedir: () => { ordem.push('pedir'); return pedir() },
    limpar: () => { ordem.push('limpar'); limpar() },
    encerrarSessao: () => { ordem.push('sessão') },
    irPara: (caminho) => { ordem.push(caminho) },
  })
  return { ordem, estado, ...controle }
}

test('sem a palavra certa nenhum pedido sai', async () => {
  const c = montarControle()
  c.abrir()
  for (const s of ['', 'EXCLUI', 'sim']) {
    c.estado.palavra.value = s
    await c.confirmar()
  }
  assert.deepEqual(c.ordem, [])
  assert.equal(c.estado.enviando.value, false)
})

test('depois do 200: limpa o navegador, encerra a sessão e só então muda de tela; o botão não volta a acender', async () => {
  const c = montarControle()
  c.abrir()
  c.estado.palavra.value = 'EXCLUIR'
  await c.confirmar()
  assert.deepEqual(c.ordem, ['pedir', 'limpar', 'sessão', '/conta-excluida'])
  assert.equal(c.estado.enviando.value, true, 'até a página sair, o pedido segue travado')
  await c.confirmar()
  assert.equal(c.ordem.filter((x) => x === 'pedir').length, 1)
})

test('limpeza que falha não segura o fim da sessão', async () => {
  const c = montarControle(undefined, () => { throw new Error('bloqueado') })
  c.estado.palavra.value = 'EXCLUIR'
  await c.confirmar()
  assert.deepEqual(c.ordem, ['pedir', 'limpar', 'sessão', '/conta-excluida'])
})

test('o segundo toque, com o pedido no ar, não manda outro; voltar também espera', async () => {
  let responder!: (v: unknown) => void
  const c = montarControle(() => new Promise((r) => { responder = r }))
  c.abrir()
  c.estado.palavra.value = 'excluir'
  const primeiro = c.confirmar()
  assert.equal(c.estado.enviando.value, true)
  void c.confirmar() // sem esperar: um segundo pedido nunca teria resposta, e o teste ficaria preso em vez de falhar
  c.voltar()
  assert.deepEqual(c.ordem, ['pedir'])
  assert.equal(c.estado.aberto.value, true, 'a confirmação não fecha com o pedido no ar')
  assert.equal(c.estado.palavra.value, 'excluir')
  responder({})
  await primeiro
  assert.deepEqual(c.ordem, ['pedir', 'limpar', 'sessão', '/conta-excluida'])
})

test('409, 503, 401 e rede: o aviso aparece, a palavra digitada fica e o botão destrava, sem mexer na sessão', async () => {
  for (const [status, falha] of [[409, 'suporte'], [503, 'tente'], [401, 'sessao'], [undefined, 'rede']] as const) {
    const c = montarControle(async () => { throw erroHttp(status) })
    c.abrir()
    c.estado.palavra.value = 'EXCLUIR'
    await c.confirmar()
    assert.equal(c.estado.falha.value, falha)
    assert.deepEqual([c.estado.aberto.value, c.estado.palavra.value, c.estado.enviando.value], [true, 'EXCLUIR', false], falha)
    assert.deepEqual(c.ordem, ['pedir'], 'nem limpeza, nem saída, nem outra tela')
  }
})

test('tentar de novo apaga o aviso velho; 401 depois de um pedido sem resposta vira "pode já ter sido"', async () => {
  const respostas = [undefined, 401]
  const vistos: Array<FalhaDaExclusao | null> = []
  const c = montarControle(async () => { vistos.push(c.estado.falha.value); throw erroHttp(respostas.shift()) })
  c.abrir()
  c.estado.palavra.value = 'EXCLUIR'
  await c.confirmar()
  assert.equal(c.estado.falha.value, 'rede')
  assert.deepEqual(c.ordem, ['pedir'], 'a rede que caiu não limpa nada: a conta pode estar de pé')
  await c.confirmar()
  assert.equal(c.estado.falha.value, 'talvez')
  assert.deepEqual(vistos, [null, null], 'com o pedido no ar não sobra aviso da tentativa anterior')
  // a conta pode já ter saído: o navegador é limpo, e a sessão fica, porque o fim dela recarrega a página e leva o aviso
  assert.deepEqual(c.ordem, ['pedir', 'pedir', 'limpar'])
  assert.deepEqual([c.estado.aberto.value, c.estado.palavra.value, c.estado.enviando.value], [true, 'EXCLUIR', false])
})

test('limpeza que falha não engole o aviso de que a conta pode já ter saído', async () => {
  const respostas = [undefined, 401]
  const c = montarControle(async () => { throw erroHttp(respostas.shift()) }, () => { throw new Error('bloqueado') })
  c.estado.palavra.value = 'EXCLUIR'
  await c.confirmar()
  await c.confirmar()
  assert.deepEqual([c.estado.falha.value, c.estado.enviando.value], ['talvez', false])
})

test('voltar fecha a confirmação e esquece a palavra e o aviso', async () => {
  const c = montarControle(async () => { throw erroHttp(503) })
  c.abrir()
  c.estado.palavra.value = 'EXCLUIR'
  await c.confirmar()
  c.voltar()
  assert.deepEqual([c.estado.aberto.value, c.estado.palavra.value, c.estado.falha.value], [false, '', null])
})

/* ————— a tela em /conta ————— */

const token = ref<string | null>(null)
const ent = ref<EntitlementsApi | null>(null)
let ordem: string[] = []
let leiturasDoPlano = 0
let rede: Array<{ url: string; method?: string; headers?: Record<string, string>; retry?: number }> = []
let responderApi: () => Promise<unknown> = async () => ({ message: 'Conta excluída.' })
let meta: { layout?: boolean; middleware?: Array<() => unknown> } = {}
let seo: Record<string, unknown> = {}
let cabeca: { title?: string; meta?: Array<{ name: string; content: string }> } = {}
let cookieDaSessao: string | null = null

globais({
  MARCA, EMPRESA,
  useAuthState: () => ({ token, clearSession: () => { ordem.push('sessão'); token.value = null } }),
  useApi: () => ({
    publicFetch: (url: string, o: Record<string, unknown> = {}) => { rede.push({ url, ...o }); return responderApi() },
    authFetch: () => { throw new Error('o authFetch limpa a sessão e leva ao /login no 401') },
  }),
  useAssinatura: () => ({ ent, carregar: async () => { leiturasDoPlano++; return ent.value } }),
  useChatPainel: () => ({ abrirConversas: () => { ordem.push('conversas') } }),
  useMe: async () => ({ data: ref({ user: { id: 1, name: 'Ana', email: 'ana@exemplo.com' } }) }),
  navigateTo: async (p: string) => { ordem.push(p) },
  useCookie: () => ({ value: cookieDaSessao }),
  definePageMeta: (m: typeof meta) => { meta = m },
  usePageSeo: (s: typeof seo) => { seo = s },
  useHead: (s: typeof cabeca) => { cabeca = s },
  resolveComponent: () => Link, // o NuxtLink que o NuLinkSeta pede quando tem `to`
})
const componente = async (p: string) => (await import(urlDe(p))).default
const ContaField = await componente('app/components/conta/ContaField.vue')
const NuLinkSeta = await componente('app/components/nu/NuLinkSeta.vue')
const ContaExcluir = await componente('app/components/conta/ContaExcluir.vue')
const Casca = defineComponent({ setup: (_p, { slots }) => () => h('div', slots.default?.()) })
const Link = defineComponent({ props: ['to', 'href'], setup: (p, { slots }) => () => h('a', { href: p.to ?? p.href }, slots.default?.()) })

/** Um document.cookie de mentira: lê todos, grava um, e o Max-Age=0 apaga, como no navegador. */
function pote(inicial: Record<string, string>) {
  const m = new Map(Object.entries(inicial))
  return {
    nomes: () => [...m.keys()],
    get cookie() { return [...m].map(([nome, valor]) => `${nome}=${valor}`).join('; ') },
    set cookie(linha: string) {
      const [par, ...atributos] = linha.split(';').map((s) => s.trim())
      const [nome, valor] = par!.split('=')
      if (atributos.includes('Max-Age=0')) m.delete(nome!)
      else m.set(nome!, valor ?? '')
    },
  }
}
const DO_NAVEGADOR = ['window', 'document', 'location'] as const
function navegadorDeMentira() {
  const local = armazem({ 'nu:hidden-values': '1', [CONSENT_STORAGE_KEY]: '1.denied' })
  const sessao = armazem({ 'nu:visita-convites': '1' })
  const cookies = pote({ _ga: 'GA1.1.1.1', _clck: 'x', [CONSENT_COOKIE]: '1.granted' })
  Object.assign(globalThis, { window: { localStorage: local, sessionStorage: sessao }, document: cookies, location: { hostname: 'aportou.com.br' } })
  return { local, sessao, cookies }
}
async function abrirEmConta(assinatura: EntitlementsApi | null = plano(null)) {
  token.value = 'sessao-de-teste'
  ent.value = assinatura
  ordem = []
  rede = []
  leiturasDoPlano = 0
  responderApi = async () => ({ message: 'Conta excluída.' })
  const navegador = navegadorDeMentira()
  ladoDoNuxt('client')
  const m = await montarNoCliente(ContaExcluir, { ContaField, NuLinkSeta })
  return {
    m,
    navegador,
    tocar: async (classe: string) => { m.disparar(classe, 'click'); await nextTick(); await nextTick() },
    digitar: async (valor: string) => { m.disparar('cfl__input', 'input', { target: { value: valor } }); await nextTick() },
    enviar: async () => { m.disparar('cxc__form', 'submit'); await new Promise((r) => setTimeout(r, 0)); await nextTick() },
    fim: () => { m.desmontar(); ladoDoNuxt(null); for (const nome of DO_NAVEGADOR) delete (globalThis as Record<string, unknown>)[nome] },
  }
}

test('o servidor entrega o bloco fechado: o título, o que acontece e o botão, sem campo nem lista', async () => {
  ladoDoNuxt('server')
  const html = await renderizar(ContaExcluir, {}, { ContaField, NuLinkSeta })
  ladoDoNuxt(null)
  assert.match(html, /id="excluir-conta"/)
  assert.match(html, /<h3[^>]*>Excluir a conta<\/h3>/)
  assert.match(limpo(html), /Não dá para desfazer\./)
  assert.match(html, /<button type="button"[^>]*>Excluir a conta<\/button>/)
  assert.doesNotMatch(html, /<input|<form|<li|role="alert"/)
  assert.equal(leiturasDoPlano, 0)
  // o navegador assume por cima do mesmo texto: nada pisca, mesmo para quem tem assinatura
  const c = await abrirEmConta(plano('active'))
  const semEspaco = (t: string) => t.replace(/\s+/g, '')
  assert.equal(semEspaco(c.m.texto()), semEspaco(limpo(html)))
  assert.equal(leiturasDoPlano, 0, 'nem lê o plano antes do toque')
  c.fim()
})

test('o primeiro toque abre a confirmação no lugar, com o que é apagado, e o foco vai para ela', async () => {
  const c = await abrirEmConta()
  assert.equal(c.m.props('cxc__painel'), null)
  await c.tocar('cxc__abrir')
  const t = c.m.texto()
  for (const item of APAGADO_COM_A_CONTA) assert.ok(t.includes(item), item)
  assert.match(t, /Não dá para desfazer\./)
  assert.match(t, /Digite EXCLUIR para confirmar/)
  // no lugar: sem janela por cima da página, e o botão que abriu sai de cena
  assert.equal(c.m.props('cxc__abrir'), null)
  const painel = c.m.props('cxc__painel')!
  assert.deepEqual([painel.role, painel.tabindex], ['group', '-1'])
  assert.ok(painel['aria-labelledby'])
  assert.equal(c.m.foco(), 'cxc__painel')
  assert.equal(rede.length, 0, 'abrir não pede nada à rota de exclusão')
  // voltar devolve o foco ao botão que abriu
  await c.tocar('cxc__voltar')
  assert.equal(c.m.props('cxc__painel'), null)
  assert.match(c.m.foco(), /cxc__abrir/)
  c.fim()
})

test('o que não sai junto é dito antes, com o caminho para apagar', async () => {
  const c = await abrirEmConta()
  await c.tocar('cxc__abrir')
  assert.match(c.m.texto(), /As conversas com a IA não saem junto com a conta\. Se quiser, apague antes\./)
  assert.match(c.m.texto(), /O histórico do valor da carteira também fica guardado, sem o seu nome\./)
  assert.equal(c.m.props('cxc__fica')!.href, '/excluir-conta#o-que-nao-sai-junto')
  await c.tocar('cxc__conversas')
  assert.deepEqual(ordem, ['conversas'])
  assert.ok(c.m.props('cxc__painel'), 'a confirmação continua aberta')
  c.fim()
})

test('a linha da assinatura só aparece para quem tem uma viva', async () => {
  const sem = await abrirEmConta(plano('canceled'))
  await sem.tocar('cxc__abrir')
  assert.doesNotMatch(sem.m.texto(), /assinatura/)
  assert.equal(leiturasDoPlano, 1, 'a abertura confere o plano')
  sem.fim()
  const com = await abrirEmConta(plano('active'))
  await com.tocar('cxc__abrir')
  assert.match(com.m.texto(), /A sua assinatura é encerrada na hora, sem esperar o fim do período\./)
  assert.ok(com.m.props('cxc__assinatura'), 'numa linha própria, não colada na frase de antes')
  com.fim()
})

test('a devolução dos 7 dias vem com o e-mail como link, só para quem tem assinatura paga', async () => {
  const paga = await abrirEmConta(plano('active'))
  await paga.tocar('cxc__abrir')
  assert.ok(paga.m.texto().includes(`${DEVOLUCAO_AO_EXCLUIR} ${EMAIL_SUPORTE}.`), paga.m.texto())
  const email = String(paga.m.props('cxc__devolver')!.href)
  assert.match(email, new RegExp(`^mailto:${EMAIL_SUPORTE}\\?subject=`))
  assert.doesNotMatch(decodeURIComponent(email), /excluir/i, 'o assunto é a devolução, não a exclusão')
  paga.fim()
  for (const status of ['trialing', 'past_due', null]) {
    const c = await abrirEmConta(plano(status))
    await c.tocar('cxc__abrir')
    assert.equal(c.m.props('cxc__devolver'), null, String(status))
    assert.doesNotMatch(c.m.texto(), /devolução/, String(status))
    c.fim()
  }
})

test('o campo ajuda quem digita no celular: maiúsculas, sem correção, e a palavra como está no rótulo', async () => {
  const c = await abrirEmConta()
  await c.tocar('cxc__abrir')
  const form = c.m.props('cxc__form')!
  assert.deepEqual([form.autocapitalize, form.autocorrect], ['characters', 'off'])
  assert.match(ler('app/components/conta/ContaExcluir.vue'), /\.cxc__form :deep\(\.cfl__input\) \{[^}]*text-transform: uppercase/)
  c.fim()
})

test('o botão só acende com a palavra certa', async () => {
  const c = await abrirEmConta()
  await c.tocar('cxc__abrir')
  assert.equal(c.m.props('cxc__excluir')!.disabled, true)
  await c.digitar('EXCLUI')
  assert.equal(c.m.props('cxc__excluir')!.disabled, true)
  await c.enviar()
  assert.equal(rede.length, 0, 'o Enter com a palavra errada não manda nada')
  await c.digitar('EXCLUIR')
  assert.equal(c.m.props('cxc__excluir')!.disabled, false)
  c.fim()
})

test('confirmar manda um DELETE /auth/me com a sessão, trava o segundo toque e leva à tela final', async () => {
  const c = await abrirEmConta(plano('active'))
  let responder!: (v: unknown) => void
  responderApi = () => new Promise((r) => { responder = r })
  await c.tocar('cxc__abrir')
  await c.digitar('excluir')
  // o lugar do anúncio já está na página, vazio: o leitor de tela só lê o que muda dentro dele
  assert.equal(c.m.props('nu-sr')!.role, 'status')
  assert.doesNotMatch(c.m.texto(), /Excluindo/)
  assert.equal(c.m.props('cxc__voltar')!.disabled, false)
  await c.enviar()
  assert.equal(rede.length, 1)
  assert.deepEqual([rede[0]!.url, rede[0]!.method, rede[0]!.headers, rede[0]!.retry], ['/auth/me', 'DELETE', { Authorization: 'Bearer sessao-de-teste' }, 0])
  // no ar: o botão diz o que faz, segue focável e o campo não muda
  const botao = c.m.props('cxc__excluir')!
  assert.deepEqual([botao.disabled, botao['aria-disabled'], botao['aria-busy']], [false, true, true])
  assert.equal(c.m.props('cfl__input')!.readonly, true)
  assert.match(c.m.texto(), /Excluindo a contaVoltarExcluindo a conta\.$/, 'no botão e no anúncio')
  assert.equal(c.m.props('cxc__voltar')!.disabled, true)
  await c.enviar()
  assert.equal(rede.length, 1, 'o segundo toque não manda outro pedido')
  assert.deepEqual(ordem, [])

  responder({ message: 'Conta excluída.' })
  await new Promise((r) => setTimeout(r, 0))
  assert.deepEqual(ordem, ['sessão', CONTA_EXCLUIDA])
  assert.equal(token.value, null)
  assert.deepEqual(c.navegador.local.chaves(), [CONSENT_STORAGE_KEY])
  assert.deepEqual(c.navegador.sessao.chaves(), [])
  assert.deepEqual(c.navegador.cookies.nomes(), [CONSENT_COOKIE], 'os cookies de medição saem; a escolha fica')
  c.fim()
})

test('409: o suporte com o e-mail como link; 503: tente de novo; a confirmação continua como estava', async () => {
  const c = await abrirEmConta()
  await c.tocar('cxc__abrir')
  await c.digitar('EXCLUIR')
  responderApi = async () => { throw erroHttp(409) }
  await c.enviar()
  assert.equal(c.m.props('cxc__aviso')!.role, 'alert')
  assert.match(c.m.texto(), new RegExp(`Esta conta é excluída pelo suporte\\. Escreva para ${EMAIL_SUPORTE}\\.`))
  assert.match(String(c.m.props('cxc__email')!.href), new RegExp(`^mailto:${EMAIL_SUPORTE}`))
  assert.equal(c.m.props('cfl__input')!.value, 'EXCLUIR')
  assert.deepEqual([token.value, ordem], ['sessao-de-teste', []], 'a sessão continua de pé')

  responderApi = async () => { throw erroHttp(503) }
  await c.enviar()
  assert.match(c.m.texto(), /Não deu para excluir a conta agora\. Tente de novo em instantes\./)
  assert.equal(c.m.props('cxc__email'), null)
  assert.equal(c.m.props('cxc__excluir')!.disabled, false)
  assert.equal(c.m.props('cxc__voltar')!.disabled, false)
  assert.deepEqual(c.navegador.sessao.chaves(), ['nu:visita-convites'], 'nada foi limpo do navegador')
  c.fim()
})

test('401: a frase fica na tela e "Entrar de novo" leva ao login com a volta para este bloco', async () => {
  const c = await abrirEmConta()
  await c.tocar('cxc__abrir')
  await c.digitar('EXCLUIR')
  responderApi = async () => { throw erroHttp(401) }
  await c.enviar()
  assert.match(c.m.texto(), /Sua sessão venceu\. Entre de novo para excluir a conta\./)
  assert.deepEqual(ordem, [], 'ninguém sai da página sem pedir')
  await c.tocar('cxc__entrar')
  assert.deepEqual(ordem, ['sessão', ENTRAR_PARA_EXCLUIR])
  const volta = new URL(ENTRAR_PARA_EXCLUIR, 'https://exemplo.com').searchParams.get('redirect')
  assert.equal(sanitizeRedirect(volta), '/conta#excluir-conta', 'o /login aceita e guarda a âncora')
  c.fim()
})

test('rede fora: a frase pede para conferir a internet; o 401 seguinte não diz que a sessão venceu', async () => {
  const c = await abrirEmConta()
  await c.tocar('cxc__abrir')
  await c.digitar('EXCLUIR')
  responderApi = async () => { throw erroHttp() }
  await c.enviar()
  assert.match(c.m.texto(), /A resposta não chegou\. Confira a sua internet e tente de novo\./)
  assert.deepEqual(c.navegador.sessao.chaves(), ['nu:visita-convites'], 'a rede que caiu não limpa nada')
  responderApi = async () => { throw erroHttp(401) }
  await c.enviar()
  assert.match(c.m.texto(), /a conta pode já ter sido excluída/)
  assert.ok(c.m.texto().includes(EMAIL_SUPORTE))
  assert.equal(c.m.props('cxc__entrar'), null, 'entrar de novo criaria outra conta')
  // a conta pode já ter saído: o navegador fica limpo como no 200, e a página não sai do lugar com o aviso
  assert.deepEqual([c.navegador.local.chaves(), c.navegador.sessao.chaves(), c.navegador.cookies.nomes()], [[CONSENT_STORAGE_KEY], [], [CONSENT_COOKIE]])
  assert.deepEqual([token.value, ordem], ['sessao-de-teste', []])
  c.fim()
})

test('o bloco fecha a Segurança de /conta, depois da sessão atual', async () => {
  ladoDoNuxt('server')
  const Seguranca = await componente('app/components/conta/ContaSeguranca.vue')
  const ContaSection = await componente('app/components/conta/ContaSection.vue')
  const html = await renderizar(Seguranca, {}, { ContaSection, ContaField, NuLinkSeta, ContaExcluir, NuPillButton: Casca })
  ladoDoNuxt(null)
  const t = limpo(html)
  assert.ok(t.indexOf('Sessão atual') > 0 && t.indexOf('Sessão atual') < t.indexOf('Excluir a conta'), t)
  assert.ok(t.endsWith('Excluir a conta'), 'nada vem depois do botão')
})

/* ————— a tela final ————— */

test('/conta-excluida confirma, sem layout, fora do Google e sem rota com sessão', async () => {
  const Pagina = await componente('app/pages/conta-excluida.vue')
  const WhatsappPassagem = await componente('app/components/WhatsappPassagem.vue')
  ladoDoNuxt('server')
  const html = await renderizar(Pagina, {}, { WhatsappPassagem, NuTopoMarca: Casca, HomeNovaSeta: Casca, NuBotaoSeta: Link, NuxtLink: Link })
  ladoDoNuxt(null)
  assert.match(html, /role="status"[^>]*>\s*<h1[^>]*>Sua conta foi excluída\.<\/h1>/)
  assert.match(limpo(html), /O seu cadastro foi apagado\. A sessão terminou em todos os aparelhos\./)
  assert.doesNotMatch(limpo(html), /carteira|banco|tudo/i, 'só o que o 200 garante')
  assert.match(html, /<a href="\/"/)
  assert.equal(meta.layout, false)
  assert.deepEqual(cabeca.meta, [{ name: 'robots', content: 'noindex,nofollow' }])
  assert.match(ler('nuxt.config.ts'), /'\/conta-excluida': \{ headers: \{ 'cache-control': 'private, no-store' \} \}/)
  for (const arquivo of ['app/pages/conta-excluida.vue', 'app/components/WhatsappPassagem.vue']) {
    assert.doesNotMatch(ler(arquivo), /\$fetch|useFetch|useAsyncData|useApi|authFetch|publicFetch|useMe\b|useAssinatura/, arquivo)
  }
})

test('quem abre /conta-excluida com a sessão de pé vai para /conta: a tela não diz o que não aconteceu', async () => {
  const guarda = meta.middleware![0]!
  const rodar = async (lado: 'server' | 'client', cookie: string | null) => {
    ordem = []
    cookieDaSessao = cookie
    ladoDoNuxt(lado)
    await guarda()
    ladoDoNuxt(null)
    return ordem
  }
  assert.deepEqual(await rodar('server', 'sessao-de-teste'), ['/conta'])
  assert.deepEqual(await rodar('server', null), [])
  // no navegador, logo depois do 200, o cookie ainda pode estar sendo apagado: a guarda não olha
  assert.deepEqual(await rodar('client', 'sessao-de-teste'), [])
})

/* ————— a página pública ————— */

const LegalText = await componente('app/components/legal/LegalText.vue')
const LegalBlocks = await componente('app/components/legal/LegalBlocks.vue')
type Secao = { id: string; title: string; blocks: unknown[] }
/** O documento sem o índice e sem a entrada ao rolar: os blocos e os links são os de verdade. */
const LegalDoc = defineComponent({
  props: ['sections', 'intro', 'toc'],
  setup: (p) => () => h('article', [
    h(LegalBlocks, { blocks: p.intro ?? [] }),
    ...(p.sections as Secao[]).flatMap((s) => [h('h2', { id: s.id }, s.title), h(LegalBlocks, { blocks: s.blocks })]),
  ]),
})
const LegalHero = defineComponent({ props: ['eyebrow', 'title', 'updated'], setup: (p) => () => h('h1', p.title) })

test('/excluir-conta diz o caminho no site e no aplicativo, o que é apagado, o prazo e o e-mail', async () => {
  const Pagina = await componente('app/pages/excluir-conta.vue')
  const html = await renderizar(Pagina, {}, { LegalHero, LegalDoc, LegalBlocks, LegalText })
  const t = limpo(html)
  assert.match(html, /<h1[^>]*>Excluir a conta<\/h1>/)
  assert.match(t, /Aportou/)
  assert.deepEqual([...html.matchAll(/<h2 id="([^"]+)">([^<]+)</g)].map((m) => m[2]), [
    'Pelo site', 'Pelo aplicativo no iPhone', 'O que é apagado', 'A assinatura', 'Em quanto tempo', 'O que não sai junto', 'Se você não consegue entrar',
  ])
  // a mesma lista da confirmação em /conta, e as mesmas palavras dos botões
  for (const item of APAGADO_COM_A_CONTA) assert.ok(t.includes(item), item)
  const confirmacao = ler('app/components/conta/ContaExcluir.vue')
  for (const rotulo of ['Excluir a conta agora', 'EXCLUIR']) assert.ok(t.includes(rotulo) && confirmacao.includes(rotulo), rotulo)
  // o link leva quem não entrou ao login e devolve ao bloco; quem já entrou, o /login manda direto
  assert.ok(html.includes(`href="${ENTRAR_PARA_EXCLUIR}"`))
  assert.ok(html.includes(`href="mailto:${EMAIL_SUPORTE}`))
  assert.ok(html.includes('href="/institucional/privacy'))
  assert.match(t, /na hora/)
  // a página não promete que "tudo" some
  assert.doesNotMatch(t, /apagad[ao]s? tudo|tudo (?:é|será) apagado|—|–/i)
})

test('/excluir-conta diz o que não sai junto, a devolução e quem confirma a conta sem acesso ao e-mail', async () => {
  const Pagina = await componente('app/pages/excluir-conta.vue')
  const html = await renderizar(Pagina, {}, { LegalHero, LegalDoc, LegalBlocks, LegalText })
  const secao = (id: string) => {
    const daqui = html.slice(html.indexOf(`<h2 id="${id}"`))
    const fim = daqui.indexOf('<h2', 3)
    return fim < 0 ? daqui : daqui.slice(0, fim)
  }
  // o histórico da carteira sobrevive à exclusão: não pode estar na lista do que sai, e tem de estar na do que fica
  assert.ok(!APAGADO_COM_A_CONTA.some((item) => item === 'A sua carteira' || /histórico/.test(item)))
  const fica = limpo(secao('o-que-nao-sai-junto'))
  assert.match(fica, /conversas com a IA/)
  assert.match(fica, /histórico da sua carteira: o valor em cada dia, com os ativos que ela tinha, e a última vez que você a abriu/)
  assert.match(fica, new RegExp(`Para apagar também as conversas, as anotações e o histórico da carteira, escreva para ${EMAIL_SUPORTE} antes de excluir a conta\\.`))
  // a devolução é a dos Termos, e a página leva à cláusula
  const assinatura = secao('assinatura')
  assert.match(limpo(assinatura), /encerrada na hora/)
  assert.ok(limpo(assinatura).includes(`${DEVOLUCAO_AO_EXCLUIR} ${EMAIL_SUPORTE}`))
  assert.match(assinatura, /href="\/institucional\/terms#cancelamento-usuario"/)
  assert.match(ler('app/pages/institucional/terms.vue'), /id: 'cancelamento-usuario'/)
  // a confirmação é do suporte: a página não pede dado pessoal a ninguém
  const semAcesso = limpo(secao('sem-acesso'))
  assert.match(semAcesso, /antes de excluir, o suporte confirma que a conta é sua/)
  assert.doesNotMatch(semAcesso, /celular|CPF|telefone|nome completo|nascimento/i)
})

test('/excluir-conta fica fora do Google, do sitemap e da busca, e tem o cache das páginas de texto', async () => {
  assert.equal(seo.path, '/excluir-conta')
  assert.equal(seo.robots, 'noindex, follow')
  for (const arquivo of ['server/utils/site-pages.ts', 'server/routes/llms.txt.ts', 'app/utils/buscaPaginas.ts', 'app/utils/topo.ts']) {
    assert.doesNotMatch(ler(arquivo), /excluir-conta|conta-excluida/, arquivo)
  }
  ;(globalThis as Record<string, unknown>).defineEventHandler = (f: unknown) => f
  const { cacheControlDaRequisicao } = await import('../server/middleware/cache-sessao.ts')
  assert.equal(cacheControlDaRequisicao('/excluir-conta', {}), 'public, s-maxage=86400, stale-while-revalidate=604800')
  assert.equal(cacheControlDaRequisicao('/excluir-conta', { 'nu:token': 'x' }), 'private, no-store')
  assert.equal(cacheControlDaRequisicao('/conta-excluida', {}), null)
})

test('a Política de Privacidade leva à página de exclusão', async () => {
  const Pagina = await componente('app/pages/institucional/privacy.vue')
  const html = await renderizar(Pagina, {}, { LegalHero, LegalDoc, LegalBlocks, LegalText })
  const contatos = html.slice(html.indexOf('id="contatos"'))
  assert.match(contatos, /<a[^>]*href="\/excluir-conta"[^>]*>Excluir a conta<\/a>/)
})

test('os Termos levam à página de exclusão, sem mudar a cláusula do cancelamento por e-mail', async () => {
  const Pagina = await componente('app/pages/institucional/terms.vue')
  const html = await renderizar(Pagina, {}, { LegalHero, LegalDoc, LegalBlocks, LegalText })
  const daqui = html.slice(html.indexOf('id="cancelamento-usuario"'))
  const clausula = daqui.slice(0, daqui.indexOf('<h2'))
  assert.match(clausula, /<a[^>]*href="\/excluir-conta"[^>]*>Excluir a conta<\/a>/)
  assert.match(limpo(clausula), /deverá enviar um e-mail com a solicitação para relacionamento@redentia\.com\.br/)
  assert.match(limpo(clausula), /reembolsará integralmente o valor pago pelo Usuário/)
})
