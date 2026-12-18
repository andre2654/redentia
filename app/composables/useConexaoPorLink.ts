/**
 * A página /conectar/<token> (o link de conexão do WhatsApp, 08/12/2026): lê o link, abre o widget do
 * agregador com o token que veio nele, registra o item e trata a volta do banco. Sem sessão: tudo pelo
 * proxy público `/api/backend` (useApi().publicFetch), com o token do link no endereço.
 *
 * Os `usePluggyWidget`/`usePluggyConnect` do /conta pedem o connect token e registram com a sessão da
 * pessoa; aqui o token do widget vem no próprio link, então só o `abrirWidgetOpenFinance` (a Malvo ou a
 * Pluggy, conforme o `provider`) é reaproveitado.
 *
 * Tudo roda no cliente, depois de montar: o leitor de link do WhatsApp não gasta o link, e nada do link
 * vai ao HTML. Os textos e a leitura dos erros moram em utils/conexaoPorLink.ts (testados no node).
 */
import { abrirWidgetOpenFinance, prepararWidgetOpenFinance } from '~/utils/widget-open-finance'
import {
  CHAVES_DA_VOLTA, FRASE_INDISPONIVEL, FRASE_NAO_REGISTROU, caminhoDaConexaoPorLink, estadoDoErroDoLink, exemploDoLink,
  tokenDoLinkValido, voltaDoBanco, type EstadoDeDev, type EstadoDoLink, type LinkDeConexao, type ModoDoLink,
} from '~/utils/conexaoPorLink'

/** O token do widget vale ~30 min: passado isto, o toque pede um link novo ao backend antes de abrir. */
const TOKEN_DO_WIDGET_VALE_MS = 20 * 60 * 1000

