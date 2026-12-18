/**
 * GET /logo-ativo/<TICKER>.svg — a logo do ativo pelo próprio domínio (auditoria #62,
 * server/logos/servir.ts). Desligado (sem APORTOU_LOGOS_PELO_DOMINIO=1 no build), 404: ninguém pede.
 */
import { origemDasLogos, servirLogo } from '../../logos/servir'
import { valoresDoBuild } from '../../utils/variaveis-do-build'

export default defineEventHandler(async (event) => {
  // o valor do build, o mesmo do NuAssetLogo (revisão final, B7): nunca o ambiente da função
  if (!valoresDoBuild().APORTOU_LOGOS_PELO_DOMINIO) throw createError({ statusCode: 404 })
  const r = await servirLogo(String(getRouterParam(event, 'arquivo') ?? ''), fetch, origemDasLogos())
  setResponseStatus(event, r.status)
  for (const [k, v] of Object.entries(r.headers)) setResponseHeader(event, k, v)
  return r.corpo ? Buffer.from(r.corpo) : null
})
