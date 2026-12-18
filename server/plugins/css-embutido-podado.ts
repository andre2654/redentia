// C4 (laboratório): poda do CSS embutido; ver server/utils/css-embutido-podado.ts.
// Os escopos do entry.css vêm do build (nitro.virtual '#escopos-do-entry' em nuxt.config.ts).
import escopos from '#escopos-do-entry'
import cssPorEscopo from '#css-por-escopo'
import { marcarFolhasDaEspera, podarCssEmbutido } from '../utils/css-embutido-podado.ts'

// null no dev (sem build do cliente): a poda fica desligada.
const protegidos = escopos ? new Set<string>(escopos) : null

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html) => {
    if (!protegidos) return
    const documento = ' ' + html.htmlAttrs.join(' ') + ' ' + html.bodyAttrs.join(' ') + html.bodyPrepend.join('') + html.body.join('') + html.bodyAppend.join('')
    const podados = new Set<string>()
    html.head = podarCssEmbutido(html.head, documento, protegidos, podados)
    if (cssPorEscopo) html.head = marcarFolhasDaEspera(html.head, podados, cssPorEscopo)
  })
})
