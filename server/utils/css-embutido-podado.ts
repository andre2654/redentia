/**
 * Poda do CSS embutido (laboratório, auditoria 17/12/2026).
 *
 * O `features.inlineStyles` embute o CSS de cada componente usado na página, com
 * todas as variantes e estados (menus abertos, passos do quiz, erros de formulário).
 * Medido no navegador: de 80% a 85% das regras não casam com nada na primeira
 * pintura. Aqui sai do <style> a regra COM ESCOPO de componente ([data-v-…]) que não
 * pode casar com o HTML desta resposta: alguma classe obrigatória do seletor não
 * aparece em nenhum atributo class do documento, ou o atributo data-v-… dela não
 * aparece. É conservador: classe dentro de :not(), :is(), :where(), :has() ou de
 * qualquer parêntese não conta como obrigatória, e seletor com escape (\) fica.
 *
 * O que sai do <style> continua no .css do componente, que a página já baixa sem
 * bloquear (css-sem-bloquear) ou que o import dinâmico do chunk injeta. A exceção é
 * o CSS que mora no entry.css (componentes do chunk de entrada): esse não tem
 * <link> nem import dinâmico, então os escopos dele NUNCA são podados
 * (`escoposProtegidos`).
 */

// aspas duplas ou simples (v-html de artigo pode trazer class='x'; revisão da leva 1, B4)
const RE_CLASSE_ATTR = /\sclass=(?:"([^"]*)"|'([^']*)')/g
const RE_ESCOPO_ATTR = /\s(data-v-[0-9a-f]{8})(?=[\s=>/])/g
const RE_CLASSE_SEL = /\.(-?[_a-zA-Z][_a-zA-Z0-9-]*)/g
const RE_ESCOPO_SEL = /\[(data-v-[0-9a-f]{8})\]/g

function tokensDoHtml(html: string): { classes: Set<string>; escopos: Set<string> } {
  const classes = new Set<string>()
  const escopos = new Set<string>()
  for (const m of html.matchAll(RE_CLASSE_ATTR)) for (const c of (m[1] ?? m[2] ?? '').split(/\s+/)) if (c) classes.add(c)
  for (const m of html.matchAll(RE_ESCOPO_ATTR)) escopos.add(m[1]!)
  return { classes, escopos }
}

/** Tira tudo o que estiver entre parênteses (pseudo-classes funcionais). */
function semParenteses(sel: string): string {
  let out = ''
  let prof = 0
  for (const c of sel) {
    if (c === '(') prof++
    else if (c === ')') prof--
    else if (prof === 0) out += c
  }
  return out
}

function dividirNoTopo(s: string, sep: string): string[] {
  const partes: string[] = []
  let prof = 0
  let ini = 0
  let aspas = ''
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (aspas) { if (c === aspas && s[i - 1] !== '\\') aspas = ''; continue }
    if (c === '"' || c === "'") aspas = c
    else if (c === '(' || c === '[') prof++
    else if (c === ')' || c === ']') prof--
    else if (c === sep && prof === 0) { partes.push(s.slice(ini, i)); ini = i + 1 }
  }
  partes.push(s.slice(ini))
  return partes
}

function seletorPodeCasar(sel: string, t: { classes: Set<string>; escopos: Set<string> }, protegidos: Set<string>): boolean {
  if (sel.includes('\\')) return true
  // classe com caractere fora do ASCII seria lida pela metade: na dúvida, fica
  if (/[^\x00-\x7f]/.test(sel)) return true
  const base = semParenteses(sel)
  for (const m of base.matchAll(RE_ESCOPO_SEL)) {
    if (protegidos.has(m[1]!)) return true
    if (!t.escopos.has(m[1]!)) return false
  }
  // atributos fora de parênteses: [data-v-…] já visto; o resto não decide
  const semAtributos = base.replace(/\[[^\]]*\]/g, '')
  for (const m of semAtributos.matchAll(RE_CLASSE_SEL)) if (!t.classes.has(m[1]!)) return false
  return true
}

