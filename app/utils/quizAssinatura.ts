/**
 * O quiz da assinatura (Q1Quiz, 07/12/2026): três perguntas, um retrato
 * parado e o cartão. Substitui o quiz de 31/10/2026 (seis perguntas, dois
 * respiros, a montagem e o plano), que perdia quase todo mundo no meio
 * (30 dias até 06/12: 128 abriram, 22 terminaram).
 *
 *  1. `bancos`: onde estão os investimentos (vários). Vira os logos do
 *     resultado e o primeiro banco a conectar depois do cartão.
 *  2. `ver`: o que a pessoa quer ver primeiro (um só, avança sozinha).
 *     Decide qual retrato abre o resultado.
 *  3. `chamar`: quando a Aportou deve chamar (um só, avança sozinha). Vira o
 *     aviso de exemplo do resultado.
 *
 * Depois vêm a conta (só para quem chega sem ela), o resultado (o retrato e
 * a oferta: o PREÇO SÓ APARECE AQUI) e os dados do titular.
 *
 * Regras da casa:
 *  - nada de suitability: o quiz não recomenda investimento nenhum;
 *  - o retrato é uma ilustração parada (selo "Ilustração", carteira
 *    fictícia), nunca uma carteira navegável;
 *  - as respostas sobem para o backend junto de cada passo (POST
 *    /quiz/eventos). O GA4 segue sem as respostas.
 */

export type IdPergunta = 'bancos' | 'ver' | 'chamar'

export interface Opcao {
  id: string
  t: string
  /** uma linha embaixo do título da opção */
  d?: string
  /** o desenho da opção (os traços ficam no AssinaturaQuiz) */
  icone?: string
}

export interface Pergunta {
  id: IdPergunta
  titulo: string
  sub?: string
  multipla?: boolean
  /** 'bancos' mostra os logos das instituições em vez da lista */
  forma?: 'lista' | 'bancos'
  opcoes: Opcao[]
}

/** Os bancos da pergunta 1, na ordem do esboço (Q1QuizPergunta). */
export const BANCOS_DO_QUIZ = ['xp', 'itau', 'nubank', 'bradesco', 'bb', 'santander', 'inter', 'btg', 'c6', 'rico'] as const

/** O nome curto de cada banco no quiz e no resultado ("XP", não "XP Investimentos"). */
const NOMES_CURTOS: Record<string, string> = {
  xp: 'XP', itau: 'Itaú', nubank: 'Nubank', bradesco: 'Bradesco', bb: 'BB',
  santander: 'Santander', inter: 'Inter', btg: 'BTG', c6: 'C6', rico: 'Rico',
}
/** Os femininos: "a XP", "a Rico"; o resto é "o Itaú", "o Nubank". */
const FEMININOS = new Set(['xp', 'rico'])

export function nomeCurtoDoBanco(slug: string): string {
  return NOMES_CURTOS[slug] ?? slug
}

/** "a XP", "o Itaú": para "Agora, conecte a XP." e "Conectar o Itaú". */
export function bancoComArtigo(slug: string): string {
  return `${FEMININOS.has(slug) ? 'a' : 'o'} ${nomeCurtoDoBanco(slug)}`
}

export const PERGUNTAS: Pergunta[] = [
  {
    id: 'bancos',
    titulo: 'Onde estão os seus investimentos?',
    sub: 'Marque todos. A Aportou junta numa tela só.',
    multipla: true,
    forma: 'bancos',
    opcoes: [
      ...BANCOS_DO_QUIZ.map((slug) => ({ id: slug, t: nomeCurtoDoBanco(slug) })),
      { id: 'outro', t: 'Outro banco' },
    ],
  },
  {
    id: 'ver',
    titulo: 'O que você quer ver primeiro?',
    sub: 'O resultado começa por aqui.',
    opcoes: [
      { id: 'proventos', t: 'Quanto a carteira me paga', d: 'Os proventos de cada mês e os próximos', icone: 'moeda' },
      { id: 'indo', t: 'Se estou indo bem', d: 'A carteira e a bolsa, lado a lado', icone: 'linhas' },
      { id: 'risco', t: 'O risco de uma queda forte', d: '2.000 cenários dos próximos 5 anos', icone: 'leque' },
      { id: 'somado', t: 'Tudo somado num lugar só', d: 'Todos os bancos, uma carteira', icone: 'pecas' },
    ],
  },
  {
    id: 'chamar',
    titulo: 'Quando a Aportou deve te chamar?',
    sub: 'O resultado mostra como o aviso chega.',
    opcoes: [
      { id: 'atencao', t: 'Só quando algo pede atenção', d: 'Um aviso, com o porquê', icone: 'sino' },
      { id: 'diario', t: 'Um resumo em todo dia útil', d: 'Às 7h30, antes do pregão', icone: 'sol' },
      // o resumo semanal saiu (07/12/2026, pedido do dono): o quiz só oferece o que a Aportou já entrega
    ],
  },
]

