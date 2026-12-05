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
    return proximo(especificador, contexto)
  },
  load(url, contexto, proximo) {
    if (!url.endsWith('.vue')) return proximo(url, contexto)
    const arquivo = fileURLToPath(url)
    const { descriptor, errors } = parse(readFileSync(arquivo, 'utf8'), { filename: arquivo })
    if (errors.length) throw errors[0]
    const id = createHash('sha1').update(arquivo).digest('hex').slice(0, 8)
    const script = compileScript(descriptor, { id, inlineTemplate: true })
    let codigo = stripTypeScriptTypes(script.content)
    // o auto-import do Nuxt no template: `_ctx.valorDaPeca` vira o global
    codigo = codigo.replace(/_ctx\.([A-Za-z_$][\w$]*)/g, (m, nome: string) => (autoImportados.has(nome) ? nome : m))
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
