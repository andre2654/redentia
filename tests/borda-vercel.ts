/**
 * Emulador da borda da Vercel para a home (#54), usado pelo teste e pela sonda do laboratório.
 * Não é a Vercel: é o modelo, escrito aqui por extenso, de como a lista `routes` do
 * `.vercel/output/config.json` decide um pedido de `/`. As regras modeladas:
 *  - as rotas são lidas em ordem; `src` casa com o caminho inteiro (âncoras implícitas);
 *  - `has` exige todas as condições (cookie pelo NOME exato, consulta, cabeçalho);
 *  - `dest` reescreve o caminho (grupos nomeados `$nome`); com `continue: true` a leitura segue
 *    com o caminho reescrito, sem `continue` ela para ali;
 *  - rota só de cabeçalhos (sem `dest`) não decide o destino; `{ handle }` só marca fase (em `/`
 *    não há arquivo estático);
 *  - destino `<f>-isr` com config de prerender = ISR: a entrada é guardada pelo caminho mais as
 *    consultas de `allowQuery` (sem `allowQuery`, a consulta inteira separa entradas) e o render
 *    recebe só o caminho de `__isr_route` (o que o runtime vercel do Nitro faz com
 *    `x-now-route-matches`), sem cookie de sessão (o middleware apaga);
 *  - qualquer outro destino = a função, com o pedido como veio.
 * O que só a prévia da Vercel prova está no roteiro do registro (frontend-leva2e.md, #54).
 */
export type Rota = {
  src?: string
  dest?: string
  continue?: boolean
  handle?: string
  headers?: Record<string, string>
  has?: Array<{ type: 'cookie' | 'query' | 'header' | 'host'; key?: string; value?: string }>
  status?: number
}
export type ConfigDePrerender = { expiration?: number | false; allowQuery?: string[] }
export type Pedido = { caminho: string; consulta?: string; cookies?: Record<string, string> }
export type Destino =
  | { tipo: 'isr'; funcao: string; chave: string; urlDoRender: string }
  | { tipo: 'funcao'; funcao: string }

function condicao(h: NonNullable<Rota['has']>[number], p: Pedido): boolean {
  if (h.type === 'cookie') {
    const v = h.key != null ? p.cookies?.[h.key] : undefined
    return v !== undefined && (h.value == null || v === h.value)
  }
  if (h.type === 'query') {
    const q = new URLSearchParams(p.consulta ?? '')
    return h.key != null && q.has(h.key) && (h.value == null || q.get(h.key) === h.value)
  }
  return false
}

export function rotear(rotas: Rota[], prerenders: Record<string, ConfigDePrerender>, p: Pedido): Destino {
  let caminho = p.caminho
  let consultaDoDestino = ''
  for (const r of rotas) {
    if (r.handle || !r.src) continue
    const m = new RegExp(`^(?:${r.src})$`).exec(caminho)
    if (!m) continue
    if (r.has && !r.has.every(h => condicao(h, p))) continue
    if (!r.dest) continue
    const d = r.dest.replace(/\$([A-Za-z_]\w*|\d+)/g, (_x, n: string) => (/^\d+$/.test(n) ? m[Number(n)] : m.groups?.[n]) ?? '')
    const [pd = '', qd = ''] = d.split('?')
    caminho = pd
    consultaDoDestino = qd
    if (!r.continue) break
  }
  const pre = prerenders[caminho]
  if (pre) {
    const original = new URLSearchParams(p.consulta ?? '')
    const permitidas = pre.allowQuery
    const partes = [...new URLSearchParams(consultaDoDestino)].map(([k, v]) => `${k}=${v}`)
    for (const [k, v] of original) if (!permitidas || permitidas.includes(k)) partes.push(`${k}=${v}`)
    const isr = new URLSearchParams(consultaDoDestino).get('__isr_route') ?? caminho
    return { tipo: 'isr', funcao: caminho, chave: `${caminho}?${partes.sort().join('&')}`, urlDoRender: isr }
  }
  return { tipo: 'funcao', funcao: caminho }
}
