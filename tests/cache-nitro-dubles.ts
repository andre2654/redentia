/**
 * Dublê mínimo do `defineCachedFunction` do Nitro para teste de política de
 * cache: guarda por chave só o que passa no `validate` (o padrão do Nitro é
 * `value !== undefined`), sem prazo (o teste limpa com `limpar`). Mesma regra
 * de `nitropack/dist/runtime/internal/cache.mjs`: entrada inválida não é
 * gravada e a próxima chamada lê de novo.
 */
type Opcoes = { name?: string; getKey?: (...a: unknown[]) => string; validate?: (e: { value: unknown }) => boolean }
const lojas: Array<Map<string, unknown>> = []
export const opcoesPorNome: Record<string, Opcoes> = {}

export function defineCachedFunction<A extends unknown[], R>(fn: (...a: A) => Promise<R>, o: Opcoes = {}) {
  const loja = new Map<string, unknown>()
  lojas.push(loja)
  if (o.name) opcoesPorNome[o.name] = o
  return async (...a: A): Promise<R> => {
    const chave = o.getKey ? o.getKey(...a) : JSON.stringify(a)
    if (loja.has(chave)) return loja.get(chave) as R
    const value = await fn(...a)
    const valido = o.validate ? o.validate({ value }) : value !== undefined
    if (valido) loja.set(chave, value)
    return value
  }
}

export function limpar() { for (const l of lojas) l.clear() }
