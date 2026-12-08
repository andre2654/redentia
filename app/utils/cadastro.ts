/**
 * Cadastro sem muro (21/10/2026): no lugar de mandar o visitante para o
 * /login, sobe uma folha que mostra o que ele pediu já funcionando, cria a
 * conta com o código de 6 números e completa a ação sozinha (CadastroFolha).
 * O desenho aprovado está no canvas "Cadastro sem muro" do dono.
 *
 * Aqui ficam as partes puras, sem import do Nuxt, para o `node --test`
 * (tests/cadastro.test.ts): os textos de cada gesto e as contas dos gráficos.
 */

export type CadastroGesto = 'seguir' | 'resumo' | 'simulacao' | 'aposentadoria' | 'conta' | 'carteira' | 'pergunta' | 'tese' | 'geral'

export type CadastroIcone =
  | 'envelope' | 'jornal' | 'calendario' | 'relogio' | 'conversa'
  | 'carteira' | 'marcador' | 'ajuste' | 'brilho' | 'grafico' | 'historico' | 'cadeado' | 'sino' | 'calculadora'

export interface CadastroLinha {
  icone: CadastroIcone
  titulo: string
  texto: string
}

/** Os ícones das linhas das folhas (cadastro e assinatura): traços de 24×24. */
export const ICONES: Record<CadastroIcone, string[]> = {
  envelope: ['M5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9A2.5 2.5 0 0 1 5.5 5z', 'M3.5 7l8.5 6 8.5-6'],
  jornal: ['M5 4h11a3 3 0 0 1 3 3v11a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2z', 'M7 9h8M7 13h8M7 17h5'],
  calendario: ['M6 5h12a2.5 2.5 0 0 1 2.5 2.5v10A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-10A2.5 2.5 0 0 1 6 5z', 'M3.5 10h17M8 3v4M16 3v4'],
  relogio: ['M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z', 'M12 7.5V12l3 2'],
  conversa: ['M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12z'],
  carteira: ['M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z', 'M15 3.8A8.5 8.5 0 0 1 20.2 9H15z'],
  marcador: ['M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4-6.5 4v-16a1 1 0 0 1 1-1z'],
  ajuste: ['M4 7h10M18 7h2M4 17h4M12 17h8', 'M16 4.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z', 'M10 14.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z'],
  brilho: ['M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z', 'M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z'],
  grafico: ['M4 19h16', 'M5 15l4-4 3 3 6-7'],
  historico: ['M4 12a8 8 0 1 0 2.4-5.7', 'M4 4v4h4', 'M12 8v4l3 2'],
  calculadora: ['M8 3h8a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z', 'M8.5 7.5h7M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h.01'],
  sino: ['M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z', 'M10 20.5a2.2 2.2 0 0 0 4 0'],
  cadeado: ['M7.5 10.5h9a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18v-5a2.5 2.5 0 0 1 2.5-2.5z', 'M8 10.5V8a4 4 0 0 1 8 0v2.5'],
}

/** O rodapé de toda folha de conta (C1Folha, 07/12/2026): nunca teste, nunca preço. */
export const RODAPE_DA_FOLHA = 'Grátis, sem cartão.'

export interface CadastroTexto {
  /** a pílula do alto: o assunto ("PETR4", "Juros compostos", "Conversa") */
  selo: string
  /** o ícone da pílula (no seguir, o logo do papel passa na frente quando carrega) */
  seloIcone: CadastroIcone
  /** o que a pessoa ganha AGORA, numa frase */
  titulo: string
  /** duas linhas, sempre: o que a conta faz com este gesto */
  linhas: [CadastroLinha, CadastroLinha]
  /** o botão diz a ação, não "criar conta" */
  botao: string
  /** "Grátis, sem cartão." em todas */
  rodape: string
}

export interface CadastroDadosDoTexto {
  ticker?: string
  minutos?: number | null
  /** a calculadora de onde a folha veio (o selo), pelo caminho: seloDaCalculadora */
  calculadora?: string
  /** juros compostos */
  inicial?: number
  mensal?: number
  taxa?: number
  anos?: number
  /** aposentadoria */
  aposentaAos?: number
  total?: number
  necessario?: number
  /** as outras calculadoras: o rótulo e o número já formatados */
  rotulo?: string
  valor?: string
  /** a pergunta guardada da conversa */
  pergunta?: string
  /** a tese: o nome e quantos ativos ela tem */
  tese?: string
  ativos?: number
}

