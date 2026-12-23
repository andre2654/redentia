/**
 * Dados de /imposto-de-renda/{TICKER}. Nome, tipo, CNPJ e quem manda o informe
 * saem do cadastro fixo da CVM, que só desce quando a página abre. Os proventos
 * vêm do mesmo GET /dividends do /dividendos. Sem histórico, a página segue e
 * diz que ele falta.
 *
 * O perfil da API só responde se o papel saiu da bolsa (410) ou mudou de código
 * (301). Se ela falha, a página fica: quem tem o papel precisa declarar do mesmo
 * jeito. O 404 dela é o papel vivo que passou 30 dias sem pregão. A página feita
 * com a API falhando sai marcada `incompleto`, e a borda não guarda.
 */
import type { PaginaImpostoRenda } from '~/utils/impostoRendaPagina'
import type { PapelDoTexto } from '~/utils/impostoRendaTexto'
import { parseProventos } from '~/utils/proventos'
import { spISODate } from '~/utils/format'
import { classeDoPapel, montarPaginaImpostoRenda } from '~/utils/impostoRendaPagina'
import { tickerNaListaImpostoRenda } from '~/utils/impostoRendaLiquidos'
import {
  delistedAtOf,
  delistedAtOfError,
  delistedError,
  isDelistedEnvelope,
  renamedError,
  renamedTargetOf,
} from '~/utils/delisted'
import { acaoFetchDividends, acaoFetchProfile } from '~/services/acao'

export interface ImpostoRendaPayload {
  pagina: PaginaImpostoRenda
  /** o que o texto pronto para copiar precisa */
  papel: PapelDoTexto
  /** data do provento mais recente listado, quando há linha */
  dataDate: string | null
  /** /asset e /dividendos do papel respondem 404 sem perfil, e /dividendos também sem provento */
  existe: { ativo: boolean; dividendos: boolean }
  /** a API não disse os proventos, ou não disse se o papel ainda está na bolsa */
  incompleto: boolean
}

function statusOf(e: unknown): number | null {
  const err = e as { statusCode?: number; status?: number; response?: { status?: number } } | null
  return err?.statusCode ?? err?.status ?? err?.response?.status ?? null
}

async function loadImpostoRenda(base: string, ticker: string): Promise<ImpostoRendaPayload> {
  const { ANO_DO_CADASTRO, CADASTRO_IR, FONTES_DO_CADASTRO } = await import('~/content/imposto-de-renda/cadastro')
  const papel = CADASTRO_IR[ticker]
  if (!papel) {
    throw createError({ statusCode: 404, statusMessage: 'Ativo não encontrado' })
  }
  const [perfilR, proventosR] = await Promise.allSettled([
    acaoFetchProfile(base, ticker),
    acaoFetchDividends(base, ticker),
  ])
  for (const r of [perfilR, proventosR]) {
    if (r.status === 'rejected' && statusOf(r.reason) === 410) throw delistedError(ticker, delistedAtOfError(r.reason))
  }
  if (perfilR.status === 'fulfilled') {
    if (isDelistedEnvelope(perfilR.value)) throw delistedError(ticker, delistedAtOf(perfilR.value))
    const renamedTo = renamedTargetOf(perfilR.value, ticker)
    if (renamedTo) {
      throw renamedError(ticker, renamedTo, tickerNaListaImpostoRenda(renamedTo) ? 'mesma' : 'asset')
    }
  }
  const ativo = perfilR.status === 'fulfilled' || statusOf(perfilR.reason) !== 404
  // corpo sem a lista é falha, não papel sem provento
  const lista = proventosR.status === 'fulfilled' ? proventosR.value?.data : null
  const rows = Array.isArray(lista) ? parseProventos(lista) : null
  const pagina = montarPaginaImpostoRenda({
    ticker,
    ...papel,
    classe: classeDoPapel(papel.tipo),
    fontes: FONTES_DO_CADASTRO,
    anoDoCadastro: ANO_DO_CADASTRO,
    rows,
    hoje: spISODate(),
  })
  return {
    pagina,
    papel: { ticker, nome: papel.nome, tipo: papel.tipo, cnpj: papel.cnpj },
    dataDate: pagina.proventos.ultimo,
    existe: { ativo, dividendos: ativo && rows?.length !== 0 },
    incompleto: rows === null || (ativo && perfilR.status === 'rejected'),
  }
}

export async function useImpostoRendaTicker(ticker: string) {
  const config = useRuntimeConfig()
  const serverBase = (config.backendDirectBase as string) || 'https://redentia-api.saraivada.com/api'
  const clientBase = '/api/backend'
  const { data, error } = await useAsyncData<ImpostoRendaPayload>(
    `imposto-renda:${ticker}`,
    () => loadImpostoRenda(import.meta.server ? serverBase : clientBase, ticker),
  )
  return { data, error }
}