export function useConexaoPorLink(token: Ref<string>, exemplo: { estado: EstadoDeDev } | null = null) {
  const { publicFetch } = useApi()
  const route = useRoute()
  const router = useRouter()

  const estado = ref<EstadoDoLink>('carregando')
  const link = ref<LinkDeConexao | null>(null)
  /** a frase dos estados de erro (a do backend, quando vem) */
  const frase = ref('')
  /** `widget`: o widget está aberto; `registrando`: o banco autorizou e o item está indo ao backend */
  const etapa = ref<'widget' | 'registrando'>('widget')
  /** o nome que o registro devolve (no `conectar` o link não sabe qual banco a pessoa escolheu) */
  const instituicaoFinal = ref<string | null>(null)
  const modo = computed<ModoDoLink>(() => link.value?.modo ?? 'conectar')

  let lidoEm = 0
  const controlador = new AbortController()
  let registrando = false
  let concluido = false
  // Apenas durações locais, sem o endereço da visita, item ou token.
  function medir(etapa: string, inicio: number) {
    performance.measure?.('aportou.conexao.' + etapa, { start: inicio })
  }
  onBeforeUnmount(() => controlador.abort())
  /** o item autorizado que não conseguiu ser registrado: o "Tentar de novo" manda de novo */
  let itemPendente: string | null = null

  function falhou(e: unknown, padrao = FRASE_INDISPONIVEL) {
    const r = estadoDoErroDoLink(e, padrao)
    estado.value = r.estado
    frase.value = r.frase
  }

  async function carregar(): Promise<boolean> {
    if (!tokenDoLinkValido(token.value)) { falhou({ status: 410 }); return false }
    try {
      const inicio = performance.now()
      const credencial = token.value
      const dados = await publicFetch<LinkDeConexao>(caminhoDaConexaoPorLink(credencial), { signal: controlador.signal, retry: 0 })
      if (credencial !== token.value || controlador.signal.aborted) return false
      medir('validar', inicio)
      link.value = dados
      lidoEm = Date.now()
      estado.value = 'pronto'
      return true
    } catch (e) {
      falhou(e)
      return false
    }
  }

  async function registrar(itemId: string) {
    if (registrando || concluido || controlador.signal.aborted) return
    registrando = true
    const inicio = performance.now()
    itemPendente = itemId
    estado.value = 'abrindo'
    etapa.value = 'registrando'
    try {
      const r = await publicFetch<{ ok: boolean; instituicao?: string | null }>(caminhoDaConexaoPorLink(token.value), {
        method: 'POST', signal: controlador.signal, retry: 0,
        body: { item_id: itemId, ...(link.value?.provider ? { provider: link.value.provider } : {}) },
      })
      concluido = true
      medir('confirmar', inicio)
      itemPendente = null
      instituicaoFinal.value = r?.instituicao ?? link.value?.instituicao ?? null
      estado.value = 'sucesso'
    } catch (e) {
      if (!controlador.signal.aborted) falhou(e, FRASE_NAO_REGISTROU)
    } finally { registrando = false }
  }

  function preparar() {
    if (!exemplo && estado.value === 'pronto' && link.value?.provider) prepararWidgetOpenFinance(link.value.provider)
  }

  async function abrir() {
    if (estado.value === 'abrindo') return
    if (exemplo) return simular()
    estado.value = 'abrindo'
    etapa.value = 'widget'
    // o token do widget venceu (a página ficou aberta): o backend dá outro, no mesmo link
    if (!link.value || Date.now() - lidoEm > TOKEN_DO_WIDGET_VALE_MS) {
      if (!(await carregar())) return
      estado.value = 'abrindo'
    }
    const l = link.value!
    const credencial = token.value
    const inicio = performance.now()
    guardar(l)
    try {
      await abrirWidgetOpenFinance({
        connectToken: l.accessToken,
        provider: l.provider,
        // a reconexão (só a Pluggy usa; o token da Malvo já vem preso ao item)
        updateItem: l.item_id ?? undefined,
        onSuccess: (item) => { if (credencial === token.value) return registrar(item.id) },
        // o erro do banco o widget mostra lá dentro e deixa tentar de novo: a página não encerra
        onError: () => {},
        // fechou sem concluir: volta ao começo, sem bronca
        onClose: () => { if (estado.value === 'abrindo' && etapa.value === 'widget') estado.value = 'pronto' },
      })
      medir('abrir', inicio)
    } catch {
      falhou(null)
    }
  }

  // O modo e o nome, guardados antes do widget: no celular a Malvo troca a aba pelo banco, e a volta
  // (?itemId=&status=) chega numa página nova. Só isto vai ao sessionStorage; o token do widget, não.
  const chave = () => `aportou:conectar:${token.value.slice(-24)}`
  function guardar(l: LinkDeConexao) {
    try { sessionStorage.setItem(chave(), JSON.stringify({ modo: l.modo, instituicao: l.instituicao })) } catch { /* modo privado */ }
  }
  function lerGuardado(): { modo: ModoDoLink; instituicao: string | null } | null {
    try {
      const g = JSON.parse(sessionStorage.getItem(chave()) ?? 'null') as { modo?: unknown; instituicao?: unknown } | null
      if (!g || (g.modo !== 'conectar' && g.modo !== 'reconectar')) return null
      return { modo: g.modo, instituicao: typeof g.instituicao === 'string' ? g.instituicao : null }
    } catch { return null }
  }

  function tentarDeNovo() {
    if (exemplo) { estado.value = 'pronto'; return }
    if (itemPendente) return void registrar(itemPendente)
    if (link.value) { estado.value = 'pronto'; return void abrir() }
    estado.value = 'carregando'
    void carregar()
  }

  /** No /dev/conectar o botão não abre nada: finge o banco e conclui. */
  let simulacao: ReturnType<typeof setTimeout> | undefined
  function simular() {
    estado.value = 'abrindo'
    etapa.value = 'widget'
    simulacao = setTimeout(() => {
      etapa.value = 'registrando'
      simulacao = setTimeout(() => { instituicaoFinal.value = link.value?.instituicao ?? 'Nubank'; estado.value = 'sucesso' }, 900)
    }, 1400)
  }
  onBeforeUnmount(() => clearTimeout(simulacao))

  function aplicarExemplo(e: EstadoDeDev) {
    link.value = exemploDoLink(e === 'reconectar' || e === 'abrindo' || e === 'sucesso' ? 'reconectar' : 'conectar')
    if (e === 'carregando') { estado.value = 'carregando'; return }
    if (e === 'pronto' || e === 'reconectar') { estado.value = 'pronto'; return }
    if (e === 'abrindo') { estado.value = 'abrindo'; etapa.value = 'widget'; return }
    if (e === 'sucesso') { instituicaoFinal.value = 'Nubank'; estado.value = 'sucesso'; return }
    if (e === 'indisponivel') {
      falhou({ status: 503, data: { code: 'open_finance_indisponivel', message: 'A conexão com os bancos está com problema do nosso lado, não no seu. Já fomos avisados. Tente de novo mais tarde.' } })
      return
    }
    falhou({ status: e === 'vencido' ? 410 : 403 })
  }

  // Registrado antes de qualquer await (o await mora dentro dele).
  onMounted(() => {
    if (exemplo) return aplicarExemplo(exemplo.estado)
    // A volta do banco (a Malvo devolve a pessoa a este endereço com ?itemId=&status=): lida uma vez e
    // tirada do endereço, para recarregar a página não registrar de novo.
    const inicio = performance.now()
    const volta = voltaDoBanco(route.query)
    if (volta) {
      const query = { ...route.query }
      for (const k of CHAVES_DA_VOLTA) delete query[k]
      void router.replace({ query }).then(() => medir('retorno', inicio))
    }
    if (volta?.tipo === 'concluir') {
      // o banco já autorizou: só registra. O modo e o nome guardados antes de sair (sessionStorage) dizem
      // "voltou" ou "está conectado"; sem eles, o registro devolve o nome.
      const guardado = lerGuardado()
      if (guardado) link.value = { modo: guardado.modo, instituicao: guardado.instituicao, logo: null, primeiro_nome: null, accessToken: '', provider: null, item_id: null }
      void registrar(volta.itemId)
      return
    }
    void carregar().then((ok) => {
      if (ok && volta?.tipo === 'erro') { estado.value = 'indisponivel'; frase.value = volta.frase }
    })
  })

  return { estado, link, frase, etapa, modo, instituicaoFinal, preparar, abrir, tentarDeNovo }
}
