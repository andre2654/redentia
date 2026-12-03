import { describe, expect, it, vi } from 'vitest'
import {
  authorizeCommentaryCaller,
  bearerToken,
  isInternalCall,
  safeEqual,
} from '../../server/utils/commentaryAuth'

const apiBase = 'https://api.example.test/api'

async function statusOf(p: Promise<unknown>): Promise<number | undefined> {
  try {
    await p
    return undefined
  } catch (err) {
    return (err as { statusCode?: number }).statusCode
  }
}

describe('safeEqual / isInternalCall', () => {
  it('only accepts the exact key', () => {
    expect(safeEqual('abc', 'abc')).toBe(true)
    expect(safeEqual('abc', 'abd')).toBe(false)
    expect(safeEqual('abc', 'abcd')).toBe(false)
    expect(isInternalCall('k', 'k')).toBe(true)
    expect(isInternalCall('x', 'k')).toBe(false)
  })

  it('never matches when the key is not configured', () => {
    expect(isInternalCall('', '')).toBe(false)
    expect(isInternalCall(undefined, undefined)).toBe(false)
    expect(isInternalCall('anything', undefined)).toBe(false)
  })
})

describe('bearerToken', () => {
  it('reads the token from a Bearer header', () => {
    expect(bearerToken('Bearer 12|abc')).toBe('12|abc')
    expect(bearerToken('bearer 12|abc')).toBe('12|abc')
  })

  it('returns null for missing or malformed headers', () => {
    expect(bearerToken(undefined)).toBeNull()
    expect(bearerToken('')).toBeNull()
    expect(bearerToken('Bearer ')).toBeNull()
    expect(bearerToken('Basic abc')).toBeNull()
  })
})

describe('authorizeCommentaryCaller', () => {
  it('lets the internal key through without asking the backend', async () => {
    const fetchMe = vi.fn()
    await expect(
      authorizeCommentaryCaller({ internalKey: 'k' }, { apiBase, internalKey: 'k', fetchMe })
    ).resolves.toBe('internal')
    expect(fetchMe).not.toHaveBeenCalled()
  })

  it('rejects an anonymous call with 401', async () => {
    const fetchMe = vi.fn()
    expect(await statusOf(authorizeCommentaryCaller({}, { apiBase, internalKey: 'k', fetchMe }))).toBe(401)
    expect(fetchMe).not.toHaveBeenCalled()
  })

  it('rejects a wrong internal key with 401 when there is no session', async () => {
    expect(
      await statusOf(
        authorizeCommentaryCaller({ internalKey: 'wrong' }, { apiBase, internalKey: 'k', fetchMe: vi.fn() })
      )
    ).toBe(401)
  })

  it('accepts a session the backend confirms on /auth/me', async () => {
    const fetchMe = vi.fn().mockResolvedValue({ id: 1 })
    await expect(
      authorizeCommentaryCaller({ authorization: 'Bearer tok' }, { apiBase, internalKey: 'k', fetchMe })
    ).resolves.toBe('session')
    expect(fetchMe).toHaveBeenCalledWith(`${apiBase}/auth/me`, 'tok')
  })

  it('returns 401 when the backend refuses the token', async () => {
    const fetchMe = vi.fn().mockRejectedValue({ response: { status: 401 } })
    expect(
      await statusOf(authorizeCommentaryCaller({ authorization: 'Bearer bad' }, { apiBase, fetchMe }))
    ).toBe(401)
  })

  it('fails closed with 503 when the backend cannot be reached', async () => {
    const fetchMe = vi.fn().mockRejectedValue(new Error('ECONNREFUSED'))
    expect(
      await statusOf(authorizeCommentaryCaller({ authorization: 'Bearer tok' }, { apiBase, fetchMe }))
    ).toBe(503)
  })
})
