/**
 * Monta componentes .vue no `node --test`, sem Nuxt e sem dependência nova:
 * o compilador de SFC do próprio Vue (vue/compiler-sfc) e o strip de tipos do
 * Node. Um gancho de módulo resolve o alias `~/` e compila o .vue ao importar;
 * o que o Nuxt auto-importa (computed, useId, os utils) vira global com
 * `globais()`, e os componentes auto-registrados vão no app de `renderizar()`.
 * Só para teste de montagem (renderiza sem erro e mostra os números): o CSS
 * fica de fora.
 */
import { registerHooks, stripTypeScriptTypes } from 'node:module'
import { existsSync } from 'node:fs'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parse, compileScript } from 'vue/compiler-sfc'
import * as vue from 'vue'
import { renderToString } from 'vue/server-renderer'
import type { Component } from 'vue'

const raiz = new URL('../app/', import.meta.url)
/** nomes que o Nuxt auto-importa e o template compilado lê como `_ctx.x` */
const autoImportados = new Set<string>()

registerHooks({
  resolve(especificador, contexto, proximo) {
    if (especificador.startsWith('~/')) {
      const base = new URL(especificador.slice(2), raiz)
      for (const ext of ['', '.ts', '.vue', '/index.ts']) {
        const u = new URL(base.href + ext)
        if (existsSync(fileURLToPath(u)) && (ext || /\.(ts|vue)$/.test(u.pathname))) return { url: u.href, shortCircuit: true }
      }
    }
    // import relativo sem extensão (o Nitro resolve `../../app/utils/x`): tenta `.ts`
    if (/^\.\.?\//.test(especificador) && !/\.[a-z]+$/.test(especificador) && contexto.parentURL) {
      const u = new URL(especificador + '.ts', contexto.parentURL)
      if (existsSync(fileURLToPath(u))) return { url: u.href, shortCircuit: true }
    }
    return proximo(especificador, contexto)
  },
  load(url, contexto, proximo) {
    // os plugins do app (.ts) também leem `import.meta.server/client`: o mesmo `ladoDoNuxt()`
    if (url.startsWith(new URL('plugins/', raiz).href) && url.endsWith('.ts')) {
      const r = proximo(url, contexto)
      const fonte = String(r.source).replace(/import\.meta\.(server|client)\b/g, (_m, lado: string) => `globalThis.__ladoNuxt?.${lado}`)
      return { format: 'module', source: stripTypeScriptTypes(fonte), shortCircuit: true }
    }
    if (!url.endsWith('.vue')) return proximo(url, contexto)
    const arquivo = fileURLToPath(url)
    const { descriptor, errors } = parse(readFileSync(arquivo, 'utf8'), { filename: arquivo })
    if (errors.length) throw errors[0]
    const id = createHash('sha1').update(arquivo).digest('hex').slice(0, 8)
    const script = compileScript(descriptor, { id, inlineTemplate: true })
    let codigo = stripTypeScriptTypes(script.content)
    // o auto-import do Nuxt no template: `_ctx.valorDaPeca` vira o global
    codigo = codigo.replace(/_ctx\.([A-Za-z_$][\w$]*)/g, (m, nome: string) => (autoImportados.has(nome) ? nome : m))
    // `import.meta.server`/`client` do Nuxt: o teste escolhe o lado com
    // `ladoDoNuxt()`; sem escolha, continuam indefinidos como no Node.
    codigo = codigo.replace(/import\.meta\.(server|client)\b/g, (_m, lado: string) => `globalThis.__ladoNuxt?.${lado}`)
    return { format: 'module', source: codigo, shortCircuit: true }
  },
})

/** Põe no escopo global o que o Nuxt auto-importaria (a API do Vue e os utils passados). */
export function globais(...modulos: Array<Record<string, unknown>>) {
  const g = globalThis as Record<string, unknown>
  for (const nome of ['computed', 'ref', 'reactive', 'watch', 'useId', 'nextTick', 'onMounted', 'onBeforeUnmount']) {
    g[nome] = (vue as Record<string, unknown>)[nome]
    autoImportados.add(nome)
  }
  for (const m of modulos) {
    for (const [nome, v] of Object.entries(m)) {
      g[nome] = v
      autoImportados.add(nome)
    }
  }
}

/** `import.meta.server` e `import.meta.client` dos .vue montados daqui em diante. */
export function ladoDoNuxt(lado: 'server' | 'client' | null) {
  (globalThis as Record<string, unknown>).__ladoNuxt = lado ? { server: lado === 'server', client: lado === 'client' } : undefined
}

/**
 * Monta no "cliente" sem DOM: um renderizador do próprio Vue sobre nós em
 * memória, dentro de um Suspense (para o `await` do setup), e espera o
 * Suspense resolver. Roda `onMounted`, ao contrário do renderToString.
 * Devolve o texto montado e a desmontagem.
 */
