/**
 * A visão da Carteira que chega depois do saldo (auditoria 17/12/2026, #6/#93;
 * contrato em docs/aportou-auditoria-2026-12-17/implementacao/CONTRATO-CARTEIRA.md).
 *
 * Com `visaoPendente: true` na abertura, a página monta com o que a abertura
 * trouxe e o cliente pede `GET /me/carteira/visao?pendente=1`:
 *  - 202 `{ pendente: true }`      → ainda não há visão: espera e pede de novo;
 *  - 200 sem `desatualizada`       → a visão atual: entra e acabou;
 *  - 200 com `desatualizada: true` → a última publicada (cotação anterior):
 *                                    entra marcada e a espera continua até a atual;
 *  - 404 `visao_desligada`         → a flag deixou a pessoa de fora: para;
 *  - 401                           → a sessão acabou no meio da espera: para
 *                                    como no teto (repetir não traz a visão);
 *  - 503, 429, 5xx, rede           → espera e tenta de novo. Nunca vira tela de
 *                                    erro nem as nove leituras antigas.
 * Espera crescente, teto de tentativas e de tempo (o cálculo frio vai de ~3 s a
 * ~3 min), pausa com a aba oculta e cancelamento ao sair da página.
 */
import type { CarteiraVisao } from '~/types/carteiraVisao'

export type VisaoComMarca = CarteiraVisao & { desatualizada?: boolean }

export interface RespostaDaVisao {
  status: number
  visao?: VisaoComMarca | null
  desligada?: boolean
}

export type FimDaEspera = 'atual' | 'desligada' | 'desistiu' | 'cancelada'

/** 1 s, 2 s, 3 s, 5 s, 8 s, 13 s, 20 s e daí 30 s: ~4 min em 13 pedidos. */
export const ESPERAS_DA_VISAO = [1_000, 2_000, 3_000, 5_000, 8_000, 13_000, 20_000, 30_000]
export const TETO_DE_TENTATIVAS = 14
export const TETO_DE_TEMPO_MS = 5 * 60_000

export async function esperarAVisao(o: {
  buscar: (sinal: AbortSignal) => Promise<RespostaDaVisao>
  aoChegar: (visao: VisaoComMarca, atual: boolean) => void
  sinal: AbortSignal
  /** resolve depois de `ms`, ou antes, se o sinal abortar */
  dormir: (ms: number, sinal: AbortSignal) => Promise<void>
  /** resolve quando a aba estiver visível (na hora, se já estiver) */
  visivel: (sinal: AbortSignal) => Promise<void>
  agora?: () => number
  esperas?: number[]
  tetoDeTentativas?: number
  tetoDeTempoMs?: number
}): Promise<FimDaEspera> {
  const agora = o.agora ?? Date.now
  const esperas = o.esperas ?? ESPERAS_DA_VISAO
  const teto = o.tetoDeTentativas ?? TETO_DE_TENTATIVAS
  const fim = agora() + (o.tetoDeTempoMs ?? TETO_DE_TEMPO_MS)
  for (let i = 0; i < teto; i++) {
    await o.visivel(o.sinal)
    if (o.sinal.aborted) return 'cancelada'
    let r: RespostaDaVisao | null = null
    try {
      r = await o.buscar(o.sinal)
    } catch {
      r = null // rede: tenta de novo
    }
    if (o.sinal.aborted) return 'cancelada'
    if (r?.status === 200 && r.visao) {
      const atual = r.visao.desatualizada !== true
      o.aoChegar(r.visao, atual)
      if (atual) return 'atual'
    } else if (r?.desligada) {
      return 'desligada'
    } else if (r?.status === 401) {
      return 'desistiu'
    }
    if (i === teto - 1 || agora() >= fim) break
    await o.dormir(esperas[Math.min(i, esperas.length - 1)]!, o.sinal)
    if (o.sinal.aborted) return 'cancelada'
  }
  return 'desistiu'
}