export type Respostas = Partial<Record<IdPergunta, string[]>>

/* ——— o que o quiz guarda no navegador ——— */

/** Onde o quiz deixa os bancos marcados, para a carteira vazia começar por eles. */
const CHAVE_BANCOS = 'nu:quiz-bancos'
/** Onde fica o "quando chamar" escolhido. */
const CHAVE_CHAMAR = 'nu:quiz-chamar'

/** Guarda só os bancos conhecidos (sem "outro"), na ordem em que foram marcados; storage bloqueado não quebra o quiz. */
export function guardarBancosDoQuiz(bancos: readonly string[] | undefined): void {
  const conhecidos = (bancos ?? []).filter((b) => (BANCOS_DO_QUIZ as readonly string[]).includes(b))
  try {
    if (conhecidos.length) localStorage.setItem(CHAVE_BANCOS, JSON.stringify(conhecidos))
  }
  catch { /* aba anônima ou storage cheio: a carteira vazia mostra a vitrine de sempre */ }
}

export function bancosDoQuiz(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE_BANCOS) ?? '[]')
    return Array.isArray(v) ? v.filter((b): b is string => typeof b === 'string' && (BANCOS_DO_QUIZ as readonly string[]).includes(b)) : []
  }
  catch {
    return []
  }
}

/** O primeiro banco marcado no quiz: o que a tela depois do cartão pede para conectar. */
export function primeiroBancoDoQuiz(): string | null {
  return bancosDoQuiz()[0] ?? null
}

const CHAMADAS = ['atencao', 'diario'] as const
export type Chamada = (typeof CHAMADAS)[number]

/** Guarda a resposta do "Quando a Aportou deve te chamar?". */
export function guardarChamarDoQuiz(chamar: readonly string[] | undefined): void {
  const v = chamar?.[0]
  if (!v || !(CHAMADAS as readonly string[]).includes(v)) return
  try { localStorage.setItem(CHAVE_CHAMAR, v) }
  catch { /* sem storage: segue sem a marca */ }
}

export function chamarDoQuiz(): Chamada | null {
  try {
    const v = localStorage.getItem(CHAVE_CHAMAR)
    return v && (CHAMADAS as readonly string[]).includes(v) ? (v as Chamada) : null
  }
  catch {
    return null
  }
}

/* ——— os eventos do funil ——— */

/** O uuid que junta os passos de uma abertura do quiz. */
export function novaSessaoDoQuiz(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // navegador sem randomUUID (contexto inseguro, WebView antigo): uuid v4 na mão
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16)
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

/**
 * As chaves de `respostas` que o backend aceita HOJE (QuizEventoController,
 * `array:investe,bancos,frequencia,preocupa,queda,quer`). Uma chave fora da
 * lista faz o Laravel recusar o evento inteiro (422), e o funil perderia o
 * passo. Por isso `ver` e `chamar` não vão em `respostas` até o backend
 * aceitá-las: elas sobem no `nome` do quiz_resultado e do quiz_oferta
 * (escolhasNoNome). Quando o backend aceitar, é só pôr as duas aqui.
 */
export const RESPOSTAS_QUE_A_API_ACEITA: readonly string[] = ['investe', 'bancos', 'frequencia', 'preocupa', 'queda', 'quer']

