<script setup lang="ts">
import { BUSCA_TIPOS, type BuscaGrupo, type BuscaItem, type BuscaType } from '~/composables/useBuscaIndex'
import type { IconeDaBusca } from '~/utils/buscaPaginas'

usePageSeo({
  title: 'Busca',
  description: 'Busque ações, FIIs, BDRs, ETFs, cripto, Tesouro Direto, calculadoras, teses e guias da Aportou.',
  robots: 'noindex, follow',
})

const route = useRoute()
const router = useRouter()
const { isAuthenticated } = useAuthState()
const painel = useChatPainel()
const index = useBuscaIndex()
const recentes = useBuscaRecentes()
const linkDeChat = acaoDoLinkDeChat(route.query, route.fullPath, isAuthenticated.value)
const q = ref(typeof route.query.q === 'string' && linkDeChat.tipo === 'nenhuma' ? route.query.q : '')
// A tecla pinta primeiro; a lista é recalculada no quadro seguinte (INP). Enter usa a consulta em dia.
const { consulta, emDia: consultaEmDia, parar: pararConsulta } = useConsultaAdiada(q)
const texto = computed(() => consulta.value.trim())
const campo = ref<{ focus: () => void }>()
const corpo = ref<HTMLElement>()
const tipo = ref<BuscaType>(BUSCA_TIPOS.find(t => t.key === route.query.tipo)?.key ?? 'todos')
const filtro = computed(() => BUSCA_TIPOS.find(t => t.key === tipo.value)?.label)
const inicio = computed(() => !texto.value && tipo.value === 'todos')
// Só a última lista expandida permanece em memória, sem gravar consultas no navegador.
const anterior = useState<{ rota: string; limites: Record<string, number> } | null>('nu:busca:expansao', () => null)
const limites = ref<Record<string, number>>(anterior.value?.rota === route.fullPath ? anterior.value.limites : {})
const resultado = computed(() => index.search(texto.value, tipo.value, limites.value))
const porTipo = computed(() => index.browse(tipo.value))
const fontes = computed(() => index.fontes(tipo.value, !!texto.value))
const problemas = computed(() => {
  const falhas = fontes.value.falhas
  if (!falhas.length) return ''
  const nomes = new Intl.ListFormat('pt-BR').format(falhas)
  return 'Não foi possível consultar ' + nomes + '.'
})
const grupos = computed<BuscaGrupo[]>(() => {
  if (texto.value) return resultado.value.grupos
  if (!inicio.value) return porTipo.value.itens.length ? [{ id: 'tipo', titulo: '', itens: porTipo.value.itens }] : []
  const rec = recentes.lista.value.filter(r => isAuthenticated.value || r.href !== '/simulacao').map(index.aoVivo)
  const lista: BuscaGrupo[] = rec.length ? [{ id: 'recentes', titulo: 'Recentes', itens: rec }] : []
  for (const g of index.maiores(6 + rec.length).grupos) {
    const itens = g.itens.filter(it => !rec.some(r => r.href === it.href)).slice(0, 6)
    if (itens.length) lista.push({ ...g, itens })
  }
  return lista
})
const itens = computed(() => grupos.value.flatMap(g => g.itens))
const esqueletos = computed(() => {
  if (!fontes.value.carregando) return 0
  if (!itens.value.length) return 4
  // Reserva espaço para a ação quando o guia sobre ela já apareceu.
  if (fontes.value.bolsaPendente && /^[a-z][a-z0-9]{2,5}$/i.test(texto.value)) return 1
  return 0
})
const vazio = computed(() => !itens.value.length && !fontes.value.carregando && !problemas.value)
const emTodos = computed(() => vazio.value && texto.value && tipo.value !== 'todos' ? index.search(texto.value).total : 0)
const sugestoes = computed(() => vazio.value && texto.value && !emTodos.value ? index.parecidos(texto.value, tipo.value) : [])
const pergunta = computed(() => texto.value ? { texto: texto.value, logado: isAuthenticated.value } : null)
const totalNav = computed(() => itens.value.length + Number(!!pergunta.value))
const estado = computed(() => {
  if (fontes.value.carregando) return 'Carregando resultados'
  if (problemas.value) return problemas.value
  if (vazio.value) return 'Nenhum resultado'
  const n = texto.value ? resultado.value.total : inicio.value ? itens.value.length : porTipo.value.total
  return n === 1 ? '1 resultado' : n + ' resultados'
})

