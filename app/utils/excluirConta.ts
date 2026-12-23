/**
 * Excluir a própria conta pelo site (23/12/2026), o mesmo que o aplicativo de iPhone já fazia. A página
 * pública /excluir-conta explica o caminho; a exclusão em si é o bloco no fim da Segurança, em /conta.
 *
 * Aqui mora a regra, sem Nuxt: a palavra que confirma, o aviso de cada resposta do DELETE /auth/me, o que
 * some do navegador e a ordem do que vem depois do 200. O ContaExcluir só liga a regra à tela
 * (tests/excluir-conta.test.ts).
 */
import type { EntitlementsApi } from '~/types/assinatura'
import { statusHttpDoErro, type Caixa } from './assinatura.ts'
import { CONSENT_STORAGE_KEY } from './consent.ts'
import { EMAIL_SUPORTE } from './json-ld.ts'

/** A tela que confirma a exclusão. */
export const CONTA_EXCLUIDA = '/conta-excluida'
/** O /login devolve ao bloco quem ainda não entrou, com a âncora, e manda direto quem já entrou. */
export const ENTRAR_PARA_EXCLUIR = `/login?redirect=${encodeURIComponent('/conta#excluir-conta')}`
const escreverPara = (assunto: string) => `mailto:${EMAIL_SUPORTE}?subject=${encodeURIComponent(assunto)}`
export const ESCREVER_PARA_EXCLUIR = escreverPara('Excluir a conta')
export const ESCREVER_PARA_DEVOLUCAO = escreverPara('Devolução do valor pago')

/**
 * O que a API apaga junto com o cadastro. A confirmação em /conta e a página pública leem a mesma lista.
 * A carteira aparece pelo que sai dela, porque o histórico do valor não sai: os dois lugares dizem que ele fica
 * (`cxc__fica` e a seção "O que não sai junto"), e as duas linhas somem quando a API passar a apagá-lo.
 */
export const APAGADO_COM_A_CONTA = [
  'A lista de ativos e movimentações da carteira',
  'As conexões com os bancos',
  'As suas simulações',
  'Os ativos e as teses que você segue',
  'Os seus avisos',
  'A chave da sua IA',
] as const

/** Pede a palavra, não a caixa nem o espaço que o teclado do celular põe no fim. */
export function palavraConfere(digitado: string): boolean {
  return digitado.trim().toLocaleUpperCase('pt-BR') === 'EXCLUIR'
}

/** Os estados em que a API encerra a assinatura junto com a conta. */
const ASSINATURA_VIVA = ['trialing', 'active', 'past_due', 'incomplete']

/** A frase da assinatura; null quando não há o que encerrar. Sem a leitura do plano, a frase é condicional. */
export function linhaDaAssinaturaAoExcluir(ent: EntitlementsApi | null): string | null {
  if (!ent) return 'Se você tem assinatura, ela é encerrada na hora.'
  return ASSINATURA_VIVA.includes(ent.subscription?.status ?? '')
    ? 'A sua assinatura é encerrada na hora, sem esperar o fim do período.'
    : null
}

/**
 * A devolução que os Termos de Uso dão a quem cancela em até 7 dias (VI, Cancelamento pelo Usuário). Ela é pedida por
 * e-mail, então quem tem direito precisa saber antes de excluir. Quem mostra a frase fecha com o e-mail do suporte.
 */
export const DEVOLUCAO_AO_EXCLUIR = 'Se você assinou, renovou ou mudou de plano nos últimos 7 dias, tem direito à devolução do valor pago. Ela não é automática: escreva para'

/** Só a assinatura ativa pode ter um pagamento recente. Sem a leitura do plano a frase aparece: ela já é condicional. */
export function podeTerDevolucao(ent: EntitlementsApi | null): boolean {
  return !ent || ent.subscription?.status === 'active'
}

/* ————— as respostas ————— */

export type FalhaDaExclusao = 'suporte' | 'sessao' | 'talvez' | 'rede' | 'tente'

/**
 * 409: conta que outras pessoas usam, só pelo suporte. 503 e o resto: a API respondeu que não deu.
 * Sem status, 502, 504 e 52x: ninguém respondeu, e a exclusão pode ter seguido do outro lado. Por isso um
 * 401 que venha depois de um pedido sem resposta não é "sessão vencida": a conta pode já ter saído, e
 * entrar de novo abriria outra.
 */
