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
import type { ComputedRef, InjectionKey } from 'vue'
import type { TesePayload, TeseReportVM } from '~/types/tese'

/**
 * "A tela da tese está aberta para quem lê?": tem conta E a tese na mão é a completa.
 * Entre entrar na conta (ou assumir a sessão depois de um HTML anônimo da borda) e a
 * forma completa chegar, a tela continua a do visitante, nunca aberta com campos vazios.
 * A página provê; TeseAtivos e TeseDiary leem (sem provedor, a sessão como antes).
 */
export const TESE_ABERTA: InjectionKey<ComputedRef<boolean>> = Symbol('tese-aberta')

/** TeseAtivos.vue: FREE (abertos ao visitante) */
export const ATIVOS_ABERTOS_AO_VISITANTE = 2
/** TeseDiary.vue: A_VISTA (estudos à vista) */
export const ESTUDOS_A_VISTA = 5

/** Relatório vazio: só diz que a tese TEM relatório (o convite promete "o relatório completo"). */
const RELATORIO_TRANCADO: TeseReportVM = {
  metaLine: null, version: null, toc: [], opportunityHtml: [], thesisHtml: [], risksHtml: [],
  parts: [], valuation: null, conclusionHtml: [], milestones: [], sources: [],
}

export function teseDoVisitante(tese: TesePayload): TesePayload {
  const ativos = tese.ativos
  const abertos = new Set((ativos ?? []).slice(0, ATIVOS_ABERTOS_AO_VISITANTE).map((a) => a.ticker))
  const diario = tese.diary
  return {
    ...tese,
    paraVisitante: true,
    // a contagem ("Você viu 2 dos N") e as trancadas (código, nome, papel) continuam
    ativos: ativos && ativos.map((a, i) => (i < ATIVOS_ABERTOS_AO_VISITANTE ? a : { ...a, status: '', rationale: '', catalyst: '' })),
    diary: diario && {
      ...diario,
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
