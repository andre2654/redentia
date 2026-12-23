/**
 * Os fatos da página do dia (/hoje), montados das leituras que a rota faz
 * (server/api/hoje.get.ts): o Ibovespa, o texto do dia e a agenda de proventos.
 * As frases são de app/utils/paginaDoDia.ts. Isto fica no servidor porque a
 * agenda traz a ficha dos papéis, que não tem por que ir para o navegador.
 */
import type { BriefingApi } from '../../app/types/market.ts'
import { agrupar, destaquesDoMes, diasEntreIso, feedCobre, porUnidade, tipoMinusculo, type FontesAgenda, type ItemBruto } from '../../app/utils/agendaDividendos.ts'
import type { SerieDaB3 } from '../../app/utils/bolsaDoDia.ts'
import type { IbovDoDia, PagadorDoDia, PaginaDoDia, TextoDoDia } from '../../app/utils/paginaDoDia.ts'
import { proximoPregao } from '../../app/utils/pregao.ts'

/**
 * O último ponto do pregão na série da própria B3, com o minuto dele. null sem
 * ponto que se leia, ou com um que ainda não aconteceu (a série de ontem com a
 * data de hoje); os 2 minutos são a folga entre os relógios.
 */
export function ibovDaB3(serie: SerieDaB3 | null, agora: Date): IbovDoDia | null {
  const data = serie?.TradgFlr?.date?.slice(0, 10)
  const ponto = serie?.TradgFlr?.scty?.lstQtn?.filter((p) => typeof p.closPric === 'number' && p.closPric > 0 && typeof p.prcFlcn === 'number').at(-1)
  if (!data || !ponto) return null
  const asOf = `${data}T${ponto.dtTm}-03:00`
  if (!(Date.parse(asOf) <= agora.getTime() + 120_000)) return null
  return { pontos: ponto.closPric!, pct: ponto.prcFlcn!, data, fonte: 'b3', asOf }
}

/** Quantos dias o texto vale: do fechamento de uma quarta até a segunda depois de um feriado de quinta e sexta. */
const DIAS_DO_TEXTO = 5
const NOMES = 5

/**
 * Sem a marcação e com espaço fixo no cifrão: "R$" não se separa do número na
 * quebra de linha. O que não é texto sai vazio: some a parte, não a página.
 */
const limpo = (s: unknown) => typeof s === 'string' ? s.replace(/\{\/?mark\}/g, '').replace(/\s+/g, ' ').replace(/R\$ (?=\d)/g, 'R$\u00a0').trim() : ''
const semPonto = (s: string) => s.replace(/\.$/, '')

/** A manchete e as quatro partes do texto do dia. null quando não há texto, a data não se lê ou ele já passou do prazo. */
export function lerTextoDoDia(b: BriefingApi | null | undefined, hoje: string): TextoDoDia | null {
  const data = /^\d{4}-\d{2}-\d{2}/.exec(b?.date ?? '')?.[0]
  const manchete = limpo(b?.headline)
  if (!data || !manchete) return null
  const idade = diasEntreIso(data, hoje)
  if (idade < 0 || idade > DIAS_DO_TEXTO) return null
  const s = b?.sections
  return {
    data,
    manchete,
    partes: [
      { rotulo: 'O placar', texto: limpo(s?.placar?.blurb) },
      { rotulo: semPonto(limpo(s?.puxou?.title)) || 'O que puxou', texto: limpo(s?.puxou?.blurb) },
      { rotulo: semPonto(limpo(s?.ficou?.title)) || 'Na outra ponta', texto: limpo(s?.ficou?.blurb) },
      { rotulo: 'A leitura', texto: limpo(s?.leitura?.blurb) },
    ].filter((x) => x.texto),
  }
}

/** Até cinco nomes dos avisos de um dia: os mais negociados, ações e fundos, como nos destaques da agenda. */
function pagadoresDe(avisos: ItemBruto[], hoje: string): PagadorDoDia[] {
  const dias = agrupar(avisos)
  const nomes = destaquesDoMes(dias, hoje, NOMES)
  // dia só de papel sem página própria: os nomes aparecem do mesmo jeito, sem link
  return (nomes.length ? nomes : dias.flatMap((d) => d.eventos).slice(0, NOMES)).map((e) => {
    // 'JCP + Dividendo' → 'JCP + dividendo'
    const tipo = e.tipo.split(' + ').map(tipoMinusculo).join(' + ')
    return {
      ticker: e.ticker,
      nome: e.nome,
      valor: e.valor,
      detalhe: e.classe === 'outro' ? tipo : `${tipo} por ${porUnidade(e.classe)}`,
      href: e.href,
      antesDoImposto: e.tipo.includes('JCP'),
    }
  })
}

/**
 * O bloco dos pagamentos: a única leitura das listas da agenda nesta página.
 * Sai toda de `futuros`, que começa hoje. A lista do que já foi pago para na
 * véspera, e por ela pareceria que ninguém paga hoje.
 */
function lerPagamentos(hoje: string, fontes: FontesAgenda | null): PaginaDoDia['pagamentos'] {
  if (!fontes) return { hoje: [], inteira: false, proximaData: null, depois: null }
  const { futuros } = fontes
  // 31/12 é o carimbo da B3 para "data a confirmar", e não um dia de pagamento
  const avisos = futuros.itens.filter((i) => !i.payment_date.endsWith('-12-31'))
  const quemPagaEm = (dia: string) => pagadoresDe(avisos.filter((i) => i.payment_date === dia), hoje)
  const proxima = avisos.map((i) => i.payment_date).filter((d) => d > hoje).sort()[0]
  const proximaData = proxima && feedCobre(futuros, hoje, proxima) ? proxima : null
  // sem o calendário da B3 (a virada do ano), o próximo dia com pagamento
  const seguinte = proximoPregao(hoje) ?? proximaData
  const depois = seguinte && feedCobre(futuros, seguinte, seguinte) ? quemPagaEm(seguinte) : []
  return {
    hoje: quemPagaEm(hoje),
    inteira: feedCobre(futuros, hoje, hoje),
    proximaData,
    depois: seguinte && depois.length ? { data: seguinte, pagadores: depois } : null,
  }
}

export function montarPaginaDoDia({ hoje, ibov, briefing, fontes }: {
  hoje: string
  ibov: PaginaDoDia['ibov']
  /** null: não há texto. undefined: a leitura falhou */
  briefing: BriefingApi | null | undefined
  fontes: FontesAgenda | null
}): PaginaDoDia {
  return {
    hoje,
    ibov,
    texto: lerTextoDoDia(briefing, hoje),
    pagamentos: lerPagamentos(hoje, fontes),
    // só leitura que falhou: a lista cortada viria cortada de novo no pedido seguinte
    ...(!ibov || briefing === undefined || !fontes?.futuros.ok ? { parcial: true } : {}),
  }
}