type Atalho = { titulo: string; icone: IconeDaBusca; href: string }
const explorar: Atalho[] = [
  { titulo: 'Calculadoras', icone: 'calc', href: '/calculadoras' },
  { titulo: 'Rankings da B3', icone: 'ranking', href: '/rankings' },
  { titulo: 'Setores', icone: 'setor', href: '/setor' },
  { titulo: 'Teses', icone: 'tese', href: '/teses' },
  { titulo: 'Tesouro Direto', icone: 'tesouro', href: '/tesouro' },
  { titulo: 'Notícias', icone: 'noticia', href: '/noticias' },
]
const foco = computed(() => {
  if (!texto.value) return
  const grupo = grupos.value.find(g => g.id === 'ativos')
  const item = grupo?.itens[0]
  if (!item?.ticker || !['STOCK', 'REIT'].includes(item.classe ?? '')) return
  if (item.ticker === texto.value.toUpperCase()) return item
  if (grupo?.total === 1 && grupo === grupos.value[0] && texto.value.length >= 3) return item
})
const atalhos = computed<Atalho[]>(() => {
  const t = foco.value?.ticker
  if (!t) {
    const saida = !inicio.value && !texto.value ? porTipo.value.maisHref : null
    return explorar.filter(a => a.href !== saida && !itens.value.some(it => it.href === a.href))
  }
  const codigo = encodeURIComponent(t)
  const primeira: Atalho = foco.value?.classe === 'REIT'
    ? { titulo: 'Histórico de rendimentos', icone: 'calendario', href: '/dividendos/' + codigo }
    : { titulo: 'Preço teto', icone: 'calc', href: '/calculadora/preco-teto/' + codigo }
  return [
    primeira,
    { titulo: 'Dividend yield', icone: 'dy', href: '/calculadora/dividend-yield?ticker=' + codigo },
    { titulo: 'Simular investimento', icone: 'acoes', href: '/calculadora/acoes?tickers=' + codigo },
  ]
})

// Mantém o destino pelo id se uma resposta tardia inserir linhas antes dele.
// A pergunta só é selecionada de propósito. Enter sem resultado não envia texto.
const selecao = ref<string | null>(null)
const ativo = computed(() => {
  if (selecao.value === 'chat' && pergunta.value) return itens.value.length
  const i = selecao.value ? itens.value.findIndex(it => it.id === selecao.value) : -1
  if (i >= 0) return i
  if (!texto.value || !itens.value.length) return -1
  if (fontes.value.carregando && itens.value[0]?.ticker !== texto.value.toUpperCase()) return -1
  return 0
})
function marcar(i: number) {
  selecao.value = itens.value[i]?.id ?? (pergunta.value && i === itens.value.length ? 'chat' : null)
}
function mostrarInicio() {
  const topo = corpo.value?.getBoundingClientRect().top
  const recuo = corpo.value && parseFloat(getComputedStyle(corpo.value).scrollMarginTop)
  if (topo != null && recuo && topo < recuo - 1) {
    window.scrollBy({ top: topo - recuo + 8, behavior: 'instant' })
  }
}

