import { timingSafeEqual } from 'node:crypto'
import { createError, getHeader, type H3Event } from 'h3'

// ============================================================
// Quem pode chamar as rotas que gastam Claude (comentários de mercado).
//
// Antes, /api/commentaries/generate-ticker e /backfill-ticker aceitavam
// qualquer chamada anônima: qualquer script gerava análises com a conta
// Anthropic da Redentia e gravava no backend com a chave interna. O limite
// de taxa delas vive em useStorage sem driver, ou seja, na memória de cada
// instância da Vercel, e não segura nada.
//
// Dois jeitos de passar:
//   - chamada interna: header `x-internal-key` igual a NUXT_INTERNAL_API_KEY
//     (o mesmo esquema que /api/cron/generate-commentaries já usa);
//   - sessão: `Authorization: Bearer <token>` de um usuário logado, conferido
//     no backend em GET /auth/me (o mesmo token que o front já manda pra API).
// ============================================================

export type CommentaryCaller = 'internal' | 'session'

/** Comparação em tempo constante, pra não vazar a chave por timing. */
export function safeEqual(provided: string, expected: string): boolean {
  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export function bearerToken(header: string | null | undefined): string | null {
  if (!header) return null
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header)
  return match?.[1] ?? null
}

export function isInternalCall(
  providedKey: string | null | undefined,
  expectedKey: string | null | undefined
): boolean {
  if (!expectedKey || !providedKey) return false
  return safeEqual(providedKey, expectedKey)
}

type FetchMe = (url: string, token: string) => Promise<unknown>

const defaultFetchMe: FetchMe = (url, token) =>
  $fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  })

function upstreamStatus(err: unknown): number | undefined {
  const e = err as { statusCode?: number; status?: number; response?: { status?: number } }
  return e?.response?.status ?? e?.statusCode ?? e?.status
}

export interface CallerHeaders {
  internalKey?: string | null
  authorization?: string | null
}

export interface CallerOptions {
  apiBase: string
  internalKey?: string | null
  /** Só os testes trocam isto. */
  fetchMe?: FetchMe
}

/**
 * Decide se a chamada pode seguir. Lança 401 sem credencial ou com token
 * recusado pelo backend, e 503 quando não dá pra conferir o token (falha
 * fechada: na dúvida, não gasta Claude).
 */
export async function authorizeCommentaryCaller(
  headers: CallerHeaders,
  options: CallerOptions
): Promise<CommentaryCaller> {
  if (isInternalCall(headers.internalKey, options.internalKey)) return 'internal'

  const token = bearerToken(headers.authorization)
  if (!token) {
    throw createError({ statusCode: 401, message: 'Faça login para gerar análises.' })
  }
  if (!options.apiBase) {
    throw createError({ statusCode: 500, message: 'API não configurada.' })
  }

  const fetchMe = options.fetchMe ?? defaultFetchMe
  try {
    await fetchMe(`${options.apiBase}/auth/me`, token)
    return 'session'
  } catch (err) {
    const status = upstreamStatus(err)
    if (status === 401 || status === 403) {
      throw createError({ statusCode: 401, message: 'Sessão inválida. Faça login de novo.' })
    }
    throw createError({ statusCode: 503, message: 'Não foi possível conferir a sessão.' })
  }
}

/** Rota só para chamadas internas (cron, backend). */
export function requireInternalCaller(event: H3Event, expectedKey: string | null | undefined): void {
  if (!isInternalCall(getHeader(event, 'x-internal-key'), expectedKey)) {
    throw createError({ statusCode: 403, message: 'Forbidden' })
  }
}

/** Rota para usuário logado ou chamada interna. */
export function requireSessionOrInternalCaller(
  event: H3Event,
  options: CallerOptions
): Promise<CommentaryCaller> {
  return authorizeCommentaryCaller(
    {
      internalKey: getHeader(event, 'x-internal-key'),
      authorization: getHeader(event, 'authorization'),
    },
    options
  )
}
