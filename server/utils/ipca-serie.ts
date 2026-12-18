/**
 * A série mensal do IPCA para /calculadora/ipca: SGS do Banco Central, série
 * 433, de julho de 1994 até hoje. Uma leitura por dia.
 *
 * Diferente das taxas de /quanto-rende, aqui há reserva: a série guardada em
 * app/utils/ipca-serie.ts. Ela é o dado publicado, não estimativa; só pode
 * estar sem os meses mais novos. Vale a do Banco Central quando ela é mais
 * comprida e concorda com a guardada (escolherSerieIpca).
 */
import { spISODate } from '../../app/utils/format.ts'
import { IPCA_INICIO } from '../../app/utils/ipca-serie.ts'
import { escolherSerieIpca, lerSerieDoSgs, ultimoMesIpca } from '../../app/utils/ipca.ts'

const BCB = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados'
const FALHA_MS = 10 * 60 * 1000

export interface RespostaSerieIpca {
  inicio: number
  variacoes: number[]
  /** o último mês com IPCA publicado, AAAAMM */
  ultimo: number
  /** bcb: lida hoje no SGS; guardada: a cópia do código */
  fonte: 'bcb' | 'guardada'
}

interface Guardado { dia: string; resposta: RespostaSerieIpca; expira: number }

let cache: Guardado | null = null
let voo: Promise<RespostaSerieIpca> | null = null

function montar(bruto: unknown): RespostaSerieIpca {
  const { serie, fonte } = escolherSerieIpca(lerSerieDoSgs(bruto))
  return { inicio: serie.inicio, variacoes: [...serie.variacoes], ultimo: ultimoMesIpca(serie), fonte }
}

async function buscar(dia: string): Promise<unknown> {
  const [a, m, d] = dia.split('-')
  const inicial = `01/${String(IPCA_INICIO % 100).padStart(2, '0')}/${Math.floor(IPCA_INICIO / 100)}`
  return await $fetch(`${BCB}?formato=json&dataInicial=${inicial}&dataFinal=${d}/${m}/${a}`, {
    timeout: 8_000, retry: 0,
    headers: { accept: 'application/json' },
  })
}

export async function carregarSerieIpca(): Promise<RespostaSerieIpca> {
  const dia = spISODate()
  if (cache && cache.dia === dia && cache.expira > Date.now()) return cache.resposta
  if (!voo) {
    voo = buscar(dia).then(
      (bruto) => {
        const resposta = montar(bruto)
        // do Banco Central vale o dia todo; a guardada tenta de novo em 10 minutos
        cache = { dia, resposta, expira: resposta.fonte === 'bcb' ? Number.POSITIVE_INFINITY : Date.now() + FALHA_MS }
        return resposta
      },
      () => {
        const resposta = montar(null)
        cache = { dia, resposta, expira: Date.now() + FALHA_MS }
        return resposta
      },
    ).finally(() => {
      voo = null
    })
  }
  return voo
}
