/**
 * Lê as três séries de /graficos. O CDI vem da API pública do SGS. Proventos
 * e FIIs vêm dos mesmos endpoints que a carteira e o ranking já usam.
 * Sucesso fica na memória até a virada do dia em São Paulo. Falha espera
 * dez minutos e tenta de novo: um 503 de manhã não pode congelar o gráfico.
 *
 * CDI (fonte de fora do produto; revisão final, M2): a última leitura boa fica
 * guardada e, se a leitura nova falha, é ela que sai, com a própria data de
 * referência (a que o gráfico já mostra), enquanto tiver até 24 h, a mesma
 * idade que a memória já admite hoje (a leitura do dia vale até a virada).
 * Sem leitura boa nenhuma, a página sai sem o CDI e marcada como falta só de
 * fonte externa (cache público curto, em vez de no-store).
 */
import { spISODate } from '../../app/utils/format.ts'
import {
  graficoCdi,
  graficoFiis,
  graficoProventos,
  leituraCdi,
  dataModificada,
  type AgendaDia,
  type Grafico,
  type LinhaFii,
} from '../../app/utils/graficos.ts'

const BCB = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs'
const FALHA_MS = 10 * 60 * 1000
/** Idade máxima da última leitura boa servida no lugar de uma falha (a da memória de hoje). */
export const RESERVA_MS = 24 * 60 * 60 * 1000
/** Gráficos que vêm de fonte de fora do produto. */
const FONTE_EXTERNA: ReadonlySet<Grafico['id']> = new Set(['cdi'])

interface Guardado {
  dia: string
  grafico: Grafico | null
  expira: number
}

const cache = new Map<string, Guardado>()
const voo = new Map<string, Promise<Grafico | null>>()
/** Última leitura boa de cada gráfico de fonte externa, com o instante da leitura. */
const ultimaBoa = new Map<string, { grafico: Grafico; lidoEm: number }>()

function base(): string {
  return String(useRuntimeConfig().backendDirectBase || 'https://redentia-api.saraivada.com/api').replace(/\/+$/, '')
}

async function getJson(url: string): Promise<unknown> {
  return await $fetch(url, {
    timeout: 8_000, retry: 0,
    headers: { accept: 'application/json', 'x-requested-with': 'XMLHttpRequest' },
  })
}

async function buscarCdi(): Promise<Grafico | null> {
  const [a, d] = await Promise.all([
    getJson(`${BCB}.4389/dados/ultimos/1?formato=json`).catch(() => null),
    getJson(`${BCB}.12/dados/ultimos/1?formato=json`).catch(() => null),
  ])
  return graficoCdi(leituraCdi(a, d))
}

async function buscarProventos(): Promise<Grafico | null> {
  const hoje = spISODate()
  const res = await getJson(`${base()}/dividends/upcoming?days=10&limit=500`)
  const body = (res ?? {}) as { data?: AgendaDia[] }
  if (!Array.isArray(body.data)) return null
  return graficoProventos({ dias: body.data, hoje })
}

async function buscarFiis(): Promise<Grafico | null> {
  const res = await getJson(`${base()}/rankings/top-dividend-yield?type=REIT&min_cap=0&limit=100`)
  const body = (res ?? {}) as { data?: LinhaFii[] }
  if (!Array.isArray(body.data)) return null
  return graficoFiis(body.data)
}

const BUSCA: Record<Grafico['id'], () => Promise<Grafico | null>> = {
  cdi: buscarCdi,
  proventos: buscarProventos,
  fiis: buscarFiis,
}

async function lerComCache(id: Grafico['id']): Promise<Grafico | null> {
  const dia = spISODate()
  const hit = cache.get(id)
  if (hit && hit.dia === dia && (hit.grafico || hit.expira > Date.now())) return hit.grafico
  const chave = `${dia}:${id}`
  let p = voo.get(chave)
  if (!p) {
    p = BUSCA[id]().then(
      (grafico) => {
        cache.set(id, { dia, grafico, expira: grafico ? Number.POSITIVE_INFINITY : Date.now() + FALHA_MS })
        if (grafico && FONTE_EXTERNA.has(id)) ultimaBoa.set(id, { grafico, lidoEm: Date.now() })
        return grafico
      },
      () => {
        cache.set(id, { dia, grafico: null, expira: Date.now() + FALHA_MS })
        return null
      },
    ).finally(() => {
      voo.delete(chave)
    })
    voo.set(chave, p)
  }
  return p
}

/** A leitura da memória; para fonte externa que falhou, a última boa de até `RESERVA_MS`. */
async function comCache(id: Grafico['id']): Promise<Grafico | null> {
  const g = await lerComCache(id)
  if (g || !FONTE_EXTERNA.has(id)) return g
  const reserva = ultimaBoa.get(id)
  if (reserva && Date.now() - reserva.lidoEm <= RESERVA_MS) return reserva.grafico
  return null
}

export async function carregarGrafico(id: Grafico['id']): Promise<Grafico | null> {
  return comCache(id)
}

export interface GraficosCarregados {
  graficos: Grafico[]
  dateModified: string | null
  /** algum gráfico faltou */
  parcial?: true
  /** com `parcial`: só faltou gráfico de fonte de fora do produto (o SGS) */
  soFonteExterna?: true
}

export async function carregarGraficos(): Promise<GraficosCarregados> {
  const ids = ['cdi', 'proventos', 'fiis'] as const
  const lista = await Promise.all(ids.map((id) => comCache(id)))
  const graficos = lista.filter((g): g is Grafico => !!g)
  if (graficos.length === lista.length) return { graficos, dateModified: dataModificada(graficos) }
  // algum gráfico faltou: quem publica não guarda (revisão da leva 2b, A3), salvo falta só de fonte externa (M2)
  const soFonteExterna = ids.every((id, i) => lista[i] || FONTE_EXTERNA.has(id))
  return soFonteExterna
    ? { graficos, dateModified: dataModificada(graficos), parcial: true, soFonteExterna: true }
    : { graficos, dateModified: dataModificada(graficos), parcial: true }
}

/** Só para teste. */
export function esquecerGraficos(): void { cache.clear(); voo.clear(); ultimaBoa.clear() }
