// Collector for client-side errors intercepted by
// `plugins/silence-hydration-errors.client.ts`. Appends each event to
// Vercel function logs so we can later triage via `vercel logs`.
//
// Continua público (o plugin chama via sendBeacon em produção), mas
// com proteção básica contra abuso:
//   - corpo limitado a MAX_BODY_BYTES (413 acima disso);
//   - rate limit simples por IP em memória (429 acima do limite).
// O rate limit vale por instância da função (serverless), então é
// best-effort: segura spam de um cliente só, não um ataque distribuído.

const MAX_BODY_BYTES = 16 * 1024
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX = 20
const MAX_TRACKED_IPS = 5_000

const hits = new Map<string, { count: number, resetAt: number }>()

function isRateLimited(ip: string, now: number): boolean {
  const entry = hits.get(ip)
  if (!entry || entry.resetAt <= now) {
    if (hits.size >= MAX_TRACKED_IPS) {
      for (const [key, value] of hits) {
        if (value.resetAt <= now) hits.delete(key)
      }
      if (hits.size >= MAX_TRACKED_IPS) hits.clear()
    }
    hits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return false
  }
  entry.count++
  return entry.count > RATE_LIMIT_MAX
}

function str(value: unknown, max: number): string | null {
  return typeof value === 'string' ? value.slice(0, max) : null
}

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  if (isRateLimited(ip, Date.now())) {
    setResponseStatus(event, 429)
    return { ok: false }
  }

  const declaredLength = Number(getRequestHeader(event, 'content-length') || 0)
  if (declaredLength > MAX_BODY_BYTES) {
    setResponseStatus(event, 413)
    return { ok: false }
  }

  const raw = await readRawBody(event, 'utf8').catch(() => null)
  if (!raw) {
    return { ok: false }
  }
  if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
    setResponseStatus(event, 413)
    return { ok: false }
  }

  let body: unknown = null
  try {
    body = JSON.parse(raw)
  } catch {
    return { ok: false }
  }
  if (!body || typeof body !== 'object') {
    return { ok: false }
  }
  const b = body as Record<string, unknown>
  const summary = {
    kind: str(b.kind, 40),
    message: str(b.message, 400),
    info: str(b.info, 200),
    url: str(b.url, 500),
    ua: str(b.ua, 250),
    stackHead: typeof b.stack === 'string' ? b.stack.split('\n').slice(0, 5).join(' | ').slice(0, 1000) : null,
  }
  // One line per event — easier to grep in Vercel log UI.
  // eslint-disable-next-line no-console
  console.error('[client-error collected]', JSON.stringify(summary))
  return { ok: true }
})