/**
 * O que o backend recebe de um evento do quiz: o passo e o nome quando o
 * evento os traz, e só as respostas já dadas (pergunta sem marca não vai)
 * que o backend aceita.
 */
export function corpoDoEventoDoQuiz(sessao: string, evento: string, origem: string, params: Record<string, unknown> = {}, respostas?: Respostas) {
  const dadas = Object.fromEntries(Object.entries(respostas ?? {})
    .filter(([k, v]) => RESPOSTAS_QUE_A_API_ACEITA.includes(k) && Array.isArray(v) && v.length > 0))
  return {
    sessao,
    evento,
    origem: origem ? origem.slice(0, 60) : null,
    passo: typeof params.passo === 'number' ? params.passo : null,
    nome: typeof params.nome === 'string' ? params.nome.slice(0, 40) : null,
    respostas: Object.keys(dadas).length ? dadas : null,
  }
}

/** "ver=proventos chamar=atencao": as duas escolhas no `nome` do evento (até 40 caracteres). */
export function escolhasNoNome(r: Respostas): string | undefined {
  const partes = [r.ver?.[0] ? `ver=${r.ver[0]}` : '', r.chamar?.[0] ? `chamar=${r.chamar[0]}` : ''].filter(Boolean)
  return partes.length ? partes.join(' ').slice(0, 40) : undefined
}

/* ——— os passos ——— */

export type Passo =
  | { tipo: 'pergunta'; pergunta: Pergunta }
  | { tipo: 'resultado' }
  | { tipo: 'conta' }
  | { tipo: 'dados' }

/** Os passos de quem já tem conta: as três perguntas, o resultado e os dados. */
export const PASSOS: Passo[] = [
  ...PERGUNTAS.map((pergunta) => ({ tipo: 'pergunta' as const, pergunta })),
  { tipo: 'resultado' },
  { tipo: 'dados' },
]

/**
 * Os passos do quiz. Quem chega sem conta ganha o passo da conta ANTES do
 * resultado (10/12/2026). De 07/12 a 10/12 a conta ficou depois do resultado,
 * atrás do botão do teste: 12 pessoas viram o resultado e nenhuma criou a
 * conta; com a conta antes (30/11 a 06/12), 10 de 22 criaram. O preço segue
 * só no resultado.
 */
export function passosDoQuiz(semConta: boolean): Passo[] {
  if (!semConta) return PASSOS
  const i = PASSOS.findIndex((p) => p.tipo === 'resultado')
  return [...PASSOS.slice(0, i), { tipo: 'conta' }, ...PASSOS.slice(i)]
}

/** O nome do passo no evento quiz_passo: o id da pergunta, ou o tipo. */
export function nomeDoPasso(p: Passo): string {
  return p.tipo === 'pergunta' ? p.pergunta.id : p.tipo
}

/** "Nubank", "Nubank e XP", "Nubank, Itaú e XP". */
export function listaEmPalavras(nomes: string[]): string {
  if (nomes.length <= 1) return nomes[0] ?? ''
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
}

/**
 * Marcar "Ainda em nenhum" desmarca os bancos, e marcar um banco desmarca o
 * "nenhum": as duas coisas não convivem. (O quiz de 07/12 não oferece mais o
 * "nenhum"; a regra fica para quem ainda tiver a marca antiga.)
 */
export function alternarBanco(marcados: string[], id: string): string[] {
  if (marcados.includes(id)) return marcados.filter((x) => x !== id)
  if (id === 'nenhum') return ['nenhum']
  return [...marcados.filter((x) => x !== 'nenhum'), id]
}

/** "Continuar com 3 bancos". */
export function rotuloDosBancos(marcados: readonly string[]): string {
  const n = marcados.filter((b) => b !== 'nenhum').length
  if (n === 0) return 'Continuar'
  return `Continuar com ${n} ${n === 1 ? 'banco' : 'bancos'}`
}

/* ——— o resultado ——— */

export type Retrato = 'proventos' | 'indo' | 'risco' | 'somado'

/** Qual retrato abre o resultado: o que a pessoa quer ver primeiro. */
export function retratoDoResultado(r: Respostas): Retrato {
  const v = r.ver?.[0]
  return v === 'proventos' || v === 'indo' || v === 'risco' ? v : 'somado'
}