export async function montarNoCliente(comp: Component, registrados: Record<string, Component> = {}) {
  type No = { tipo: string; texto: string; filhos: No[]; pai: No | null; props: Record<string, unknown>; focus: () => void }
  let focado: No | null = null
  const novo = (tipo: string, texto = ''): No => {
    const n: No = { tipo, texto, filhos: [], pai: null, props: {}, focus: () => { focado = n } }
    return n
  }
  const { createApp } = vue.createRenderer<No, No>({
    createElement: (t) => novo(t),
    createText: (t) => novo('#text', t),
    createComment: (t) => novo('#comment', t),
    setText: (n, t) => { n.texto = t },
    setElementText: (n, t) => { n.filhos = [novo('#text', t)] },
    insert: (n, pai, ref) => {
      if (n.pai) n.pai.filhos.splice(n.pai.filhos.indexOf(n), 1)
      n.pai = pai
      const i = ref ? pai.filhos.indexOf(ref) : -1
      if (i < 0) pai.filhos.push(n)
      else pai.filhos.splice(i, 0, n)
    },
    remove: (n) => { if (n.pai) { n.pai.filhos.splice(n.pai.filhos.indexOf(n), 1); n.pai = null } },
    parentNode: (n) => n.pai,
    nextSibling: (n) => (n.pai ? n.pai.filhos[n.pai.filhos.indexOf(n) + 1] ?? null : null),
    patchProp: (n, chave, _antes, depois) => { n.props[chave] = depois },
    // o alvo do <Teleport to="body">: o que vai para lá também conta como tela
    querySelector: () => raizNo,
  })
  const raizNo = novo('raiz')
  let erro: unknown = null
  let resolvido!: () => void
  const pronto = new Promise<void>(r => { resolvido = r })
  const app = createApp({ render: () => vue.h(vue.Suspense, { onResolve: () => resolvido() }, { default: () => vue.h(comp) }) })
  for (const [nome, c] of Object.entries(registrados)) app.component(nome, c)
  app.config.warnHandler = () => {}
  app.config.errorHandler = (err) => { erro = err }
  app.mount(raizNo)
  await Promise.race([pronto, new Promise(r => setTimeout(r, 2000))])
  await vue.nextTick()
  const texto = (n: No): string => (n.tipo === '#text' ? n.texto : n.tipo === '#comment' ? '' : n.filhos.map(texto).join(''))
  const achar = (n: No, classe: string): No | null => {
    if (String(n.props.class ?? '').split(/\s+/).includes(classe)) return n
    for (const f of n.filhos) { const a = achar(f, classe); if (a) return a }
    return null
  }
  const caminhoDe = (n: No): string[][] => [...(n.pai ? caminhoDe(n.pai) : []), String(n.props.class ?? '').split(/\s+/)]
  return {
    texto: () => { if (erro) throw erro; return texto(raizNo) },
    /** os atributos do primeiro elemento com a classe (null quando ele não está na tela) */
    props: (classe: string) => achar(raizNo, classe)?.props ?? null,
    /** a classe do elemento que recebeu o último `.focus()` */
    foco: () => String(focado?.props.class ?? ''),
    /** chama o ouvinte `on<Evento>` do primeiro elemento com a classe (o evento borbulha até ele); `dados` entra no evento (`{ target: { value } }`) */
    disparar: (classe: string, evento: string, dados: Record<string, unknown> = {}) => {
      const n = achar(raizNo, classe)
      if (!n) throw new Error(`sem elemento .${classe}`)
      const f = n.props['on' + evento[0]!.toUpperCase() + evento.slice(1)]
      if (typeof f !== 'function') throw new Error(`.${classe} sem ouvinte de ${evento}`)
      f({ type: evento, preventDefault: () => {}, stopPropagation: () => {}, ...dados })
    },
    desmontar: () => app.unmount(),
    erro: () => erro,
    /**
     * todos os elementos com a classe, na ordem da tela. De cada um: o texto, os atributos, as classes de
     * quem está por fora até ele (`caminho`) e o clique, que leva o foco ao elemento como no navegador
     */
    todos: (classe: string) => {
      const achados: No[] = []
      const varrer = (n: No) => {
        if (String(n.props.class ?? '').split(/\s+/).includes(classe)) achados.push(n)
        n.filhos.forEach(varrer)
      }
      varrer(raizNo)
      return achados.map((n) => ({
        texto: texto(n).replace(/\s+/g, ' ').trim(),
        props: n.props,
        caminho: caminhoDe(n),
        clicar: async () => { n.focus(); (n.props.onClick as () => void)(); await vue.nextTick() },
      }))
    },
  }
}

/** Renderiza no servidor (renderToString) com os componentes auto-registrados. */
export async function renderizar(comp: Component, props: Record<string, unknown>, registrados: Record<string, Component> = {}): Promise<string> {
  const app = vue.createSSRApp({ render: () => vue.h(comp, props) })
  for (const [nome, c] of Object.entries(registrados)) app.component(nome, c)
  const avisos: string[] = []
  app.config.warnHandler = (msg) => { avisos.push(msg) }
  app.config.errorHandler = (err) => { throw err }
  const html = await renderToString(app)
  if (avisos.length) throw new Error(`aviso do Vue: ${avisos.join(' | ')}`)
  return html
}

export const urlDe = (p: string) => pathToFileURL(fileURLToPath(new URL(`../${p}`, import.meta.url))).href
