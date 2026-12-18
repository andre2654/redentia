import type { NewsApi, NewsTakeApi } from '~/types/market'

export interface CursorNoticias { antes: string; ultimo: string }
interface Pagina<T> { data: T[]; proxima?: CursorNoticias | null }

const json = { headers: { Accept: 'application/json' }, timeout: 5000, retry: 0 }

export function noticiasFetchResearchNews(base: string, limit: number, cursor?: CursorNoticias) {
  return $fetch<Pagina<NewsTakeApi>>(`${base}/research/news`, { ...json, query: { limit, pagina: 1, ...cursor } })
}

export function noticiasFetchLatestNews(base: string, limit: number, cursor?: CursorNoticias) {
  return $fetch<Pagina<NewsApi>>(`${base}/news/latest`, { ...json, query: { limit, pagina: 1, with_tickers: 1, ...cursor } })
}