/** Percorre um trecho de CSS minificado e devolve só o que fica. */
function podar(css: string, t: { classes: Set<string>; escopos: Set<string> }, protegidos: Set<string>, podados?: Set<string>): string {
  let out = ''
  let i = 0
  const n = css.length
  while (i < n) {
    // prelúdio até { ou ; no nível zero
    let j = i
    let aspas = ''
    let par = 0
    while (j < n) {
      const c = css[j]
      if (aspas) { if (c === aspas && css[j - 1] !== '\\') aspas = ''; j++; continue }
      if (c === '"' || c === "'") aspas = c
      else if (c === '(' || c === '[') par++
      else if (c === ')' || c === ']') par--
      else if (par === 0 && (c === '{' || c === ';' || c === '}')) break
      j++
    }
    if (j >= n) { out += css.slice(i); break }
    if (css[j] === ';' || css[j] === '}') { out += css.slice(i, j + 1); i = j + 1; continue }
    const preludio = css.slice(i, j)
    // acha o } que fecha este bloco
    let k = j + 1
    let prof = 1
    aspas = ''
    let aninhado = false
    while (k < n && prof > 0) {
      const c = css[k]
      if (aspas) { if (c === aspas && css[k - 1] !== '\\') aspas = '' }
      else if (c === '"' || c === "'") aspas = c
      else if (c === '{') { prof++; aninhado = true }
      else if (c === '}') prof--
      k++
    }
    const corpo = css.slice(j + 1, k - 1)
    const p = preludio.trim()
    if (p.startsWith('@')) {
      if (/^@(media|supports|container|layer)\b/.test(p)) {
        const dentro = podar(corpo, t, protegidos, podados)
        if (dentro.trim()) out += preludio + '{' + dentro + '}'
      } else {
        out += css.slice(i, k) // @font-face, @keyframes, @property…: inteiro
      }
    } else if (!p.includes('[data-v-') || aninhado) {
      out += css.slice(i, k)
    } else {
      const vivos = dividirNoTopo(preludio, ',').filter((s) => {
        if (seletorPodeCasar(s, t, protegidos)) return true
        if (podados) for (const m of s.matchAll(RE_ESCOPO_SEL)) podados.add(m[1]!)
        return false
      })
      if (vivos.length) out += vivos.join(',') + '{' + corpo + '}'
    }
    i = k
  }
  return out
}

/**
 * `podados` (opcional) recebe os escopos que perderam alguma regra nesta
 * resposta: as folhas deles são as únicas que a hidratação precisa esperar
 * (revisão da leva 1, R-M3; `marcarFolhasDaEspera`).
 */
export function podarCssEmbutido(head: string[], bodyHtml: string, protegidos: Set<string>, podados?: Set<string>): string[] {
  const t = tokensDoHtml(head.join('') + bodyHtml)
  return head.map((trecho) => trecho.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/g, (_m, a: string, css: string, b: string) => a + (cssSeguroParaPodar(css) ? podar(css, t, protegidos, podados) : css) + b))
}

/**
 * O analisador casa chaves sem entender comentário nem url() sem aspas: um `{` ou
 * `}` ali desalinharia os blocos. Na dúvida, o bloco fica inteiro (revisão B4).
 */
function cssSeguroParaPodar(css: string): boolean {
  return !css.includes('/*') && !/url\(\s*[^"'\s)][^)]*[{}]/.test(css)
}

/**
 * Marca com `data-espera` os <link rel="stylesheet"> dos arquivos que trazem as
 * regras podadas desta resposta (`cssPorEscopo`: escopo → arquivos .css do build).
 * Só esses seguram a hidratação (plugins/00.css-antes-da-hidratacao.client.ts).
 */
export function marcarFolhasDaEspera(head: string[], podados: Set<string>, cssPorEscopo: Record<string, string[]>): string[] {
  const arquivos = new Set<string>()
  for (const e of podados) for (const f of cssPorEscopo[e] ?? []) arquivos.add(f)
  if (!arquivos.size) return head
  return head.map(trecho => trecho.replace(/<link\b[^>]*\brel="stylesheet"[^>]*>/gi, (tag) => {
    const href = /\shref="([^"]+)"/.exec(tag)?.[1] ?? ''
    const nome = href.split('?')[0]!.split('/').pop() ?? ''
    return arquivos.has(nome) && !/\sdata-espera\b/.test(tag) ? tag.replace(/^<link\b/i, '<link data-espera') : tag
  }))
}

/** Escopo → arquivos .css (sem o entry) do cliente, para `marcarFolhasDaEspera`. */
export function cssPorEscopoDosArquivos(arquivos: Record<string, string>): Record<string, string[]> {
  const mapa: Record<string, string[]> = {}
  for (const [nome, css] of Object.entries(arquivos)) {
    if (/^entry\./.test(nome)) continue
    for (const e of escoposDoCss(css)) (mapa[e] ??= []).push(nome)
  }
  return mapa
}

/** Escopos dos componentes cujo CSS vive no entry.css (sem <link> nem import dinâmico). */
export function escoposDoCss(css: string): Set<string> {
  return new Set([...css.matchAll(RE_ESCOPO_SEL)].map((m) => m[1]!))
}
