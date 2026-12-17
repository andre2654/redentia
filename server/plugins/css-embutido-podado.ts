// C4 (laboratório): poda do CSS embutido; ver server/utils/css-embutido-podado.ts.
// Os escopos do entry.css vêm do build (nitro.virtual '#escopos-do-entry' em nuxt.config.ts).
import escopos from '#escopos-do-entry'
import { podarCssEmbutido } from '../utils/css-embutido-podado.ts'

const protegidos = new Set<string>(escopos)

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html) => {
    const documento = ' ' + html.htmlAttrs.join(' ') + ' ' + html.bodyAttrs.join(' ') + html.bodyPrepend.join('') + html.body.join('') + html.bodyAppend.join('')
    html.head = podarCssEmbutido(html.head, documento, protegidos)
  })
})
