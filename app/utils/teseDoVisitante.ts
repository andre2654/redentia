/**
 * A tese com só o que a tela do VISITANTE desenha (auditoria #32).
 *
 * O paywall da tese é de tela (TeseAtivos, TeseDiary, a página): o visitante vê
 * os 2 primeiros ativos abertos, os 3 seguintes trancados (código, nome e papel),
 * o diário embaçado e sem clique (os 5 mais novos: data, selo, tempo, convicção,
 * título e o resumo do mais novo) e não recebe o relatório (só a existência dele
 * muda o texto do convite). O resto ia no payload do Nuxt sem aparecer na tela.
 *
 * Tudo o que a tela do visitante lê fica igual; o que ele não vê sai vazio, com o
 * mesmo formato. Quem tem conta recebe a tese inteira (outra chave no useAsyncData).
 */
import { computed } from 'vue'
import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { TeseAtivoVM, TeseEvalCardVM, TesePayload, TeseReportVM } from '~/types/tese'

/**
 * "A tela da tese está aberta para quem lê?": tem conta E a tese na mão é a completa.
 * Entre entrar na conta (ou assumir a sessão depois de um HTML anônimo da borda) e a
 * forma completa chegar, a tela continua a do visitante, nunca aberta com campos vazios.
 * A página provê; TeseAtivos e TeseDiary leem (sem provedor, a sessão como antes).
 */
export const TESE_ABERTA: InjectionKey<ComputedRef<boolean>> = Symbol('tese-aberta')

/** O valor de TESE_ABERTA: com conta E com a forma completa na mão. */
export const teseAberta = (comConta: Readonly<Ref<boolean>>, tese: Readonly<Ref<Pick<TesePayload, 'paraVisitante'>>>) =>
  computed(() => comConta.value && !tese.value.paraVisitante)

/** TeseAtivos.vue: FREE (abertos ao visitante) */
export const ATIVOS_ABERTOS_AO_VISITANTE = 2
/** TeseAtivos.vue: TEASE (trancados de amostra: código, nome e papel, com o cadeado) */
export const ATIVOS_TRANCADOS_DE_AMOSTRA = 3
/** TeseDiary.vue: A_VISTA (estudos à vista) */
export const ESTUDOS_A_VISTA = 5

/** Relatório vazio: só diz que a tese TEM relatório (o convite promete "o relatório completo"). */
const RELATORIO_TRANCADO: TeseReportVM = {
  metaLine: null, version: null, toc: [], opportunityHtml: [], thesisHtml: [], risksHtml: [],
  parts: [], valuation: null, conclusionHtml: [], milestones: [], sources: [],
}

const DESENHADOS = ATIVOS_ABERTOS_AO_VISITANTE + ATIVOS_TRANCADOS_DE_AMOSTRA

/**
 * Ativo (de `ativos`) na forma do visitante. Abertos: tudo (a linha aberta lê os seis).
 * Trancados de amostra: código, nome e papel. Os outros só contam ("Você viu 2 dos N").
 */
function ativoDoVisitante(a: TeseAtivoVM, i: number): TeseAtivoVM {
  if (i < ATIVOS_ABERTOS_AO_VISITANTE) return a
  if (i < DESENHADOS) return { ticker: a.ticker, name: a.name, role: a.role, status: '', rationale: '', catalyst: '' }
  return { ticker: '', name: '', role: '', status: '', rationale: '', catalyst: '' }
}

/**
 * Cartão da avaliação (`evalSection.cards`: a avaliação e o porquê de cada ativo do estudo
 * mais novo, ou a justificativa e o gatilho de cada empresa no caminho de reserva). A tela
 * só lê os cartões quando a tese vem sem `ativos`; aí, como a linha: abertos com o selo, a
 * frase e o porquê; trancados de amostra com código e nome; o resto só conta.
 */
function cartaoDoVisitante(c: TeseEvalCardVM, i: number): TeseEvalCardVM {
  const vazio: TeseEvalCardVM = { ticker: '', name: '', letter: '', tileBg: '', tileFg: '', badgeText: '', badgeVariant: 'neutral', highlight: false, txt: '', pq: '' }
  if (i < ATIVOS_ABERTOS_AO_VISITANTE) return { ...vazio, ticker: c.ticker, name: c.name, badgeText: c.badgeText, badgeVariant: c.badgeVariant, txt: c.txt, pq: c.pq }
  if (i < DESENHADOS) return { ...vazio, ticker: c.ticker, name: c.name }
  return vazio
}

export function teseDoVisitante(tese: TesePayload): TesePayload {
  const ativos = tese.ativos
  const abertos = new Set((ativos ?? []).slice(0, ATIVOS_ABERTOS_AO_VISITANTE).map((a) => a.ticker))
  const diario = tese.diary
  const av = tese.evalSection
  return {
    ...tese,
    paraVisitante: true,
    // nenhuma tela lê a capa do hero (a imagem da página é a do SEO)
    hero: { ...tese.hero, image: null },
    // a contagem ("Você viu 2 dos N") e as trancadas (código, nome, papel) continuam
    ativos: ativos && ativos.map(ativoDoVisitante),
    // a linha de data da avaliação aparece no cabeçalho dos ativos; os cartões só sem `ativos`
    evalSection: av && { metaLine: av.metaLine, cards: ativos?.length ? [] : av.cards.map(cartaoDoVisitante) },
    // os vereditos de sempre (a página só cai nos drivers sem vereditos)
    drivers: tese.verdicts?.length ? null : tese.drivers,
    diary: diario && {
      ...diario,
      // "Ver os N anteriores" é de quem tem conta (TeseDiary não lê o rótulo)
      moreLabel: null,
      studies: diario.studies.slice(0, ESTUDOS_A_VISTA).map((s, i) => ({
        ...s,
        summary: i === 0 ? s.summary : '',
        decisions: [],
        sources: [],
        // o 1º estudo abre as linhas dos ativos abertos ("No estudo de …")
        ...(s.assets && { assets: i === 0 ? s.assets.filter((x) => abertos.has(x.ticker)) : [] }),
      })),
    },
    report: tese.report && RELATORIO_TRANCADO,
  }
}
