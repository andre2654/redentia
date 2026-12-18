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
