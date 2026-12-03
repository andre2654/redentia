/**
 * markedSeguro — o markdown do chat sai seguro já no `marked.parse`, sem
 * depender do DOMPurify.
 *
 * Por que (03/12/2026): o Message.vue do chat renderiza o markdown da IA com
 * `v-html`. O DOMPurify só carrega no client, depois da hidratação (o jsdom do
 * isomorphic-dompurify quebra no SSR da Vercel). Até lá, no HTML do SSR e no
 * primeiro frame, o HTML do marked ia cru. Uma resposta com `<img onerror>`
 * (o conteúdo do LLM pode trazer texto de notícia ou de página lida pela IA)
 * rodava script na página logada.
 *
 * O que muda no marked (síncrono, roda igual no SSR e no client):
 *  - HTML cru do markdown (bloco ou inline) sai ESCAPADO, como texto.
 *  - Link e imagem só ficam com href/src http(s), mailto, tel ou relativo.
 *    `javascript:`, `data:` e afins viram só o texto do link.
 * O DOMPurify do client continua como segunda camada.
 */
import type { MarkedExtension, Tokens } from 'marked'

const PROTOCOLOS_OK = /^(https?|mailto|tel)$/i

function escaparHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * true quando o endereço pode ir num href/src. Relativo sem esquema passa;
 * com esquema, só http(s), mailto e tel. Entidade HTML (`&#58;`, `&#x61;`)
 * em endereço que não começa por esquema permitido é recusada, porque o
 * browser a decodifica e pode remontar um `javascript:`.
 */
export function hrefSeguro(href: string | null | undefined): boolean {
  // o browser ignora espaço e caracteres de controle dentro do esquema
  // eslint-disable-next-line no-control-regex
  const limpo = String(href ?? '').replace(/[\u0000- \u007F]+/g, '')
  if (!limpo) return false
  const doisPontos = limpo.indexOf(':')
  const antes = doisPontos === -1 ? '' : limpo.slice(0, doisPontos)
  // dois-pontos depois de /, ? ou # é caminho, não esquema
  const temEsquema = doisPontos !== -1 && !/[/?#]/.test(antes)
  if (temEsquema) return PROTOCOLOS_OK.test(antes)
  return !limpo.includes('&')
}

export const extensaoMarkedSegura: MarkedExtension = {
  renderer: {
    html(token: Tokens.HTML | Tokens.Tag): string {
      return escaparHtml(token.text)
    },
    link(token: Tokens.Link): string | false {
      if (hrefSeguro(token.href)) return false // o renderer padrão do marked
      return this.parser.parseInline(token.tokens)
    },
    image(token: Tokens.Image): string | false {
      if (hrefSeguro(token.href)) return false
      return escaparHtml(token.text)
    },
  },
}

let registrado = false

/** Registra a extensão no `marked` global uma vez (idempotente). */
export function ensureMarkedSeguro(m: { use: (...ext: MarkedExtension[]) => unknown }): void {
  if (registrado) return
  registrado = true
  m.use(extensaoMarkedSegura)
}
