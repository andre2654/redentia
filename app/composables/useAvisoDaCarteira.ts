/**
 * O aviso urgente do motor da carteira (12/11/2026): a consulta que o selo da
 * home ("Tudo normal" / "Pede atenção") e a régua do topo ("Sua carteira
 * +0,11% · pede atenção") dividem. Até aqui morava dentro do HomeAgoraFrase.
 *
 * A pergunta é a mesma da /carteira: GET /me/carteira/visao, e o aviso conta se
 * o `avisos.urgente` está entre os `itens` (11/11/2026, "O AVISO DO MOTOR").
 * Só no cliente, depois de montar, e sem segurar a primeira pintura: a borda
 * cacheia o HTML, e nada da carteira entra nele.
 *
 * Uma consulta só: o resultado fica em useState (a home e a régua leem o mesmo
 * booleano) e a resposta vale 5 minutos para a mesma sessão; quem chega
 * enquanto ela está a caminho espera a mesma promessa. Sem resposta (a visão
 * desligada para a pessoa, rede, 5xx), o aviso fica como estava: quem lê segue
 * com o selo do dia. O token nunca vai para o useState (regra da casa: nada da
 * sessão no payload); a chave da sessão fica só na memória do navegador.
 *
 * SEM DISPUTAR COM A PÁGINA (12/11/2026, "demora muito para abrir gráficos"):
 * a resposta pesa ~124 KB e leva segundos, e a régua pedia a cada carga de
 * página, na frente dos pedidos da página do ativo. Agora:
 *  - a régua pede ADIADO (`consultar({ adiado: true })`): só depois do
 *    page:finish, com o navegador ocioso e um pequeno atraso, e nunca com a
 *    janelinha de um ativo aberta ou o maximizar na tela (quem abre um ativo
 *    espera a página dele, não o vigia); até a resposta, a régua mostra o selo
 *    do dia, que vem do /portfolio/today;
 *  - a home pede NA HORA, como antes (lá o aviso é o assunto da tela);
 *  - a resposta fica no sessionStorage por 5 minutos (utils/avisoGuardado.ts:
 *    a chave leva um hash curto do token, nunca o token), e uma página nova
 *    ou um recarregamento leem dali em vez de pedir de novo.
 */
import type { Aviso } from '~/types/carteiraVisao'
import { VALIDADE_DO_AVISO_MS, esquecerAvisosGuardados, guardaDaAba, guardarAviso, lerAvisoGuardado } from '~/utils/avisoGuardado'
import { esperarOcioso } from '~/utils/quandoOcioso'

/** depois da página pronta e ociosa, o respiro antes de pedir */
const ATRASO_ADIADO_MS = 2000
let emVoo: Promise<void> | null = null
/** a consulta adiada que espera a página (uma só por sessão) */
let agendada: { token: string; p: Promise<void> } | null = null
/** de quem e quando foi a última resposta (só no cliente) */
let respondidoPara: string | null = null
let respondidoEm = 0

/** a janelinha de um ativo aberta ou a capa do maximizar na tela: quem abre um ativo espera a página dele */
function abrindoUmAtivo(): boolean {
  const h = document.documentElement.classList
  return h.contains('nu-espiar-aberto') || h.contains('nu-maximizando')
}

type ResumoAviso = Pick<Aviso, 'id'> & Partial<Pick<Aviso, 'titulo' | 'curto' | 'texto' | 'prazo' | 'gravidade' | 'confianca' | 'ressalva' | 'acoes'>>
export interface AvisoDoInicio extends Omit<ResumoAviso, 'acoes' | 'curto'> {
  titulo: string
  urgente: boolean
  pergunta?: string
}

