/**
 * Logo de ativo pelo próprio domínio (auditoria #62). DESLIGADO POR PADRÃO
 * (APORTOU_LOGOS_PELO_DOMINIO=1 no build e no runtime liga).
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

/** busca a logo e devolve a resposta da rota (sem h3, para o teste) */
export async function servirLogo(arquivo: string, buscar: typeof fetch = fetch, origem = ORIGEM_DAS_LOGOS, esperaMs = 3000): Promise<RespostaDaLogo> {
  const url = urlDaLogo(arquivo, origem)
  if (!url) return { status: 404, headers: { 'cache-control': 'public, s-maxage=86400' }, corpo: null }
  try {
    const r = await buscar(url, { signal: AbortSignal.timeout(esperaMs), redirect: 'error' })
    if (r.status === 404) return { status: 404, headers: { 'cache-control': 'public, s-maxage=3600' }, corpo: null }
    const tipo = r.headers.get('content-type') ?? ''
    if (!r.ok || !/^image\/svg\+xml\b/i.test(tipo)) return { status: 502, headers: { 'cache-control': 'no-store' }, corpo: null }
    return { status: 200, headers: { ...CABECALHOS_DA_LOGO }, corpo: new Uint8Array(await r.arrayBuffer()) }
  }
  catch {
    return { status: 504, headers: { 'cache-control': 'no-store' }, corpo: null }
  }
}