const CALCULADORAS: Array<[string, string]> = [
  ['/calculadora/juros-compostos', 'Juros compostos'],
  ['/calculadora/aposentadoria', 'Aposentadoria'],
  ['/calculadora/acoes', 'Simulador de ações'],
  ['/calculadora/dividend-yield', 'Dividend yield'],
  ['/calculadora/imposto-renda', 'IR de dividendos e JCP'],
  ['/calculadora/planejamento', 'Planejamento'],
  ['/calculadora/quanto-investir', 'Quanto investir'],
]

/** O nome da calculadora pelo caminho, para o selo da folha ("Juros compostos"); fora delas, null. */
export function seloDaCalculadora(caminho: string): string | null {
  const c = (caminho || '').split(/[?#]/)[0]!.toLowerCase()
  return CALCULADORAS.find(([p]) => c === p || c.startsWith(`${p}/`))?.[1] ?? null
}

const pct = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

const LINHA_DO_HISTORICO: CadastroLinha = { icone: 'historico', titulo: 'Reabra e mude quando a vida mudar', texto: 'Os números voltam como você deixou.' }
const NO_HISTORICO = 'A conta fica no Histórico da calculadora.'

/**
 * Os textos da folha de conta para cada gesto (C1FolhaVariantes, 07/12/2026):
 * uma folha só, e só mudam o selo, o título, as duas linhas e o botão. A folha
 * diz o que a pessoa ganha AGORA e nunca fala de teste nem de preço (regra do
 * dono); o rodapé é "Grátis, sem cartão." em todas.
 * O ticker vai sem artigo ("Siga WEGE3."): não sabemos o gênero do papel.
 * Só existem aqui os gestos que têm backend hoje: "Guardar o ranking" e
 * "Avisar antes da data com" (o aviso solto, sem seguir) ficaram de fora,
 * porque não há endpoint para cumprir.
 */
export function textoDoGesto(gesto: CadastroGesto, dados: CadastroDadosDoTexto = {}): CadastroTexto {
  const base = { rodape: RODAPE_DA_FOLHA }
  if (gesto === 'seguir') {
    const t = (dados.ticker ?? '').toUpperCase()
    return {
      ...base,
      selo: t,
      seloIcone: 'grafico',
      titulo: `Siga ${t}. Avisamos do que mexer no papel e dos proventos.`,
      linhas: [
        { icone: 'sino', titulo: 'Um resumo às 19h', texto: `No fim do pregão, com o que mexeu em ${t}.` },
        { icone: 'calendario', titulo: 'Antes da próxima data com', texto: `Os proventos de ${t} avisados antes da data.` },
      ],
      botao: `Seguir ${t}`,
    }
  }
  if (gesto === 'resumo') {
    const min = dados.minutos && dados.minutos > 0 ? dados.minutos : null
    return {
      ...base,
      selo: 'Resumo diário',
      seloIcone: 'relogio',
      titulo: 'O mercado de ontem, às 7h30.',
      linhas: [
        { icone: 'relogio', titulo: 'Todo dia útil, às 7h30', texto: min ? `${min === 1 ? 'Um minuto' : `${extenso(min)} minutos`} de leitura antes de o pregão abrir.` : 'Uma leitura curta antes de o pregão abrir.' },
        { icone: 'conversa', titulo: 'No WhatsApp ou no e-mail', texto: 'Você escolhe o canal e troca quando quiser.' },
      ],
      botao: 'Receber às 7h30',
    }
  }
  // conectar a carteira: o que o /carteira faz, e a objeção de quem conecta o banco respondida
  if (gesto === 'carteira') {
    return {
      ...base,
      selo: 'Carteira',
      seloIcone: 'carteira',
      titulo: 'Junte seus bancos numa carteira só.',
      linhas: [
        { icone: 'carteira', titulo: 'Tudo num lugar só', texto: 'Ações, FIIs, renda fixa e ETFs de mais de 110 bancos e corretoras.' },
        { icone: 'cadeado', titulo: 'Só leitura', texto: 'Regulado pelo Banco Central. A Aportou não movimenta o seu dinheiro.' },
      ],
      botao: 'Conectar minha carteira',
    }
  }
  if (gesto === 'simulacao') {
    const { inicial = 0, mensal = 0, taxa, anos } = dados
    const temConta = typeof taxa === 'number' && typeof anos === 'number' && anos > 0
    const total = temConta ? totalJuros({ inicial, mensal, taxa, anos }) : null
    const titulo = total === null
      ? 'Guarde esta conta de juros compostos.'
      : mensal > 0
        ? `Guarde a conta: ${brlInteiro(mensal)} por mês vira ${brlCentavos(total)}.`
        : `Guarde a conta: ${brlInteiro(inicial)} vira ${brlCentavos(total)}.`
    return {
      ...base,
      selo: dados.calculadora || 'Juros compostos',
      seloIcone: 'calculadora',
      titulo,
      linhas: [
        { icone: 'grafico', titulo: temConta ? `${pct.format(anos!)} ${anos === 1 ? 'ano' : 'anos'} a ${pct.format(taxa!)}% ao ano` : 'Guarde esta conta', texto: NO_HISTORICO },
        LINHA_DO_HISTORICO,
      ],
      botao: 'Guardar esta conta',
    }
  }
  if (gesto === 'aposentadoria') {
    const { aposentaAos, total, necessario } = dados
    const temConta = typeof aposentaAos === 'number' && typeof total === 'number'
    return {
      ...base,
      selo: dados.calculadora || 'Aposentadoria',
      seloIcone: 'calculadora',
      titulo: temConta ? `Guarde a conta: aos ${aposentaAos}, ${brlInteiro(total!)} guardados.` : 'Guarde a conta da sua aposentadoria.',
      linhas: [
        { icone: 'grafico', titulo: typeof necessario === 'number' && necessario > 0 ? `Meta de ${brlInteiro(necessario)}` : 'Guarde esta conta', texto: NO_HISTORICO },
        LINHA_DO_HISTORICO,
      ],
      botao: 'Guardar esta conta',
    }
  }
  if (gesto === 'conta') {
    return {
      ...base,
      selo: dados.calculadora || 'Calculadora',
      seloIcone: 'calculadora',
      titulo: dados.valor ? `Guarde a conta: ${dados.valor}.` : 'Guarde esta conta.',
      linhas: [
        { icone: 'grafico', titulo: dados.rotulo || 'Guarde esta conta', texto: NO_HISTORICO },
        LINHA_DO_HISTORICO,
      ],
      botao: 'Guardar esta conta',
    }
  }
  // o muro da tese: a conta grátis abre o resto (TeseAtivos)
  if (gesto === 'tese') {
    const n = dados.ativos && dados.ativos > 0 ? dados.ativos : null
    return {
      ...base,
      selo: dados.tese ? `Tese · ${dados.tese}` : 'Tese',
      seloIcone: 'jornal',
      titulo: 'Abra a tese completa com a conta grátis.',
      linhas: [
        { icone: 'grafico', titulo: n ? `A avaliação dos ${n} ativos` : 'A avaliação de todos os ativos', texto: 'Com os sinais de risco e o risco central.' },
        { icone: 'historico', titulo: 'O diário da tese', texto: 'Revalidado todo dia pela Aportou.' },
      ],
      botao: 'Abrir a tese completa',
    }
  }
  // a chamada geral (o fim do hub de calculadoras): o que qualquer conta já dá
  if (gesto === 'geral') {
    return {
      ...base,
      selo: 'Aportou',
      seloIcone: 'marcador',
      titulo: 'Guarde as suas contas e siga os seus ativos.',
      linhas: [
        { icone: 'marcador', titulo: 'Contas guardadas', texto: 'Cada calculadora guarda no Histórico, pronta para reabrir.' },
        { icone: 'sino', titulo: 'Os ativos que você segue', texto: 'Um resumo às 19h com o que mexeu neles.' },
      ],
      botao: 'Continuar',
    }
  }
  // a conversa: a pergunta fica guardada e segue depois de entrar
  const p = (dados.pergunta ?? '').trim()
  return {
    ...base,
    selo: 'Conversa',
    seloIcone: 'brilho',
    titulo: 'Continue a conversa com a conta grátis.',
    linhas: [
      { icone: 'conversa', titulo: 'A sua pergunta fica guardada', texto: p ? `“${p.replace(/^[“"]|[”"]$/g, '')}”` : 'Ela segue com você depois de entrar.' },
      { icone: 'grafico', titulo: 'Com os dados do pregão', texto: 'A resposta usa as cotações e as notícias do dia.' },
    ],
    botao: 'Continuar a conversa',
  }
}

const EXTENSO = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez']
function extenso(n: number): string {
  const t = EXTENSO[n] ?? String(n)
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/* ————— números ————— */

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const brl0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/** "+7,78%" / "−5,17%" (sinal de menos de verdade, como nos e-mails). */
export function pctTexto(v: number): string {
  const s = nf2.format(Math.abs(v))
  return v > 0 ? `+${s}%` : v < 0 ? `−${s}%` : `${s}%`
}

/** "R$ 103.926" */
export function brlInteiro(v: number): string {
  return `R$ ${brl0.format(Math.round(v))}`
}

/** "R$ 46,27" */
export function brlCentavos(v: number): string {
  return `R$ ${nf2.format(v)}`
}

/* ————— textos que vêm da API ————— */

/** A primeira frase de um texto (até o primeiro ". "), com o ponto. */
export function primeiraFrase(texto: string | null | undefined): string | null {
  const t = (texto ?? '').replace(/\s+/g, ' ').trim()
  if (!t) return null
  const i = t.search(/[.!?](\s|$)/)
  return i >= 0 ? t.slice(0, i + 1) : t
}

/**
 * O porquê do movimento a partir do título da notícia: tira o "(WEGE3)" que
 * repete o papel e corta em ~110 caracteres sem quebrar palavra.
 */
export function motivoCurto(titulo: string | null | undefined, ticker: string, max = 110): string | null {
  let t = (titulo ?? '').replace(/\s+/g, ' ').trim()
  if (!t) return null
  const tk = ticker.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (tk) t = t.replace(new RegExp(`\\s*\\(${tk}\\)`, 'gi'), '')
  if (t.length <= max) return t
  const corte = t.slice(0, max + 1).replace(/\s+\S*$/, '')
  return `${corte.replace(/[,;:.\s]+$/, '')}…`
}

/**
 * A manchete cita outro papel? "Petrobras, WEG (WEGE3) e Cosan (CSAN3) são
 * alguns dos destaques desta quarta-feira" (21/10) é resumo do dia, não o
 * porquê da Petrobras. PETR3 numa manchete da PETR4 é a mesma empresa.
 */
export function citaOutroPapel(titulo: string, ticker: string): boolean {
  const raiz = ticker.toUpperCase().slice(0, 4)
  return (titulo.toUpperCase().match(/\b[A-Z]{4}\d{1,2}\b/g) ?? []).some((c) => c.slice(0, 4) !== raiz)
}

/**
 * "hoje" quando o pregão do dia já abriu (dia útil, a partir das 10h de
 * Brasília); antes disso e no fim de semana, a variação e a maior alta são as
 * do último pregão. Feriado da B3 passa por dia útil.
 */
export function quandoDoPregao(agora: Date = new Date()): 'hoje' | 'no último pregão' {
  const brasilia = new Date(agora.getTime() - 3 * 3_600_000)
  const dia = brasilia.getUTCDay()
  const minutos = brasilia.getUTCHours() * 60 + brasilia.getUTCMinutes()
  return dia >= 1 && dia <= 5 && minutos >= 600 ? 'hoje' : 'no último pregão'
}

/* ————— gráficos ————— */

type Ponto = [number, number]

function comprimento(pts: Ponto[]): number {
  let s = 0
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1])
  return s
}

function caminho(pts: Ponto[]): string {
  return 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L')
}

export interface LinhaDoMes {
  /** a linha até o fechamento de ontem */
  corpo: string
  /** o último trecho: de ontem para hoje */
  queda: string
  /** a linha inteira fechada na base, para o preenchimento */
  area: string
  /** altura do fechamento de ontem (o pontilhado) */
  ontemY: number
  /** o ponto de hoje */
  fim: Ponto
  comprimentoCorpo: number
  comprimentoQueda: number
  /** hoje fechou acima de ontem */
  subiu: boolean
}

/**
 * A linha do último mês de um ativo, numa caixa W×H com margem M: o corpo até
 * ontem e o trecho de hoje separados, para o de hoje ter cor própria. Com
 * menos de 3 preços válidos não há o que desenhar.
 */
export function linhaDoMes(precos: Array<number | null | undefined>, W = 456, H = 96, M = 6): LinhaDoMes | null {
  const vs = precos.filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0)
  if (vs.length < 3) return null
  const lo = Math.min(...vs)
  const hi = Math.max(...vs)
  const faixa = hi - lo || 1
  const pts: Ponto[] = vs.map((v, i) => [M + (i * (W - 2 * M)) / (vs.length - 1), M + ((hi - v) * (H - 2 * M)) / faixa])
  const corpo = pts.slice(0, -1)
  const ultimo = pts.slice(-2)
  const fim = pts[pts.length - 1]!
  return {
    corpo: caminho(corpo),
    queda: caminho(ultimo),
    area: `${caminho(pts)} L${fim[0].toFixed(1)} ${H} L${pts[0]![0].toFixed(1)} ${H} Z`,
    ontemY: Number(pts[pts.length - 2]![1].toFixed(1)),
    fim: [Number(fim[0].toFixed(1)), Number(fim[1].toFixed(1))],
    comprimentoCorpo: Math.ceil(comprimento(corpo)),
    comprimentoQueda: Math.ceil(comprimento(ultimo)),
    subiu: vs[vs.length - 1]! >= vs[vs.length - 2]!,
  }
}