export function useAvisoDaCarteira() {
  const { token } = useAuthState()
  /** o aviso urgente do motor existe e está na lista do dia */
  const urgente = useState<boolean>('carteira:aviso-urgente', () => false)
  /** os avisos do dia, o urgente primeiro, para o Início listar (24/11); null antes da resposta ou sem a visão liberada.
   *  Só na memória da aba: o texto do aviso fala do dinheiro da pessoa e não vai para o sessionStorage. */
  const itens = useState<AvisoDoInicio[] | null>('carteira:aviso-itens', () => null)
  /** quantas coisas o motor conferiu hoje (o `olhados` da visão): o Início diz isso quando nada pede atenção */
  const olhados = useState<number | null>('carteira:aviso-olhados', () => null)
  /** a consulta já voltou (com resposta ou sem) para esta sessão */
  const consultado = useState<boolean>('carteira:aviso-consultado', () => false)

  function vale(t: string) {
    return respondidoPara === t && Date.now() - respondidoEm < VALIDADE_DO_AVISO_MS
  }

  /** a resposta guardada na aba (de outra página ou de antes do recarregamento), se ainda vale */
  function daAba(t: string): boolean {
    const g = lerAvisoGuardado(guardaDaAba(), t)
    if (!g) return false
    urgente.value = g.urgente
    consultado.value = true
    respondidoPara = t
    respondidoEm = g.em
    return true
  }

  function aproveitar(avisos: { urgente?: string | null; itens?: ResumoAviso[]; olhados?: unknown[] }) {
    const t = token.value
    if (!t || !import.meta.client) return
    consultado.value = true
    const id = avisos?.urgente
    urgente.value = !!id && !!avisos?.itens?.some((a) => a.id === id)
    const lista = (avisos?.itens ?? []).filter((a) => a.titulo || a.curto).map((a) => ({
      id: a.id, urgente: a.id === id, titulo: (a.titulo || a.curto)!, texto: a.texto, prazo: a.prazo,
      gravidade: a.gravidade, confianca: a.confianca, ressalva: a.ressalva,
      pergunta: a.acoes?.find(acao => acao.tipo === 'perguntar')?.alvo,
    }))
    itens.value = [...lista.filter((a) => a.id === id), ...lista.filter((a) => a.id !== id)]
    olhados.value = Array.isArray(avisos?.olhados) ? avisos.olhados.length : null
    respondidoPara = t
    respondidoEm = Date.now()
    guardarAviso(guardaDaAba(), t, urgente.value, respondidoEm)
  }

  async function buscar(t: string) {
    try {
      const v = await $fetch<{ avisos?: { urgente?: string | null; itens?: ResumoAviso[]; olhados?: unknown[] } }>('/api/backend/me/carteira/visao?parte=avisos', {
        headers: { Accept: 'application/json', Authorization: `Bearer ${t}` },
      })
      if (token.value !== t) return
      if (v.avisos) aproveitar(v.avisos)
    } catch { /* sem resposta: o selo segue com o dia */ }
    finally {
      if (token.value === t) consultado.value = true
    }
  }

  function pedir(t: string): Promise<void> {
    if (emVoo) return emVoo
    const atual = buscar(t).finally(() => { if (atual === emVoo) emVoo = null })
    emVoo = atual
    return emVoo
  }

  /**
   * Pergunta ao motor, uma vez por sessão a cada 5 minutos. Só no cliente.
   * `adiado`: só quando a página já carregou e o navegador está ocioso (a régua).
   */
  function consultar(opcoes: { adiado?: boolean; /** o Início quer a lista: a resposta guardada na aba só tem o selo, então busca de novo */ comItens?: boolean } = {}): Promise<void> {
    if (!import.meta.client) return Promise.resolve()
    const t = token.value
    if (!t) return Promise.resolve()
    const faltaLista = !!opcoes.comItens && itens.value === null
    if (!faltaLista && (vale(t) || daAba(t))) return Promise.resolve()
    if (emVoo) return emVoo
    if (!opcoes.adiado) return pedir(t)
    if (agendada?.token === t) return agendada.p
    const minha = {
      token: t,
      p: esperarOcioso({ atraso: ATRASO_ADIADO_MS, ocupado: abrindoUmAtivo, cancelado: () => token.value !== t })
        .then((pode) => {
          // enquanto esperava: a sessão trocou, ou a home já perguntou
          if (!pode || token.value !== t || vale(t) || daAba(t)) return
          return pedir(t)
        })
        .finally(() => { if (agendada === minha) agendada = null }),
    }
    agendada = minha
    return minha.p
  }

  /**
   * A sessão trocou ou saiu: o aviso de outra pessoa não fica na tela. Com
   * `saiu` (o logout), sai da aba também. A sessão que só chega depois da
   * hidratação (o HIT da borda) não apaga a aba: a chave é da conta, e a
   * resposta guardada é dela.
   */
  function esquecer(opcoes: { saiu?: boolean } = {}) {
    urgente.value = false
    itens.value = null
    olhados.value = null
    emVoo = null
    consultado.value = false
    respondidoPara = null
    respondidoEm = 0
    agendada = null
    if (import.meta.client && opcoes.saiu) esquecerAvisosGuardados(guardaDaAba())
  }

  return { urgente, consultado, consultar, esquecer, itens, olhados, aproveitar }
}
