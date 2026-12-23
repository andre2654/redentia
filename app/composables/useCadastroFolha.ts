/**
 * A folha de cadastro (21/10/2026): o gatilho que pedia conta e mandava para
 * o /login agora abre esta folha, com o que a pessoa clicou já funcionando
 * (CadastroFolha, montada uma vez no layout). Ela cria a conta pelo código de
 * 6 números, roda a `acao` que o gatilho deixou (seguir, salvar, ligar o
 * resumo, abrir o chat) e só então fecha.
 *
 * Estado do client, no módulo: só um clique abre a folha, e no servidor nada
 * escreve aqui (o módulo é dividido entre requests no SSR).
 */
import { marcarJanela } from '~/utils/convites'
import { medirNaVercel } from '~/utils/funilVercel'
export type CadastroContexto =
  | { gesto: 'seguir'; ticker: string }
  // o "Criar alerta" da calculadora de preço teto: o papel e o valor que a pessoa viu
  | { gesto: 'alerta'; ticker: string; alvo: number }
  | { gesto: 'resumo' }
  | { gesto: 'simulacao'; inicial: number; mensal: number; taxa: number; anos: number }
  | { gesto: 'aposentadoria'; idade: number; aposentaAos: number; total: number; necessario: number; serie: number[] }
  // as outras calculadoras (21/10/2026): o número da conta, o selo e, quando há, a curva com a meta
  | {
    gesto: 'conta'
    /** no alto do herói ("Meta de R$ 500 mil em 10 anos") */
    rotulo: string
    /** o número grande, já formatado ("R$ 2.457/mês") */
    valor: string
    selo?: string
    seloFalta?: boolean
    serie?: number[]
    meta?: number | null
    rotuloMeta?: string
    rotulos?: [string, string]
    /** a pergunta de exemplo do "Pergunte à Redentia", com aspas */
    pergunta: string
  }
  // conectar a carteira (banda da home): depois do código, segue para o /carteira
  | { gesto: 'carteira' }
  | { gesto: 'pergunta'; pergunta: string }
  // o muro da tese (TeseAtivos): a conta grátis abre o resto
  | { gesto: 'tese'; nome?: string; ativos?: number }
  // a chamada geral (o fim do hub de calculadoras): o que qualquer conta já dá
  | { gesto: 'geral' }

/** Como a conta saiu: o canal do código (ou a conta Google/Apple) e se ela é nova. */
export interface CadastroFeito {
  canal: 'email' | 'whatsapp' | 'google' | 'apple'
  novaConta: boolean
  /** o e-mail ou celular confirmado (no Google e na Apple, o e-mail da conta) */
  contato: string
}

export interface CadastroAberto {
  contexto: CadastroContexto
  /** o que fazer assim que a sessão abre (seguir, salvar, ligar); `false` = não deu */
  acao: (feito: CadastroFeito) => unknown
  /** o que fazer no fim, depois do onboarding (a pergunta abre o chat aqui) */
  depois?: () => unknown
  /** para onde o /login devolve quem prefere entrar por lá (Google, celular) */
  voltar: string
  id: number
}

const aberta = shallowRef<CadastroAberto | null>(null)
let seq = 0

export function useCadastroFolha() {
  function abrir(contexto: CadastroContexto, acao: CadastroAberto['acao'], voltar: string, depois?: () => unknown) {
    if (import.meta.server) return
    aberta.value = { contexto, acao, depois, voltar, id: ++seq }
    // a folha aberta por toque é a janela desta visita: recado e Converse não sobem por cima
    marcarJanela(window.sessionStorage, 'folha')
    eventoCadastro('cadastro_folha_aberta', { gesto: contexto.gesto })
  }
  function fechar() {
    aberta.value = null
  }
  return { aberta: readonly(aberta), abrir, fechar }
}

/** Evento no GA4: qual gesto abre a folha e qual vira conta. */
export function eventoCadastro(nome: string, params: Record<string, string | number | boolean>) {
  if (import.meta.server) return
  ;(window as any).gtag?.('event', nome, params)
  medirNaVercel(nome, params)
}

/* ————— o gesto do assunto, pelos botões das páginas de ferramenta —————
 *
 * C1Folha (07/12/2026): o "Criar conta grátis" das calculadoras, rankings,
 * setores, Tesouro e proventos não leva mais o visitante ao quiz da
 * assinatura; abre esta folha com o gesto do assunto da página. Quem já tem
 * conta segue para o destino de antes (`comConta`).
 *
 * O botão do fim da página não sabe a conta que a pessoa montou: quem sabe é
 * a calculadora (CalcSimSaves, que registra o 'guardar' enquanto está na tela).
 * Sem ninguém registrado, a folha abre com o que a conta grátis dá em geral.
 */
export type GestoDaPagina = 'guardar' | 'resumo' | 'carteira' | 'geral'

const registrados = new Map<GestoDaPagina, () => unknown>()

export function useGestoDaPagina() {
  const { isAuthenticated } = useAuthState()
  const folha = useCadastroFolha()
  const route = useRoute()
  const briefing = useBriefingPrefs()

  /** A calculadora diz como guardar a conta dela; devolve o "desregistrar". */
  function registrar(gesto: GestoDaPagina, fazer: () => unknown): () => void {
    registrados.set(gesto, fazer)
    return () => {
      if (registrados.get(gesto) === fazer) registrados.delete(gesto)
    }
  }

  /** O clique no botão: visitante vê a folha; quem tem conta vai para `comConta`. */
  async function pedir(gesto: GestoDaPagina, comConta?: string) {
    if (isAuthenticated.value) {
      if (comConta) await navigateTo(comConta)
      return
    }
    const fazer = registrados.get(gesto)
    if (fazer) {
      await fazer()
      return
    }
    const voltar = route.fullPath
    if (gesto === 'resumo') {
      // o resumo das 7h30 liga no canal em que a conta nasceu (WhatsApp ou e-mail)
      folha.abrir({ gesto: 'resumo' }, async (f) => {
        await briefing.save({ whatsapp: f.canal === 'whatsapp', email: f.canal !== 'whatsapp' })
        return true
      }, voltar)
      return
    }
    if (gesto === 'carteira') {
      folha.abrir({ gesto: 'carteira' }, () => true, '/carteira', () => navigateTo('/carteira'))
      return
    }
    folha.abrir({ gesto: 'geral' }, () => true, voltar)
  }

  return { registrar, pedir }
}