export interface ContaJuros {
  inicial: number
  mensal: number
  /** % ao ano */
  taxa: number
  anos: number
}

/** A mesma conta da calculadora (components/calc/compound-math.ts): taxa anual → mensal equivalente. */
export function totalJuros({ inicial, mensal, taxa, anos }: ContaJuros, meses = anos * 12): number {
  const im = Math.pow(1 + taxa / 100, 1 / 12) - 1
  const f = Math.pow(1 + im, meses)
  return im > 0 ? inicial * f + (mensal * (f - 1)) / im : inicial + mensal * meses
}

export interface CurvaJuros {
  /** a curva do total, mês a mês (de 4 em 4) */
  d: string
  area: string
  /** a reta do que a pessoa aportou */
  aporte: string
  pontos: Ponto[]
  total: number
  aportado: number
  /** o fim da reta do aporte, para o rótulo */
  fimAporte: Ponto
}

export function curvaJuros(c: ContaJuros, W = 456, H = 120, M = 10): CurvaJuros | null {
  const meses = Math.round(c.anos * 12)
  if (!(meses > 0)) return null
  const total = totalJuros(c, meses)
  const aportado = c.inicial + c.mensal * meses
  if (!(total > 0)) return null
  const xy = (k: number, v: number): Ponto => [M + (k * (W - 2 * M)) / meses, H - M - (v * (H - 2 * M)) / total]
  const passo = Math.max(1, Math.round(meses / 30))
  const pontos: Ponto[] = []
  for (let k = 0; k <= meses; k += passo) pontos.push(xy(k, totalJuros(c, k)))
  if (pontos[pontos.length - 1]![0] < W - M - 0.01) pontos.push(xy(meses, total))
  const a0 = xy(0, c.inicial)
  const a1 = xy(meses, aportado)
  const fim = pontos[pontos.length - 1]!
  return {
    d: caminho(pontos),
    area: `${caminho(pontos)} L${fim[0].toFixed(1)} ${H} L${pontos[0]![0].toFixed(1)} ${H} Z`,
    aporte: caminho([a0, a1]),
    pontos,
    total,
    aportado,
    fimAporte: [Number(a1[0].toFixed(1)), Number(a1[1].toFixed(1))],
  }
}

/** O ponto a uma fração p (0 a 1) do comprimento de uma polilinha: por onde a bola de neve rola. */
export function pontoNaPolilinha(pts: Ponto[], p: number): Ponto {
  if (!pts.length) return [0, 0]
  const alvo = comprimento(pts) * Math.min(1, Math.max(0, p))
  let andado = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!
    const b = pts[i]!
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (andado + seg >= alvo) {
      const t = seg ? (alvo - andado) / seg : 0
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    }
    andado += seg
  }
  return pts[pts.length - 1]!
}

/**
 * O código morreu? (venceu, travou nas tentativas, ou não há mais código ativo)
 * As três respostas 422 do backend que mandam pedir outro terminam em "Solicite
 * um novo" (MagicLinkController e MagicPinController). Nesses casos o
 * "Reenviar" não espera os 30 s: a mensagem manda pedir um novo, e o botão
 * tem de deixar (useCadastroInline). O código só errado ("restam N
 * tentativas") continua valendo: a espera segue.
 */
export function codigoMorreu(mensagem: string | null | undefined): boolean {
  return /solicite um novo/i.test(mensagem ?? '')
}
