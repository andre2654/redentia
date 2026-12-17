/**
 * Leitura memorizada por processo, com teto de espera (auditoria 17/12/2026, #65).
 *
 * - Sucesso válido fica `maxAgeMs` (curto, sem SWR: o número nunca fica mais
 *   velho do que a política de borda já admite).
 * - Falha (ou resultado inválido) fica `falhaMs`, para não martelar a API caída.
 * - Leituras simultâneas da mesma chave dividem a mesma promessa.
 * - `esperar` devolve `null` se o teto estourar; a leitura continua e, se der
 *   certo, abastece a memória para a próxima requisição. Nunca esconde lentidão
 *   com a API saudável: o teto só corta a cauda.
 */
export interface MemoriaComTeto<T> {
  esperar(chave: string, ler: () => Promise<T>, tetoMs: number): Promise<T | null>
  limpar(): void
}

export function criarMemoriaComTeto<T>(opcoes: {
  maxAgeMs: number
  falhaMs: number
  valido: (v: T) => boolean
  agora?: () => number
}): MemoriaComTeto<T> {
  const agora = opcoes.agora ?? Date.now
  const guardados = new Map<string, { ate: number; valor: T | null }>()
  const emVoo = new Map<string, { p: Promise<T | null>; inicio: number }>()

  function iniciar(chave: string, ler: () => Promise<T>) {
    const voo = emVoo.get(chave)
    if (voo) return voo
    const inicio = agora()
    const p = ler().then(
      (v) => {
        const ok = opcoes.valido(v)
        guardados.set(chave, { ate: agora() + (ok ? opcoes.maxAgeMs : opcoes.falhaMs), valor: ok ? v : null })
        // Resultado inválido (base incompleta) ainda serve a QUEM esperou; só não é guardado como bom.
        return v
      },
      () => {
        guardados.set(chave, { ate: agora() + opcoes.falhaMs, valor: null })
        return null
      },
    ).finally(() => emVoo.delete(chave))
    const novo = { p, inicio }
    emVoo.set(chave, novo)
    return novo
  }

  return {
    async esperar(chave, ler, tetoMs) {
      const g = guardados.get(chave)
      if (g && g.ate > agora()) return g.valor
      if (g) guardados.delete(chave)
      const leitura = iniciar(chave, ler)
      // Quem chega com uma leitura já em voo espera só o que sobra do teto dela:
      // com a origem pendurada, ninguém paga o teto inteiro de novo.
      const resta = tetoMs - (agora() - leitura.inicio)
      if (resta <= 0) return null
      let timer: ReturnType<typeof setTimeout> | undefined
      const teto = new Promise<null>((r) => { timer = setTimeout(() => r(null), resta) })
      try {
        return await Promise.race([leitura.p, teto])
      } finally {
        clearTimeout(timer)
      }
    },
    limpar() {
      guardados.clear()
      emVoo.clear()
    },
  }
}
