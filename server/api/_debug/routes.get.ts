// Debug endpoint: dumps the runtime routeRules so we can verify that
// the Vercel ISR config (expiration + allowQuery) landed in the build.
//
// Usage: curl https://<preview>.vercel.app/api/_debug/routes
// Em produção responde 404.

import { useRuntimeConfig } from '#imports'

export default defineEventHandler(() => {
  // Rota só de diagnóstico: responde 404 em produção. Continua
  // disponível em dev local e nos previews da Vercel (VERCEL_ENV=preview).
  if (!import.meta.dev && process.env.VERCEL_ENV !== 'preview') {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  const config = useRuntimeConfig()
  const routeRules = (config.nitro?.routeRules || {}) as Record<string, unknown>

  // Pick the branded-relevant routes only so the output is readable
  const branded = ['/', '/guias', '/calculadora', '/institucional/**', '/glossario', '/download']
  const picked: Record<string, unknown> = {}
  for (const route of branded) {
    if (routeRules[route]) picked[route] = routeRules[route]
  }

  return {
    resolverVersion: '2026-04-12-v3-isr-allowquery',
    commitSha: process.env.VERCEL_GIT_COMMIT_SHA || 'local-dev',
    deployEnv: process.env.VERCEL_ENV || 'dev',
    brandedRoutes: picked,
    totalRoutes: Object.keys(routeRules).length,
    timestamp: new Date().toISOString(),
  }
})