/** O título do resultado, um por retrato. */
export function tituloDoRetrato(retrato: Retrato): string {
  return {
    proventos: 'Os proventos, de todos os bancos.',
    indo: 'A sua carteira e a bolsa, lado a lado.',
    risco: 'Uma queda forte, antes de ela vir.',
    somado: 'Tudo o que você tem, numa conta só.',
  }[retrato]
}

/** "XP, Itaú e Nubank juntos", "Nubank numa tela só" ou, sem banco conhecido, "Todos os seus bancos juntos". */
export function linhaDosBancos(r: Respostas): string {
  const nomes = (r.bancos ?? []).filter((b) => (BANCOS_DO_QUIZ as readonly string[]).includes(b)).map(nomeCurtoDoBanco)
  if (nomes.length === 0) return 'Todos os seus bancos juntos'
  if (nomes.length === 1) return `${nomes[0]} numa tela só`
  if (nomes.length > 3) return `${nomes.slice(0, 3).join(', ')} e mais ${nomes.length - 3} juntos`
  return `${listaEmPalavras(nomes)} juntos`
}

export interface AvisoDeExemplo {
  /** "Aportou · aviso" */
  rotulo: string
  /** "agora", "7h30" */
  quando: string
  texto: string
}

/** O aviso de exemplo do retrato: o jeito de chamar que a pessoa escolheu (carteira fictícia). */
export function avisoDoResultado(r: Respostas): AvisoDeExemplo {
  const c = r.chamar?.[0]
  if (c === 'diario') {
    return { rotulo: 'Aportou · resumo do dia', quando: '7h30', texto: 'Ontem a sua carteira subiu 0,4%; a bolsa, 0,3%. Hoje não há provento para cair.' }
  }
  // o exemplo segue uma regra que o motor de avisos tem de verdade (07/12/2026): a
  // sobreposição (Backend, Avisos\Detectores\Sobreposicao, LIMITE 0,10) avisa quando uma
  // empresa passa de 10% da carteira somando o papel direto e o que vem dentro dos ETFs.
  // A "linha de 15% de um papel só" de antes não existe no motor.
  return { rotulo: 'Aportou · aviso', quando: 'agora', texto: 'O BOVA11 e a sua VALE3 somam 12% da carteira na Vale. Passou da linha de 10%.' }
}

/* ——— quem veio pelos cenários; a conta diz o que vem depois (11/12/2026) ——— */

/** Quem chegou pelo convite dos 2.000 cenários ou pela preço teto (origens "inicio-cenarios", "preco-teto…"). */
export function veioPelosCenarios(origem: string): boolean {
  return /cenarios|preco-teto/.test(origem || '')
}

/**
 * As opções da pergunta, na ordem de quem chegou: quem tocou em "Testar a
 * minha carteira em 2.000 cenários" acha os cenários no topo da pergunta 2,
 * marcados como o caminho de onde veio. Nada é escolhido por ela.
 */
export function opcoesNaOrdem(p: Pergunta, origem: string): Opcao[] {
  if (p.id !== 'ver' || !veioPelosCenarios(origem)) return p.opcoes
  const risco = p.opcoes.find((o) => o.id === 'risco')
  return risco ? [risco, ...p.opcoes.filter((o) => o.id !== 'risco')] : p.opcoes
}

/** O título da conta antes do resultado: diz o que a pessoa vai ver, não "o resultado". */
export function tituloDaConta(r: Respostas): string {
  return {
    risco: 'Crie a conta para ver os 2.000 cenários.',
    proventos: 'Crie a conta para ver quanto a carteira paga.',
    indo: 'Crie a conta para ver se está indo bem.',
    somado: 'Crie a conta para ver tudo somado.',
  }[retratoDoResultado(r)]
}

/** A opção escolhida na pergunta 2, para a conta lembrar o que vem depois dela. */
export function opcaoEscolhida(r: Respostas): Opcao | undefined {
  const v = r.ver?.[0]
  return PERGUNTAS.find((p) => p.id === 'ver')?.opcoes.find((o) => o.id === v)
}
