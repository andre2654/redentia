/**
 * Os fatos da página do dia (/hoje), montados das três leituras que a rota faz
 * (server/api/hoje.get.ts): o Ibovespa, o texto do dia e a agenda de proventos.
 * As frases são de app/utils/paginaDoDia.ts. Isto fica no servidor porque a
 * agenda traz a ficha dos papéis, que não tem por que ir para o navegador.
 */
import type { BriefingApi } from '../../app/types/market.ts'
import { agrupar, destaquesDoMes, diasEntreIso, porUnidade, tipoMinusculo, type FontesAgenda } from '../../app/utils/agendaDividendos.ts'
import type { PagadorDoDia, PaginaDoDia, TextoDoDia } from '../../app/utils/paginaDoDia.ts'
import { proximoPregao } from '../../app/utils/pregao.ts'

/** Quantos dias o texto vale: do fechamento de uma quarta até a segunda depois de um feriado de quinta e sexta. */
const DIAS_DO_TEXTO = 5
const NOMES = 5

/** Sem a marcação e com espaço fixo no cifrão: "R$" não se separa do número na quebra de linha. */
const limpo = (s: string | null | undefined) => (s ?? '').replace(/\{\/?mark\}/g, '').replace(/\s+/g, ' ').replace(/R\$ (?=\d)/g, 'R$\u00a0').trim()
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

/**
 * A B3 abrevia o fundo em 12 letras e cola o "CI" da cota: 'FII XP MALLSCI'
 * chega 'Fii Xp Mallsci' e sai 'XP Malls'. Nome que só repete a sigla do código
 * ('Fii Btlg', do BTLG11) vira o próprio código, e a tela mostra um só.
 */
function nomeDoFundo(nome: string, ticker: string): string {
  if (!nome.startsWith('Fii ')) return nome
  const curto = nome.slice(4).replace(/\s*ci$/i, '')
  if (ticker.startsWith(curto.toUpperCase())) return ticker
  return curto.split(' ').map((p) => (/^(?!d[aeo]$)[a-z]{2,3}$/i.test(p) ? p.toUpperCase() : p)).join(' ')
}

/** Até cinco nomes que pagam num dia: os mais negociados, ações e fundos, como nos destaques da agenda. */
function pagadoresDe(dia: string, fontes: FontesAgenda): PagadorDoDia[] {
  // o dia de hoje vem nas duas leituras: vale a primeira que o trouxer
  const itens = [fontes.futuros, fontes.recentes].map((f) => f.itens.filter((i) => i.payment_date === dia)).find((l) => l.length) ?? []
  const dias = agrupar(itens)
  const nomes = destaquesDoMes(dias, fontes.hoje, NOMES)
  // dia só de papel sem página própria: os nomes aparecem do mesmo jeito, sem link
  return (nomes.length ? nomes : dias.flatMap((d) => d.eventos).slice(0, NOMES)).map((e) => {
    // 'JCP + Dividendo' → 'JCP + dividendo'
    const tipo = e.tipo.split(' + ').map(tipoMinusculo).join(' + ')
    return {
      ticker: e.ticker,
      nome: e.classe === 'fii' ? nomeDoFundo(e.nome, e.ticker) : e.nome,
      valor: e.valor,
      detalhe: e.classe === 'outro' ? tipo : `${tipo} por ${porUnidade(e.classe)}`,
      href: e.href,
      antesDoImposto: e.tipo.includes('JCP'),
    }
  })
}

export function montarPaginaDoDia({ hoje, ibov, briefing, fontes }: {
  hoje: string
  ibov: PaginaDoDia['ibov']
  /** null: não há texto. undefined: a leitura falhou */
  briefing: BriefingApi | null | undefined
  fontes: FontesAgenda | null
}): PaginaDoDia {
  // só com a lista inteira se pode dizer que ninguém paga num dia
  const inteira = !!fontes?.futuros.ok && !fontes.futuros.truncado
  const proximaData = inteira
    ? fontes!.futuros.itens.map((i) => i.payment_date).filter((d) => d > hoje).sort()[0] ?? null
    : null
  const deHoje = fontes ? pagadoresDe(hoje, fontes) : []
  // sem o calendário da B3 (a virada do ano), o próximo dia com pagamento
  const seguinte = proximoPregao(hoje) ?? proximaData
  const depois = fontes && seguinte ? pagadoresDe(seguinte, fontes) : []
  return {
    hoje,
    ibov,
    texto: lerTextoDoDia(briefing, hoje),
    pagamentos: {
      hoje: deHoje.length || inteira ? deHoje : null,
      proximaData,
      depois: seguinte && depois.length ? { data: seguinte, pagadores: depois } : null,
    },
    // só leitura que falhou: a lista cortada viria cortada de novo no pedido seguinte
    ...(!ibov || briefing === undefined || !fontes?.futuros.ok ? { parcial: true } : {}),
  }
}
