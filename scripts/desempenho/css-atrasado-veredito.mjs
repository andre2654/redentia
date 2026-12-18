/**
 * Veredito de um passo do css-atrasado.mjs (separado para teste).
 * Abaixo do teto: a captura do candidato tem de bater com a base (nada abriu sem estilo).
 * Acima do teto: o candidato tem de ter hidratado antes de a folha chegar (o plugin
 * soltou no teto) e o clique tem de ter respondido; o estilo pode faltar.
 * Atraso a menos de 500 ms do teto não decide (corrida na fronteira).
 */
export function casoDoAtraso(atrasoMs, tetoMs) {
  if (Math.abs(atrasoMs - tetoMs) < 500) throw new Error(`ATRASO_MS=${atrasoMs} a menos de 500 ms do teto (${tetoMs}): corrida na fronteira, não decide`)
  return atrasoMs > tetoMs ? 'acima' : 'abaixo'
}

export function passoOk({ caso, atrasoMs, pct, limitePct, base, candidato }) {
  if (base?.erro && candidato?.erro) return true // nem a base clica: não mede (pulado)
  if (candidato?.erro) return false
  if (caso === 'acima') return candidato?.hidratouEm != null && candidato.hidratouEm < atrasoMs
  return pct != null && pct <= limitePct
}

/**
 * Quais .css o passo atrasa (agente fe-final, item 4). Medido por HTTP/2 local
 * (dados/frontend-final/i4-*): o teto do plugin vale para as folhas que ele espera
 * (`data-espera`): penduradas ou com 5 s, a página hidrata em ~3,1–3,2 s. Atrasar TODO
 * .css mede outra coisa: o `__vitePreload` do Vite espera o .css de cada chunk importado
 * na hidratação (10–16 s com 5 s por folha, também por HTTP/2), e por HTTP/1.1 as folhas
 * presas ocupam as 6 conexões e seguram o JS (8,2 s ou nunca). Por isso, acima do teto,
 * o padrão é atrasar só as folhas `data-espera` do HTML; abaixo, todas (como antes).
 */
export function modoDoAtraso(caso, env = {}) {
  if (env.SO_HEAD === '1') return 'head'
  if (env.SO_ESPERA === '1') return 'espera'
  if (env.SO_ESPERA === '0') return 'todos'
  return caso === 'acima' ? 'espera' : 'todos'
}

/** As URLs dos .css que o HTML pede: todas as do <head> ou só as marcadas com data-espera. */
export function folhasDoHtml(html, url, soEspera) {
  return new Set([...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)]
    .filter(m => !soEspera || /\bdata-espera\b/.test(m[0]))
    .map(m => m[0].match(/href="([^"]+)"/)?.[1]).filter(Boolean).map(h => new URL(h, url).href))
}
