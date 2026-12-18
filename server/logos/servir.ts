/**
 * Logo de ativo pelo próprio domínio (auditoria #62). DESLIGADO POR PADRÃO
 * (APORTOU_LOGOS_PELO_DOMINIO=1 no BUILD liga; a rota lê o mesmo valor do build que o
 * NuAssetLogo, server/utils/variaveis-do-build.ts — revisão final, B7).
 *
 * Hoje toda logo vem de icons.brapi.dev, um terceiro sem preconnect: DNS e TLS a mais antes
 * da 1ª logo. Ligado, o NuAssetLogo pede `/logo-ativo/<TICKER>.svg` e esta rota repassa a
 * MESMA imagem, byte a byte, com cache longo na borda. Lista fechada: só esse host e só
 * `/icons/<TICKER>.svg` com ticker em maiúsculas e dígitos (nada de URL arbitrária).
 * Falha do terceiro → resposta de erro → o `@error` do <img> cai no tile de letra, como hoje.
 *
 * Servido do nosso domínio, um SVG aberto direto como documento rodaria script na nossa
 * origem: a resposta vai com CSP `sandbox` e sem nada além de estilos embutidos e imagens
 * data:, e só repassa o que o terceiro marca como image/svg+xml.
 */
export const ORIGEM_DAS_LOGOS = 'https://icons.brapi.dev'
const ARQUIVO = /^([A-Z0-9]{1,12})\.svg$/

/** a origem: a do terceiro; um dublê local só para o laboratório (127.0.0.1) */
export function origemDasLogos(env: Record<string, string | undefined> = process.env): string {
  const d = env.APORTOU_LOGOS_ORIGEM
  return d && /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(d) ? d : ORIGEM_DAS_LOGOS
}

export function urlDaLogo(arquivo: string, origem = ORIGEM_DAS_LOGOS): string | null {
  const m = ARQUIVO.exec(arquivo)
  return m ? `${origem}/icons/${m[1]}.svg` : null
}

export const CABECALHOS_DA_LOGO = {
  'content-type': 'image/svg+xml',
  'cache-control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
  'x-content-type-options': 'nosniff',
} as const

export interface RespostaDaLogo { status: number, headers: Record<string, string>, corpo: Uint8Array | null }

/** Teto do corpo repassado (revisão final, B7): a maior logo da Brapi tem poucos KB. */
export const TETO_DA_LOGO_BYTES = 200 * 1024

/** Lê o corpo até o teto; passou do teto, cancela e devolve null. */
async function corpoComTeto(r: Response, teto: number): Promise<Uint8Array | null> {
  const declarado = Number(r.headers.get('content-length') ?? NaN)
  if (Number.isFinite(declarado) && declarado > teto) { await r.body?.cancel().catch(() => {}); return null }
  if (!r.body) return new Uint8Array(await r.arrayBuffer())
  const partes: Uint8Array[] = []
  let total = 0
  const leitor = r.body.getReader()
  for (;;) {
    const { done, value } = await leitor.read()
    if (done) break
    total += value.byteLength
    if (total > teto) { await leitor.cancel().catch(() => {}); return null }
    partes.push(value)
  }
  const corpo = new Uint8Array(total)
  let i = 0
  for (const p of partes) { corpo.set(p, i); i += p.byteLength }
  return corpo
}

/** busca a logo e devolve a resposta da rota (sem h3, para o teste) */
export async function servirLogo(arquivo: string, buscar: typeof fetch = fetch, origem = ORIGEM_DAS_LOGOS, esperaMs = 3000): Promise<RespostaDaLogo> {
  const url = urlDaLogo(arquivo, origem)
  if (!url) return { status: 404, headers: { 'cache-control': 'public, s-maxage=86400' }, corpo: null }
  try {
    const r = await buscar(url, { signal: AbortSignal.timeout(esperaMs), redirect: 'error' })
    if (r.status === 404) return { status: 404, headers: { 'cache-control': 'public, s-maxage=3600' }, corpo: null }
    const tipo = r.headers.get('content-type') ?? ''
    if (!r.ok || !/^image\/svg\+xml\s*(;|$)/i.test(tipo)) { await r.body?.cancel().catch(() => {}); return { status: 502, headers: { 'cache-control': 'no-store' }, corpo: null } }
    const corpo = await corpoComTeto(r, TETO_DA_LOGO_BYTES)
    if (!corpo) return { status: 502, headers: { 'cache-control': 'no-store' }, corpo: null }
    return { status: 200, headers: { ...CABECALHOS_DA_LOGO }, corpo }
  }
  catch {
    return { status: 504, headers: { 'cache-control': 'no-store' }, corpo: null }
  }
}
