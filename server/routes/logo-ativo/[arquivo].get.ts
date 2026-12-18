/**
 * GET /logo-ativo/<TICKER>.svg — a logo do ativo pelo próprio domínio (auditoria #62,
 * server/logos/servir.ts). Desligado (sem APORTOU_LOGOS_PELO_DOMINIO=1), 404: ninguém pede.
 */
import { origemDasLogos, servirLogo } from '../../logos/servir'

export default defineEventHandler(async (event) => {
  if (process.env.APORTOU_LOGOS_PELO_DOMINIO !== '1') throw createError({ statusCode: 404 })
  const r = await servirLogo(String(getRouterParam(event, 'arquivo') ?? ''), fetch, origemDasLogos())
  setResponseStatus(event, r.status)
  for (const [k, v] of Object.entries(r.headers)) setResponseHeader(event, k, v)
  return r.corpo ? Buffer.from(r.corpo) : null
})
