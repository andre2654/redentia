import { PERGUNTAS, type Respostas, type Retrato } from './quizAssinatura.ts'

export const PERGUNTAS_DA_CARTEIRA = {
  risco: 'E se minha maior posição cair 20%?',
  proventos: 'Quanto falta receber de proventos este mês?',
  indo: 'Superei o Ibovespa nos últimos 12 meses?',
  somado: 'Quanto tenho investido em cada banco?',
} satisfies Record<Retrato, string>

export function assuntoValido(v: unknown): Retrato | undefined {
  if (v === 'queda') return 'risco'
  return typeof v === 'string' && Object.hasOwn(PERGUNTAS_DA_CARTEIRA, v) ? v as Retrato : undefined
}

const ASSUNTO = 'aportou:assunto'
const RASCUNHO = 'aportou:perguntas'
export function lembrarAssunto(v: unknown) {
  const tema = assuntoValido(v)
  if (!tema) return
  try { sessionStorage.setItem(ASSUNTO, tema) } catch { /* aba privada */ }
}
export function assuntoDaVisita() {
  try { return assuntoValido(sessionStorage.getItem(ASSUNTO)) } catch { return undefined }
}

// Só as opções enumeradas. CPF, contatos, autorização e código nunca fazem parte do rascunho.
export function salvarPerguntas(respostas: Respostas) {
  try {
    const escolhas = PERGUNTAS.map(p => p.opcoes.filter(o => respostas[p.id]?.includes(o.id)).map(o => o.id))
    sessionStorage.setItem(RASCUNHO, JSON.stringify({ escolhas, ate: Date.now() + 30 * 60_000 }))
  } catch { /* o fluxo continua sem armazenamento */ }
}
export function limparPerguntas() {
  try { sessionStorage.removeItem(RASCUNHO) } catch { /* aba privada */ }
}
export function perguntasSalvas(): Respostas | null {
  try {
    const salvo = JSON.parse(sessionStorage.getItem(RASCUNHO) ?? 'null')
    if (!salvo || !(salvo.ate > Date.now()) || !Array.isArray(salvo.escolhas)) return null
    const respostas: Respostas = {}
    for (const [i, p] of PERGUNTAS.entries()) {
      const ids: unknown = salvo.escolhas[i]
      if (!Array.isArray(ids) || !ids.length || (!p.multipla && ids.length > 1) || !ids.every(id => p.opcoes.some(o => o.id === id))) break
      respostas[p.id] = ids
    }
    return respostas.bancos ? respostas : null
  } catch { return null }
}
