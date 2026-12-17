import type { TesePayload } from '~/types/tese'
import type { PaginaMes } from './agendaDividendos'

// O devalue do Nuxt compartilha valores, mas repete o nome de cada propriedade
// em cada registro. Para séries homogêneas enviamos os nomes uma única vez.
// As APIs, os componentes e o HTML SSR continuam usando os objetos completos.
type Lista<T extends object> = T[] | { campos: (keyof T)[], valores: T[keyof T][] }

function compactar<T extends object>(itens: T[]): Lista<T> {
  if (itens.length < 2) return itens
  const campos = Object.keys(itens[0]!) as (keyof T)[]
  if (!campos.length || campos.some(c => c === '__proto__')) return itens
  const valores: T[keyof T][] = []
  for (const item of itens) {
    // Preservar também a diferença entre uma propriedade ausente e uma nula.
    const chaves = Object.keys(item)
    if (chaves.length !== campos.length || chaves.some((c, i) => c !== campos[i])) return itens
    for (const campo of campos) valores.push(item[campo])
  }
  return { campos, valores }
}

function expandir<T extends object>(lista: Lista<T>): T[] {
  if (Array.isArray(lista)) return lista
  const { campos, valores } = lista
  if (!campos.length || valores.length % campos.length || campos.some(c => c === '__proto__')) {
    throw new Error('Lista de hidratação inválida')
  }
  const itens: T[] = []
  for (let i = 0; i < valores.length;) {
    const item = {} as T
    for (const campo of campos) item[campo] = valores[i++]!
    itens.push(item)
  }
  return itens
}

export function compactarAgenda(pagina: PaginaMes) {
  return {
    ...pagina,
    dias: pagina.dias.map(dia => ({ ...dia, eventos: compactar(dia.eventos) })),
  }
}

export function expandirAgenda(pagina: ReturnType<typeof compactarAgenda>): PaginaMes {
  return {
    ...pagina,
    dias: pagina.dias.map(dia => ({ ...dia, eventos: expandir(dia.eventos) })),
  }
}

export function compactarTese(tese: TesePayload) {
  const diario = tese.diary
  return {
    ...tese,
    diary: diario && {
      ...diario,
      studies: compactar(diario.studies.map(({ assets, decisions, sources, ...estudo }) => ({
        ...estudo,
        decisions: compactar(decisions),
        sources: compactar(sources),
        ...(assets && { assets: compactar(assets) }),
      }))),
    },
  }
}

export function expandirTese(tese: ReturnType<typeof compactarTese>): TesePayload {
  const diario = tese.diary
  return {
    ...tese,
    diary: diario && {
      ...diario,
      studies: expandir(diario.studies).map(({ assets, decisions, sources, ...estudo }) => ({
        ...estudo,
        decisions: expandir(decisions),
        sources: expandir(sources),
        ...(assets && { assets: expandir(assets) }),
      })),
    },
  }
}