let timer: ReturnType<typeof setTimeout> | undefined
function sincronizar() {
  clearTimeout(timer)
  const query = { ...route.query }
  if (q.value.trim()) query.q = q.value
  else delete query.q
  if (tipo.value === 'todos') delete query.tipo
  else query.tipo = tipo.value
  return router.replace({ query })
}
// Até a primeira lista montada ou um estado final. Não gravar o texto pesquisado.
let digitacao: number | undefined
watch([texto, itens, () => fontes.value.carregando], () => {
  if (digitacao == null || (!itens.value.length && fontes.value.carregando)) return
  performance.clearMeasures('aportou.busca.resultado')
  performance.measure('aportou.busca.resultado', { start: digitacao })
  digitacao = undefined
}, { flush: 'post' })
watch([q, tipo], () => {
  // q, não texto: texto acompanha a consulta, que só muda no quadro seguinte
  digitacao = q.value.trim() ? performance.now() : undefined
  selecao.value = null
  limites.value = {}
  clearTimeout(timer)
  timer = setTimeout(sincronizar, 180)
  nextTick(mostrarInicio)
}, { flush: 'sync' })
function setTipo(t: BuscaType) {
  if (t === tipo.value) return
  index.resetBrowse()
  tipo.value = t
  index.ensureType(t)
}
function corrigir(valor: string) {
  q.value = valor
  campo.value?.focus()
}
async function abrir(item: BuscaItem | { href: string }, evento?: MouseEvent) {
  if (evento && (evento.ctrlKey || evento.metaKey || evento.altKey || evento.shiftKey || evento.button !== 0)) return
  evento?.preventDefault()
  if ('id' in item) recentes.lembrar(item)
  // Até um Enter antes do debounce precisa voltar para a mesma consulta.
  await sincronizar()
  await navigateTo(item.href)
}
function perguntar() {
  if (texto.value) painel.perguntar(texto.value)
}
function limparRecentes() {
  recentes.limpar()
  selecao.value = null
  campo.value?.focus()
}
function mais(g: BuscaGrupo) {
  limites.value[g.id] = g.itens.length + 20
  const fim = g.itens.at(-1)
  const i = itens.value.findIndex(it => it.id === fim?.id) + 1
  nextTick(() => document.getElementById('busca-op-' + i)?.focus({ preventScroll: true }))
}
function onTecla(e: KeyboardEvent) {
  if (e.isComposing) return
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    marcar(proximoIndice(ativo.value, totalNav.value, e.key === 'ArrowDown' ? 1 : -1))
    nextTick(() => document.getElementById('busca-op-' + ativo.value)?.scrollIntoView({ block: 'nearest', behavior: 'instant' }))
  } else if (e.key === 'Enter') {
    e.preventDefault()
    if (e.repeat) return
    consultaEmDia()
    const item = itens.value[ativo.value]
    if (item) void abrir(item)
    else if (selecao.value === 'chat') perguntar()
    else if (emTodos.value) setTipo('todos')
  } else if (e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    if (q.value) q.value = ''
    else (e.target as HTMLElement).blur()
  }
}
function onTeclaGlobal(e: KeyboardEvent) {
  if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || painel.aberto.value) return
  if (document.querySelector('[aria-modal="true"], dialog[open]') || document.activeElement?.closest('input,textarea,[contenteditable="true"]')) return
  if (e.key === '/') {
    e.preventDefault()
    mostrarInicio()
    campo.value?.focus()
  } else if (e.key === 'Escape' && q.value) corrigir('')
}
onMounted(() => {
  window.addEventListener('keydown', onTeclaGlobal)
  index.ensureUniverse()
  recentes.carregar()
  if (linkDeChat.tipo === 'abrir') {
    painel.abrir(linkDeChat.pergunta || undefined)
    void router.replace({ query: linkDeChat.query })
  } else if (!texto.value && inicio.value && matchMedia('(min-width: 761px) and (pointer: fine)').matches) {
    campo.value?.focus()
  }
})
onBeforeRouteLeave((_, from) => {
  clearTimeout(timer)
  anterior.value = Object.keys(limites.value).length ? { rota: from.fullPath, limites: limites.value } : null
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onTeclaGlobal)
  clearTimeout(timer)
  pararConsulta()
})
if (linkDeChat.tipo === 'login') await navigateTo(linkDeChat.para, { replace: true })
</script>

