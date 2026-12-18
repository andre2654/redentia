/**
 * O leque de 5 anos da carteira (GET /me/carteira/futuro, 31/10/2026). Só no
 * client e depois do mount: o motor roda 2.000 caminhos e não pode segurar o
 * SSR da página. Enquanto isso a seção mostra o esqueleto na forma do leque.
 *
 * `caminhos` são os 2.000 caminhos já decodificados (caminhosDoLeque), uma vez
 * só; null quando a resposta não os traz ou não fecha, e aí o leque cai nas
 * faixas. Decodificados, os arrays crus saem de `dados` (~1 MB a menos).
 *
 * Estados:
 *  - 'carregando' → esqueleto
 *  - 'pronto'     → vm + dados
 *  - 'vazio'      → sem posições (a seção some; a página já é o convite)
 *  - 'fora'       → `sem_posicoes_simulaveis`: tudo o que a pessoa tem fica
 *                   fora do motor (cripto, COE, renda fixa sem indexador) —
 *                   frase calma dizendo o quê
 *  - 'erro'       → 503 `engine_unavailable` ou rede: frase + "Tentar de novo"
 *  - 'invalida'   → 422 `invalid_portfolio`: frase calma, sem botão (repetir
 *                   não muda a resposta)
 *  - 'bloqueado'  → 402 assinatura_necessaria (o gate do servidor; a página cuida)
 *
 * A página compartilha o resumo por proverCarteiraFuturo. O modal e o leque
 * da tela antiga pedem os caminhos da mesma execução ao abrir.
 */
import type { FuturoDadosApi } from '~/types/assinatura'
import { erroDeAssinatura, statusHttpDoErro } from '~/utils/assinatura'
import { marcaNaResposta } from '~/utils/carteiraVisao'
import { marcaNoTexto } from '~/utils/marcaNoTexto'
import { caminhosDoLeque, listaDeFora, montarFuturo, type CaminhosDoLeque, type FuturoComCaminhos, type FuturoVM } from '~/utils/futuro'

export type EstadoDoFuturo = 'carregando' | 'pronto' | 'vazio' | 'fora' | 'erro' | 'invalida' | 'bloqueado'

type FuturoDaCarteira = ReturnType<typeof criarCarteiraFuturo>
const CHAVE_DO_FUTURO: InjectionKey<FuturoDaCarteira> = Symbol('carteira:futuro')

/** A página pede o futuro uma vez e o divide com quem está abaixo dela. */
export function proverCarteiraFuturo(): FuturoDaCarteira {
  const f = criarCarteiraFuturo()
  provide(CHAVE_DO_FUTURO, f)
  return f
}
/** O futuro que a página proveu; null fora dela (a tela antiga, o mock do dev). */
export function useCarteiraFuturoDaPagina(): FuturoDaCarteira | null {
  return inject(CHAVE_DO_FUTURO, null)
}
/** O futuro da página, quando ela o proveu; senão, um pedido próprio. */
export function useCarteiraFuturo(): FuturoDaCarteira {
  return inject(CHAVE_DO_FUTURO, null) ?? criarCarteiraFuturo()
}

function criarCarteiraFuturo() {
  const { token } = useAuthState()
  const estado = ref<EstadoDoFuturo>('carregando')
  const dados = shallowRef<FuturoDadosApi | null>(null)
  const vm = shallowRef<FuturoVM | null>(null)
  const caminhos = shallowRef<CaminhosDoLeque | null>(null)
  /** 'BTC (cripto) e COE XP (COE)' — no estado 'fora' */
  const fora = ref<string | null>(null)

  let geracao = 0
  let versao: string | undefined
  let pendente = false
  let precisaDetalhe = false
  const headers = () => ({ Accept: 'application/json', Authorization: `Bearer ${token.value}` })

  // O modal só acrescenta trajetórias da mesma execução. Se o preço mudou,
  // continua com as faixas válidas do resumo (o fallback do gráfico).
  async function detalhar() {
    precisaDetalhe = true
    if (!versao || pendente || caminhos.value || !token.value) return
    const atual = geracao
    const sessao = token.value
    pendente = true
    try {
      const r = await carteiraFetchFuturo('/api/backend', headers(), versao)
      if (atual !== geracao || sessao !== token.value || r.versao !== versao) return
      caminhos.value = caminhosDoLeque(r.data as FuturoComCaminhos)
    } catch { /* permanecem os percentis do mesmo cálculo */ }
    finally { if (atual === geracao) pendente = false }
  }

  async function carregar() {
    const atual = ++geracao
    const sessao = token.value
    versao = undefined
    pendente = false
    caminhos.value = null
    estado.value = 'carregando'
    try {
      if (!sessao) throw new Error('Sem sessão')
      const bruto = await carteiraFetchFuturo('/api/backend', headers())
      if (atual !== geracao || sessao !== token.value) return
      // O backend anterior pode devolver os caminhos mesmo para o resumo.
      // Não recorra por 122 mil números só para adaptar textos à marca.
      const { paths_data, ...resto } = (bruto.data ?? {}) as FuturoComCaminhos
      const r = marcaNaResposta({ ...bruto, data: bruto.data ? resto : null }, marcaNoTexto)
      if (!r?.data) {
        if (r?.reason === 'sem_posicoes_simulaveis') {
          fora.value = listaDeFora(r.excluded)
          estado.value = 'fora'
          return
        }
        estado.value = 'vazio'
        return
      }
      const montado = montarFuturo(r.data)
      if (!montado) {
        estado.value = 'invalida'
        return
      }
      versao = bruto.versao
      if (paths_data) caminhos.value = caminhosDoLeque({ ...r.data, paths_data })
      dados.value = r.data
      vm.value = montado
      estado.value = 'pronto'
      if (precisaDetalhe) void detalhar()
    } catch (err) {
      if (atual !== geracao || sessao !== token.value) return
      if (erroDeAssinatura(err)) estado.value = 'bloqueado'
      else if (statusHttpDoErro(err) === 422) estado.value = 'invalida'
      else estado.value = 'erro'
    }
  }

  onMounted(carregar)
  onBeforeUnmount(() => { geracao++ })

  return { estado, dados, vm, caminhos, fora, carregar, detalhar }
}