export function falhaDaExclusao(status: number | undefined, jaFicouSemResposta: boolean): FalhaDaExclusao {
  if (status === 409) return 'suporte'
  if (status === 401) return jaFicouSemResposta ? 'talvez' : 'sessao'
  if (!status || status === 502 || status === 504 || status >= 520) return 'rede'
  return 'tente'
}

/**
 * O que a pessoa lê. `saida` é o que vem junto: o e-mail do suporte, que fecha a frase, ou o botão de
 * entrar de novo. Nenhum aviso diz que ficou tudo como estava: um 503 pode chegar no meio do caminho.
 */
export const AVISOS_DA_EXCLUSAO: Record<FalhaDaExclusao, { texto: string; saida?: 'suporte' | 'entrar' }> = {
  suporte: { texto: 'Esta conta é excluída pelo suporte. Escreva para', saida: 'suporte' },
  sessao: { texto: 'Sua sessão venceu. Entre de novo para excluir a conta.', saida: 'entrar' },
  talvez: { texto: 'O pedido anterior ficou sem resposta e a sua sessão terminou: a conta pode já ter sido excluída. Para confirmar, escreva para', saida: 'suporte' },
  rede: { texto: 'A resposta não chegou. Confira a sua internet e tente de novo.' },
  tente: { texto: 'Não deu para excluir a conta agora. Tente de novo em instantes.' },
}

/* ————— o navegador ————— */

/**
 * Tira do navegador o que o site guardou sobre a pessoa. Fica só a escolha dos cookies, que é do aparelho:
 * sem ela, o aviso voltaria. Cada armazenamento chega como função porque só o acesso a ele já pode lançar
 * (navegador que bloqueia), e um que falha não impede o outro.
 */
export function limparNavegador(...armazens: Array<() => Pick<Storage, 'length' | 'key' | 'removeItem'>>): void {
  for (const abrirArmazem of armazens) {
    try {
      const armazem = abrirArmazem()
      // a lista antes de apagar: cada chave que sai muda o índice das outras
      const chaves = Array.from({ length: armazem.length }, (_, i) => armazem.key(i))
      for (const chave of chaves) if (chave !== null && chave !== CONSENT_STORAGE_KEY) armazem.removeItem(chave)
    }
    catch { /* bloqueado: não há o que limpar */ }
  }
}

/* ————— o controle ————— */

export interface DepsDaExclusao {
  estado: {
    aberto: Caixa<boolean>
    palavra: Caixa<string>
    enviando: Caixa<boolean>
    falha: Caixa<FalhaDaExclusao | null>
  }
  /** o DELETE /auth/me; quando não dá certo, joga o erro do $fetch */
  pedir: () => Promise<unknown>
  limpar: () => void
  encerrarSessao: () => void
  irPara: (caminho: string) => unknown
}

export function criarControleExclusao({ estado, pedir, limpar, encerrarSessao, irPara }: DepsDaExclusao) {
  let jaFicouSemResposta = false

  /** A limpeza que falha não segura o que vem depois. */
  function limparSemParar() {
    try { limpar() }
    catch { /* segue */ }
  }

  function abrir() { estado.aberto.value = true }

  function voltar() {
    if (estado.enviando.value) return
    estado.aberto.value = false
    estado.palavra.value = ''
    estado.falha.value = null
  }

  async function confirmar() {
    if (estado.enviando.value || !palavraConfere(estado.palavra.value)) return
    estado.enviando.value = true
    estado.falha.value = null
    try { await pedir() }
    catch (erro) {
      const falha = falhaDaExclusao(statusHttpDoErro(erro), jaFicouSemResposta)
      if (falha === 'rede') jaFicouSemResposta = true
      // A conta pode já ter saído: o que é dela sai do navegador. A sessão não termina aqui, porque o fim dela
      // recarrega a página (plugins/sessao-trocou) e levaria o aviso junto.
      if (falha === 'talvez') limparSemParar()
      estado.falha.value = falha
      estado.enviando.value = false
      return
    }
    // A conta já não existe, e o botão segue travado até a página sair.
    limparSemParar()
    encerrarSessao()
    await irPara(CONTA_EXCLUIDA)
  }

  return { abrir, voltar, confirmar }
}
