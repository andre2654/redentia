/**
 * A curva do patrimônio no payload da Carteira só até onde a tela olha (auditoria #102).
 *
 * O backend manda até 10 anos de curva diária (2.520 pontos) e os gráficos que a usam
 * (CarteiraAgora: 1, 6, 12 meses e 5 anos; NuPortfolioChart: 1, 6 e 12 meses) recortam
 * pela data. O mapa de calor e o raio-X leem a curva crua, não esta.
 *
 * Corta os pontos mais velhos que 5 anos + uma folga de 2 meses (o relógio do navegador
 * pode estar um dia à frente ou atrás do servidor) e SÓ quando o resultado é igual na tela:
 * cada janela que os gráficos usam continua com 2 ou mais pontos na série cortada (sem
 * isso, o gráfico cai na série inteira, e a inteira seria outra). Nada é buscado depois.
 */
import type { SeriesPoint } from '~/types/acao'

/** maior janela que a tela mostra (CarteiraAgora, '5y') e a folga, em meses */
export const MESES_A_VISTA = 60
export const FOLGA_MESES = 2
/** as janelas que os gráficos recortam (meses) */
const JANELAS = [1, 6, 12, 60]

function mesesAtras(hoje: Date, meses: number): string {
  const d = new Date(hoje.getTime())
  d.setMonth(d.getMonth() - meses)
  return d.toISOString().slice(0, 10)
}

export function cortarCurvaAVista(points: SeriesPoint[], hoje: Date = new Date()): SeriesPoint[] {
  const corte = mesesAtras(hoje, MESES_A_VISTA + FOLGA_MESES)
  const primeiro = points.findIndex((p) => p.t.slice(0, 10) >= corte)
  if (primeiro <= 0) return points // nada a cortar (ou nada recente: fica como está)
  const cortada = points.slice(primeiro)
  // cada janela, aberta com uma folga de um dia para os dois lados do relógio, tem de achar
  // 2+ pontos na série cortada; senão a tela cairia na série inteira, e ela fica inteira
  for (const m of JANELAS) {
    const c = mesesAtras(new Date(hoje.getTime() + 86_400_000), m)
    if (cortada.filter((p) => p.t.slice(0, 10) >= c).length < 2) return points
  }
  return cortada
}
