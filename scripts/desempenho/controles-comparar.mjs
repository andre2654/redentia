/**
 * Veredito do teste de controles alternáveis (revisão da leva 2a, item 5): o
 * teste falha (código ≠ 0) quando um passo difere da referência (o que fica
 * visível E a forma escondida, depois de cada troca de filtro e de cada
 * travessia do ponto de quebra) ou quando a página candidata tem erro de
 * console ou de página que a referência não tem.
 * `res`: { 'porta@largura': { passos: [...], erros: [...] } }.
 */
export function compararControles(res, ref) {
  const linhas = []
  let falhou = false
  for (const k of Object.keys(res)) {
    const [p, l] = k.split('@')
    const r = res[`${ref}@${l}`]
    if (!r) { linhas.push(`${k} sem referência ${ref}@${l}`); falhou = true; continue }
    const passos = Math.max(res[k].passos.length, r.passos.length)
    const dif = []
    for (let i = 0; i < passos; i++) {
      if (JSON.stringify(res[k].passos[i]) !== JSON.stringify(r.passos[i])) dif.push(res[k].passos[i]?.nome ?? r.passos[i]?.nome ?? `passo ${i}`)
    }
    const sem = (e) => e.replace(/127\.0\.0\.1:\d+/g, '127.0.0.1:PORTA')
    const daRef = new Set(r.erros.map(sem))
    const novos = p === ref ? [] : res[k].erros.filter((e) => !daRef.has(sem(e)))
    if (dif.length || novos.length) falhou = true
    linhas.push(`${k} passos ${res[k].passos.length} difs vs ${ref} ${dif.length} ${dif.join(' | ')} erros ${res[k].erros.length} novos ${novos.length} ${novos.slice(0, 2).join(' || ')}`)
  }
  return { falhou, linhas }
}