<template>
  <div class="bp">
    <BuscaCampo
      ref="campo" v-model="q" :tipo="tipo" :ativo-id="ativo >= 0 ? 'busca-op-' + ativo : null"
      :com-lista="totalNav > 0" @update:tipo="setTipo" @tecla="onTecla"
    />
    <div ref="corpo" class="bp__corpo">
      <section aria-label="Resultados">
        <p class="nu-sr" role="status">{{ estado }}</p>
        <div v-if="!texto && !inicio" class="bp__cab">
          <h2>{{ porTipo.titulo }} <small v-if="porTipo.total > 1">{{ porTipo.total }}</small></h2>
          <a v-if="porTipo.maisHref" :href="porTipo.maisHref" @click="abrir({ href: porTipo.maisHref }, $event)">{{ porTipo.maisRotulo }} →</a>
        </div>

        <div v-if="vazio" class="bp__vazio">
          <template v-if="emTodos">
            <h2>Nenhum resultado em {{ filtro }}</h2>
            <button type="button" @click="setTipo('todos')">
              Ver {{ emTodos === 1 ? '1 resultado' : emTodos + ' resultados' }} sem o filtro →
            </button>
          </template>
          <template v-else-if="texto">
            <h2>Nenhum resultado</h2>
            <p v-if="sugestoes.length">Códigos parecidos
              <button v-for="t in sugestoes" :key="t" type="button" @click="corrigir(t)">{{ t }}</button>
            </p>
            <p v-else>{{ tipo === 'tesouro' ? 'Tente outro ano ou parte do nome do título.' : 'Tente uma parte do nome ou confira o código.' }}</p>
            <button type="button" @click="corrigir('')">Limpar busca</button>
          </template>
          <template v-else>
            <p>Nenhum ativo disponível nesta categoria.</p>
            <button type="button" @click="setTipo('todos')">Ver todas as categorias →</button>
          </template>
        </div>

        <div v-if="problemas" class="bp__aviso">
          <span>{{ itens.length ? 'Resultados parciais. ' : '' }}{{ problemas }}</span>
          <button type="button" @click="index.tentarNovamente">Tentar novamente</button>
        </div>
        <p v-if="fontes.carregando && itens.length && !esqueletos" class="bp__parcial">Buscando mais resultados…</p>
        <BuscaLista
          :grupos="grupos" :ativo="ativo" :carregando="esqueletos"
          :pergunta="pergunta" :termo="texto" limpavel="recentes"
          @escolher="abrir" @perguntar="perguntar" @marcar="marcar" @mais="mais" @limpar="limparRecentes"
        />
        <div v-if="!texto && !inicio && porTipo.hasMore" class="bp__mais">
          <NuLoadMore label="Ver mais" @more="index.showMore()" />
        </div>
      </section>
      <nav v-if="atalhos.length" aria-labelledby="bp-explorar" class="bp__explorar">
        <h2 id="bp-explorar">{{ foco ? 'Mais sobre ' + foco.ticker : 'Explorar' }}</h2>
        <a v-for="a in atalhos" :key="a.href" :href="a.href" @click="abrir(a, $event)">
          <BuscaIcone :nome="a.icone" />
          {{ a.titulo }}
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6" /></svg>
        </a>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.bp {
  --busca-titulo: 300 clamp(27px, 2.55vw, 37px)/1.1 var(--nu-hn-serifa);
  --busca-recuo: calc(var(--nuh-h, 72px) + 145px);
  color: var(--nu-hn-tinta);
  min-height: calc(100svh - var(--nuh-h, 72px));
}
.bp__corpo {
  display: grid; grid-template-columns: minmax(0, 1.95fr) minmax(250px, 1fr); gap: clamp(45px, 8vw, 122px);
  padding: clamp(22px, 2.5vw, 36px) var(--nu-coluna) 90px; scroll-margin-top: var(--busca-recuo);
}
.bp__corpo > * { min-width: 0; }
.bp h2 { margin: 0; font: var(--busca-titulo); letter-spacing: -.03em; }
.bp small { font: 500 14px var(--nu-font); color: var(--nu-hn-cinza); letter-spacing: 0; vertical-align: middle; }
.bp__cab, .bp__explorar h2 { min-height: 44px; display: flex; align-items: center; margin-bottom: 4px; }
.bp__cab { flex-wrap: wrap; justify-content: space-between; gap: 0 10px; }
.bp__cab a, .bp button {
  display: inline-flex; align-items: center; min-height: 44px; padding: 0; border: none; cursor: pointer;
  color: var(--nu-blue-text); background: transparent; font: 500 15px var(--nu-font); text-decoration: none;
}
.bp__cab a:hover, .bp button:hover { text-decoration: underline; }
.bp__explorar { align-self: start; }
@media (min-width: 761px) and (min-height: 700px) {
  .bp__explorar { position: sticky; top: calc(var(--busca-recuo) + 20px); }
}
.bp__explorar a {
  display: flex; align-items: center; min-height: 56px; gap: 13px; color: var(--nu-hn-tinta);
  font: 500 16px var(--nu-font); text-decoration: none; scroll-margin-top: var(--busca-recuo);
}
.bp__explorar a + a { border-top: 1px solid var(--nu-hn-fio); }
.bp__explorar a svg:first-child { color: var(--nu-hn-tinta-azul); }
.bp__explorar a svg:last-child { margin-left: auto; color: var(--nu-hn-cinza); transition: transform .15s; }
.bp__explorar a:hover, .bp__explorar a:hover svg { color: var(--nu-blue-text); }
.bp__explorar a:hover svg:last-child { transform: translateX(3px); }
.bp__vazio { padding: 6px 0; }
.bp__vazio p, .bp__parcial { margin: 9px 0 0; font-size: 15px; color: var(--nu-hn-cinza); line-height: 1.5; }
.bp__vazio p button { margin-inline: 5px; }
.bp__aviso { display: flex; align-items: center; flex-wrap: wrap; gap: 0 12px; margin: 0 0 12px; padding: 9px 16px; background: var(--nu-hn-painel); color: var(--nu-hn-cinza-2); font-size: 14px; border-radius: 12px; }
.bp__parcial { margin-bottom: 12px; }
.bp__mais { text-align: center; margin-top: 24px; }
@media (max-width: 760px) {
  .bp { --busca-recuo: calc(var(--nuh-h, 60px) + 116px); }
  .bp__corpo { grid-template-columns: minmax(0, 1fr); gap: 26px; padding-block: 15px 60px; }
  .bp__explorar a { font-size: 15px; min-height: 52px; }
  .bp__cab a { font-size: 14px; }
}
@media (prefers-reduced-motion: reduce) { .bp__explorar a svg:last-child { transition: none; } }
</style>
