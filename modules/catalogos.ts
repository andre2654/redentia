import { join, relative } from 'node:path'
import { addTemplate, defineNuxtModule } from '@nuxt/kit'
import { createJiti } from 'jiti'
import type { GuideDoc } from '../app/types/guias'
import type { GlossaryTerm } from '../app/types/glossario'

// A rotina editorial continua mantendo um único registry. O servidor de sitemap
// usa esse registry intacto. No app, a Busca nunca precisa do corpo dos artigos.
export default defineNuxtModule({
  async setup(_, nuxt) {
    // O renderer trataria cada import dinâmico como um link de prefetch.
    // Mantém o preload dos módulos usados no SSR e o prefetch do NuxtLink,
    // sem baixar os demais artigos e painéis fechados ao ler um documento.
    nuxt.hook('build:manifest', (manifest) => {
      for (const recurso of Object.values(manifest)) {
        recurso.dynamicImports = recurso.dynamicImports?.filter(id =>
          !/biblioteca(?:\/|%2F)|(?:AssinaturaQuiz|CadastroFolha|EspiarAtivo|ChatPainel|ChatSeletor)\.vue/.test(id))
      }
    })
    const src = nuxt.options.srcDir
    const loader = createJiti(import.meta.url, { alias: { '~': src }, moduleCache: false })
    const guias = await loader.import<typeof import('../app/content/guias')>(src + '/content/guias/index.ts')
    const glossario = await loader.import<typeof import('../app/content/glossario')>(src + '/content/glossario/index.ts')
    const json = JSON.stringify
    const gerar = (arquivo: string, conteudo: string) =>
      addTemplate({ filename: 'biblioteca/' + arquivo + '.ts', getContents: () => conteudo, write: true })

    // Auditoria 17/12/2026, #19: a chave do artigo no manifesto do cliente (a mesma
    // que o Vite grava para o import dinâmico do template). A página a põe em
    // ssrContext.modules no SSR, e o renderer emite o modulepreload do chunk do
    // artigo no HTML, em vez de o navegador descobri-lo só ao rodar a página.
    const chaveNoManifesto = (nome: string) => relative(nuxt.options.srcDir,
      join(nuxt.options.rootDir, 'virtual:nuxt:' + encodeURIComponent(join(nuxt.options.buildDir, 'biblioteca', nome + '.ts'))))
    function artigos(tipo: string, docs: (GuideDoc | GlossaryTerm)[]) {
      const chaves: Record<string, string> = {}
      const entradas = docs.map(doc => {
        if (!/^[a-z0-9-]+$/.test(doc.slug)) throw new Error('Slug inválido: ' + doc.slug)
        const nome = tipo + '-' + doc.slug
        gerar(nome, 'export default ' + json(doc))
        chaves[doc.slug] = chaveNoManifesto(nome)
        return json(doc.slug) + ': () => import("./' + nome + '").then(m => m.default)'
      })
      gerar(tipo, 'export default {\n' + entradas.join(',\n') + '\n}\nexport const chaves: Record<string, string> = ' + json(chaves))
    }
    artigos('guias', Object.values(guias.GUIDE_DOCS))
    artigos('glossario', glossario.allTerms)
    const destaque = guias.FEATURED_GUIDE
    const fichas = Object.values(guias.GUIDE_DOCS).map(({ slug, title, tag, dek, minutes, datePublished, dateModified, summary, sections }) =>
      [slug, { slug, title, tag, dek, minutes, datePublished, dateModified, summary, sections: sections.map(({ title }) => ({ title })) }])
    gerar('guias-fichas', 'export default ' + json(Object.fromEntries(fichas)))
    gerar('guias-cartoes', 'export const GUIDES = ' + json(guias.GUIDES) +
      '\nexport const FEATURED_GUIDE = ' + json({ slug: destaque.slug, title: destaque.title, tag: destaque.tag, minutes: destaque.minutes }))
    gerar('termos', 'export default ' + json(glossario.allTerms.map(({ slug, term, short, letter }) => ({ slug, term, short, letter }))))
    nuxt.hook('builder:watch', (_event, path) => {
      if (/content\/(guias|glossario)\//.test(path)) return nuxt.callHook('restart', { hard: false })
    })
  },
})
