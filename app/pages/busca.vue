<script setup lang="ts">
// /busca (07/12/2026, quadros Y1Busca*: "buscar e perguntar são um campo só").
// O topo azul curto da moldura (NuAzul) com "Buscar" e, encaixado na borda
// dele, o campo com o anel da caixa de conversa. Embaixo, um cartão que muda
// com o que se digita:
//  - campo vazio (Y1BuscaVazio): buscas recentes, as maiores ações da B3,
//    calculadoras e perguntas prontas (BuscaVazio);
//  - digitando (Y1Busca): ativos com logo, preço e variação; depois
//    calculadoras e "rankings e páginas" (o índice local de utils/buscaPaginas
//    e as páginas do próprio ativo); a última linha é sempre "Perguntar à
//    Aportou". À direita (no celular, no alto) a prévia do ativo marcado;
//  - quando é uma pergunta (Y1BuscaPergunta): a pergunta vem primeiro, com o
//    botão de enviar no campo, e embaixo o que há no site sobre o assunto;
//  - nada casou (Y1BuscaSemResultado): a frase, os parecidos, a pergunta em
//    destaque e por onde explorar.
// Enter abre a linha marcada (com texto, a primeira já vem marcada); sem
// resultado, o Enter pergunta. ↑↓ andam pela lista inteira e dão a volta;
// Esc limpa; ⌘K (Ctrl+K) volta ao campo e seleciona o texto; '/' foca.
//
// Perguntar passa pelos portões de sempre (useChatPainel().perguntar): sem
// conta, a folha de cadastro com a pergunta guardada; conta sem assinatura,
// o quiz; quem assina, o painel da conversa abre e manda. A resposta NÃO
// aparece dentro da busca: o quadro mostra a resposta no topo, mas responder
// sem o painel pediria um endpoint novo, e responder ao visitante é decisão
// em aberto do dono.
//
// ?q= preenche o campo e acompanha o que se digita (o voltar do navegador
// devolve a busca). ?chat=1 (e ?chat=1&q=) abre o painel com a pergunta: o
// contrato dos atalhos da carteira; anônimo vai para o login no servidor.
// Fora do Google como sempre (noindex, follow). O índice dos ativos baixa no
// cliente (onMounted); o resto do cartão vazio sai no HTML do servidor.
import type { BuscaGrupo, BuscaItem } from '~/composables/useBuscaIndex'

definePageMeta({ azul: true, conversaPropria: true })

usePageSeo({
  title: 'Busca',
  description: 'Busque ações, FIIs, BDRs, ETFs, cripto, Tesouro Direto, teses e guias da Aportou.',
  // Ferramenta: não rankeia, mas os links internos (ativos, teses) seguem rastreáveis.
  robots: 'noindex, follow',
})

const route = useRoute()
const router = useRouter()
const { isAuthenticated } = useAuthState()
const { perfil } = useMoldura()
const linhaDoPregao = useLinhaDoPregao()
const painel = useChatPainel()
const index = useBuscaIndex()
const recentes = useBuscaRecentes()
const PAGINAS = indiceDePaginas()

const linkDeChat = acaoDoLinkDeChat(route.query, route.fullPath, isAuthenticated.value)

// com ?chat=1 o ?q= é a pergunta do painel, não a busca
const qParam = route.query.q
const q = ref(typeof qParam === 'string' && linkDeChat.tipo === 'nenhuma' ? qParam : '')
const campo = ref<{ focus: (selecionar?: boolean) => void } | null>(null)
const agora = ref(0)

const texto = computed(() => q.value.trim())
const qn = computed(() => normBusca(texto.value).replace(/\s+/g, ''))
const ehPergunta = computed(() => pareceUmaPergunta(texto.value))

/* ——— o que a busca achou ——— */

const resultado = computed(() => index.search(q.value, 'todos'))
/**
 * Os ativos: quando algum começa com o que foi digitado (ticker ou nome), só
 * esses ("petr" acha PETR3 e PETR4, não quem tem "petro" no meio do nome);
 * no máximo cinco, para a lista caber ao lado da prévia.
 */
const ativos = computed<BuscaItem[]>(() => {
  const todos = resultado.value.grupos.find((g) => g.id === 'ativos')?.itens ?? []
  const comeca = (a: BuscaItem) => a.titulo.toLowerCase().startsWith(qn.value) || normBusca(a.nome ?? '').replace(/\s+/g, '').startsWith(qn.value)
  const fortes = todos.filter(comeca)
  return (fortes.length ? fortes : todos).slice(0, 5)
})

/** o ativo da busca: o primeiro, se o texto é o começo do ticker ou do nome dele */
const principal = computed<BuscaItem | null>(() => {
  const a = ativos.value[0]
  if (!a || qn.value.length < 3) return null
  const nome = normBusca(a.nome ?? '').replace(/\s+/g, '')
  return a.titulo.toLowerCase().startsWith(qn.value) || nome.startsWith(qn.value) ? a : null
})

/* ——— a pergunta ——— */

const citados = computed(() => (ehPergunta.value ? index.citadosNaPergunta(texto.value) : []))

/* ——— a prévia: o ativo marcado, senão o primeiro ——— */

const ativo = ref(-1)
/** a lista navegável (fora do computed dos grupos: a prévia depende dela e os grupos da prévia) */
const navegaveis = ref<BuscaItem[]>([])
/** a pergunta no alto ocupa o 0 no modo pergunta */
const baseDaLista = computed(() => (texto.value && ehPergunta.value ? 1 : 0))
const alvoDaPrevia = computed<BuscaItem | null>(() => {
  const marcado = navegaveis.value[ativo.value - baseDaLista.value]
  if (marcado?.tipo === 'ativo' && marcado.ticker) return marcado
  return ehPergunta.value ? citados.value[0] ?? null : ativos.value[0] ?? null
})
const tickerDaPrevia = computed(() => {
  const a = alvoDaPrevia.value
  return a?.ticker && a.classe && a.classe !== 'CRYPTO' ? a.ticker : null
})
const { previa, estado: estadoDaPrevia } = useBuscaPrevia(tickerDaPrevia)
const previaDe = (a: BuscaItem | null) => (a && previa.value?.ticker === a.ticker ? previa.value : null)

/* ——— os grupos ——— */

const LIMITE_CALC = 3
const LIMITE_PAGINAS = 4

function paginaItem(p: { id: string; titulo: string; sub: string; href: string; icone: string }): BuscaItem {
  return { id: p.id, tipo: 'pagina', titulo: p.titulo, sub: p.sub, href: p.href, icone: p.icone }
}

const grupos = computed<BuscaGrupo[]>(() => {
  if (!texto.value) return []
  if (ehPergunta.value) {
    const c = citados.value[0]
    const doAtivo = c ? paginasDoAtivo(c.ticker!, c.classe ?? '', previaDe(c)) : []
    const vistos = new Set(doAtivo.map((p) => p.href))
    const doAssunto: BuscaItem[] = []
    for (const w of assuntosDaPergunta(texto.value)) {
      for (const p of paginasQueCasam(w, PAGINAS, isAuthenticated.value)) {
        if (vistos.has(p.href)) continue
        vistos.add(p.href)
        doAssunto.push(paginaItem(p))
      }
    }
    const paginas = [...doAtivo.map(paginaItem), ...doAssunto].slice(0, 6)
    return [
      { id: 'ativos', titulo: 'Ativos na pergunta', itens: citados.value },
      { id: 'paginas', titulo: 'Também sobre o assunto', itens: paginas },
    ].filter((g) => g.itens.length)
  }
  const p = principal.value
  const doAtivo = p ? paginasDoAtivo(p.ticker!, p.classe ?? '', previaDe(p)) : []
  const casadas = paginasQueCasam(texto.value, PAGINAS, isAuthenticated.value)
  const calc = [...doAtivo.filter((x) => x.grupo === 'calculadora'), ...casadas.filter((x) => x.grupo === 'calculadora')]
  const outras = [...doAtivo.filter((x) => x.grupo !== 'calculadora'), ...casadas.filter((x) => x.grupo !== 'calculadora')]
  const resto = resultado.value.grupos.filter((g) => g.id !== 'ativos')
  const teses = resto.find((g) => g.id === 'teses')?.itens ?? []
  const guias = resto.find((g) => g.id === 'guias')?.itens ?? []
  const tesouro = resto.find((g) => g.id === 'tesouro')?.itens ?? []
  return [
    { id: 'ativos', titulo: 'Ativos', itens: ativos.value },
    { id: 'tesouro', titulo: 'Tesouro Direto', itens: tesouro },
    { id: 'calculadoras', titulo: 'Calculadoras', itens: calc.slice(0, LIMITE_CALC).map(paginaItem) },
    { id: 'paginas', titulo: 'Rankings e páginas', itens: [...outras.map(paginaItem), ...teses, ...guias].slice(0, LIMITE_PAGINAS) },
  ].filter((g) => g.itens.length)
})

const itensDaLista = computed(() => grupos.value.flatMap((g) => g.itens))
const parecidos = computed(() => (texto.value && !ehPergunta.value && !itensDaLista.value.length && resultado.value.estado === 'vazio'
  ? index.parecidos(texto.value) : { prefixo: '', itens: [] }))

type Modo = 'vazio' | 'resultados' | 'pergunta' | 'nada' | 'erro'
const modo = computed<Modo>(() => {
  if (!texto.value) return 'vazio'
  if (ehPergunta.value) return 'pergunta'
  if (itensDaLista.value.length || resultado.value.estado === 'carregando') return 'resultados'
  return resultado.value.estado === 'erro' ? 'erro' : 'nada'
})
// o índice dos ativos ainda baixando: o lugar deles é esqueleto
const carregandoAtivos = computed(() => resultado.value.estado === 'carregando' || index.maiores().estado === 'carregando')

/* ——— o campo vazio ——— */

const maiores = computed(() => index.maiores(6))
const recentesVM = computed<BuscaItem[]>(() => recentes.lista.value.slice(0, 3).map((r) => {
  const it = index.aoVivo(r)
  const quando = diaRelativo(r.em, agora.value || Date.now())
  if (r.tipo === 'pergunta') return { ...it, sub: quando ? `Pergunta feita ${quando}` : 'Pergunta feita aqui' }
  if (r.tipo === 'ativo' && quando) return { ...it, sub: `Aberta ${quando}` }
  return it
}))
const calcDoVazio = PAGINAS.filter((p) => p.grupo === 'calculadora').slice(0, 4).map(paginaItem)
const perguntasProntas = computed(() => {
  const base = sugestoesDaRota('/')
  // a pergunta da carteira só para quem assina (quem não assina não vê carteira)
  return perfil.value === 'assinante'
    ? [base.find((s) => /carteira/i.test(s)) ?? '', ...base.filter((s) => !/carteira/i.test(s))].filter(Boolean).slice(0, 3)
    : base.filter((s) => !/carteira/i.test(s)).slice(0, 3)
})

/* ——— a ordem das setas ——— */

const totalNav = computed(() => {
  if (modo.value === 'vazio') return recentesVM.value.length + maiores.value.grupos.flatMap((g) => g.itens).length + calcDoVazio.length + perguntasProntas.value.length
  if (modo.value === 'nada') return parecidos.value.itens.length + 1
  if (modo.value === 'erro') return 1
  return baseDaLista.value + itensDaLista.value.length + (modo.value === 'resultados' ? 1 : 0)
})
watch(itensDaLista, (v) => { navegaveis.value = v }, { immediate: true })
const ativoId = computed(() => (ativo.value >= 0 && ativo.value < totalNav.value ? `busca-op-${ativo.value}` : null))

function marcacaoInicial(): number {
  if (modo.value === 'vazio') return -1
  if (modo.value === 'nada') return parecidos.value.itens.length
  return 0
}
ativo.value = marcacaoInicial()
watch([texto, modo], () => { ativo.value = marcacaoInicial() })
watch(totalNav, (n) => { if (ativo.value >= n) ativo.value = marcacaoInicial() })

// o que acontece ao perguntar, sem prometer conversa grátis (a conversa é de
// quem assina; o limite grátis é decisão em aberto do dono) e sem preço
const apoioDaPergunta = computed(() => (perfil.value === 'assinante'
  ? 'A resposta abre ao lado, na conversa.'
  : perfil.value === 'visitante'
    ? 'Crie a sua conta e a pergunta fica guardada.'
    : 'A conversa é de quem assina. A pergunta fica guardada.'))

/* ——— a linha de estado e o pé ——— */

const estadoTexto = computed(() => {
  const t = texto.value
  if (modo.value === 'vazio') return 'Digite um ticker, como PETR4, ou escreva uma pergunta.'
  if (modo.value === 'pergunta') return `Enter pergunta à Aportou: «${t}».`
  if (modo.value === 'nada') return `Nada encontrado para «${t}». Enter pergunta à Aportou.`
  if (modo.value === 'erro') return 'Não consegui carregar os ativos agora. Enter pergunta à Aportou.'
  if (carregandoAtivos.value) return `Procurando «${t}»…`
  const n = itensDaLista.value.length
  return `${n} ${n === 1 ? 'resultado' : 'resultados'} para «${t}»`
})
const linhaDoPe = computed(() => [linhaDosPrecosDaBusca(index.dataDosPrecos()), 'A Aportou não recomenda compra ou venda.'].filter(Boolean).join(' '))

/* ——— URL: ?q= acompanha o campo ——— */
let qTimer: ReturnType<typeof setTimeout> | null = null
watch(q, (v) => {
  if (qTimer) clearTimeout(qTimer)
  qTimer = setTimeout(() => {
    const query = { ...route.query } as Record<string, any>
    if (v.trim()) query.q = v
    else delete query.q
    delete query.tipo
    void router.replace({ query })
  }, 300)
})

/* ——— ações ——— */

function escolher(it: BuscaItem, ev?: MouseEvent) {
  if (it.tipo === 'pergunta') {
    ev?.preventDefault()
    perguntar(it.titulo)
    return
  }
  recentes.lembrar(it)
}

function perguntar(t = texto.value) {
  const p = t.trim()
  if (!p) return
  recentes.lembrarPergunta(p)
  // sem conta, a folha de cadastro com a pergunta; conta sem assinatura, o quiz; quem assina, o painel
  painel.perguntar(p)
}

function irPara(it: BuscaItem) {
  if (it.tipo === 'pergunta') { perguntar(it.titulo); return }
  escolher(it)
  void navigateTo(it.href)
}

function abrirLinha(i: number) {
  if (i < 0) return
  if (modo.value === 'vazio') {
    const acoes = maiores.value.grupos.flatMap((g) => g.itens)
    const lista: (BuscaItem | string)[] = [...recentesVM.value, ...acoes, ...calcDoVazio, ...perguntasProntas.value]
    const x = lista[i]
    if (typeof x === 'string') perguntar(x)
    else if (x) irPara(x)
    return
  }
  if (modo.value === 'nada') {
    const x = parecidos.value.itens[i]
    if (x) irPara(x)
    else perguntar()
    return
  }
  if (modo.value === 'erro') { perguntar(); return }
  if (modo.value === 'pergunta' && i === 0) { perguntar(); return }
  const x = itensDaLista.value[i - baseDaLista.value]
  if (x) irPara(x)
  else perguntar()
}

// o índice é baixado uma vez por visita: tentar de novo é recarregar a página (a busca segue na URL)
function tentarDeNovo() { reloadNuxtApp() }

function rolarAteAtivo() {
  nextTick(() => document.getElementById(`busca-op-${ativo.value}`)?.scrollIntoView({ block: 'nearest' }))
}

function onTecla(e: KeyboardEvent) {
  if (e.isComposing) return
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    ativo.value = proximoIndice(ativo.value, totalNav.value, e.key === 'ArrowDown' ? 1 : -1)
    rolarAteAtivo()
  } else if (e.key === 'Enter') {
    if (ativo.value >= 0) { e.preventDefault(); abrirLinha(ativo.value) }
    else if (texto.value) { e.preventDefault(); perguntar() }
  } else if (e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    if (q.value) q.value = ''
    else (e.target as HTMLElement).blur()
  }
}

function digitando(el: Element | null): boolean {
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || (el as HTMLElement).isContentEditable
}

function onTeclaGlobal(e: KeyboardEvent) {
  // ⌘K / Ctrl+K: a lateral leva à /busca; aqui, volta ao campo com o texto selecionado
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    campo.value?.focus(true)
    return
  }
  if (e.defaultPrevented) return
  if (e.key === '/' && !digitando(document.activeElement)) {
    e.preventDefault()
    campo.value?.focus()
  } else if (e.key === 'Escape' && !digitando(document.activeElement) && q.value) {
    q.value = ''
  }
}

onMounted(() => {
  agora.value = Date.now()
  window.addEventListener('keydown', onTeclaGlobal)
  index.ensureUniverse()
  recentes.carregar()
  // quem chega pela lateral ou pela lupa já pode digitar (no celular, sem abrir o teclado sozinho)
  if (window.matchMedia('(min-width: 1024px)').matches) campo.value?.focus()
  if (linkDeChat.tipo === 'abrir') {
    painel.abrir(linkDeChat.pergunta || undefined)
    // tira chat e q da URL: um refresh não reenvia a pergunta
    void router.replace({ query: linkDeChat.query })
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onTeclaGlobal)
  if (qTimer) clearTimeout(qTimer)
})

// Deep link de chat do anônimo: login no servidor, sem flash (o cookie de
// sessão é visível no SSR). Depois de todo hook: hook registrado após um
// await é descartado.
if (linkDeChat.tipo === 'login') {
  await navigateTo(linkDeChat.para, { replace: true })
}
</script>

<template>
  <div class="bsc">
    <NuAzul rotulo="Busca" :linha="false" :encaixe="false">
      <div class="bsc__azul">
        <div class="bsc__titulos">
          <h1 class="bsc__h1 nu-t4-in">Buscar</h1>
          <p class="bsc__chamada nu-t4-in" style="animation-delay: .15s">Ativos, calculadoras, rankings e guias. Ou uma pergunta.</p>
        </div>
        <span class="bsc__data">{{ linhaDoPregao }}</span>
      </div>
    </NuAzul>

    <div class="bsc__coluna">
      <BuscaCampo
        ref="campo"
        v-model="q"
        :ativo-id="ativoId"
        :com-lista="totalNav > 0"
        :pergunta="ehPergunta"
        @tecla="onTecla"
        @perguntar="perguntar()"
      />

      <p v-if="modo !== 'vazio'" class="bsc__estado bsc__estado--cel" aria-hidden="true">{{ estadoTexto }}</p>

      <div class="bsc__corpo">
        <BuscaVazio
          v-if="modo === 'vazio'"
          :recentes="recentesVM"
          :acoes="maiores.grupos.flatMap((g) => g.itens)"
          :carregando-acoes="maiores.estado === 'carregando'"
          :calculadoras="calcDoVazio"
          :perguntas="perguntasProntas"
          :ativo="ativo"
          @escolher="escolher"
          @perguntar="perguntar"
          @marcar="ativo = $event"
          @limpar="recentes.limpar()"
        />

        <BuscaSemResultado
          v-else-if="modo === 'nada'"
          :texto="texto"
          :parecidos="parecidos.itens"
          :prefixo="parecidos.prefixo"
          :ativo="ativo"
          :apoio-da-pergunta="apoioDaPergunta"
          @escolher="escolher"
          @perguntar="perguntar()"
          @marcar="ativo = $event"
        />

        <div v-else-if="modo === 'erro'" id="busca-lista" class="bsc__cartao bsc__erro" role="listbox" aria-label="Busca indisponível">
          <p class="bsc__erro-t">Não consegui carregar os ativos agora. Tente de novo em instantes.</p>
          <button type="button" class="bsc__erro-b" @click="tentarDeNovo">Tentar de novo</button>
          <BuscaPerguntaCartao id="busca-op-0" :texto="texto" :apoio="apoioDaPergunta" :ativo="ativo === 0" @perguntar="perguntar()" @marcar="ativo = 0" />
        </div>

        <template v-else>
          <!-- celular: o ativo da busca no cartão "Primeiro", no alto -->
          <BuscaPrevia
            v-if="alvoDaPrevia && modo === 'resultados'"
            class="bsc__so-cel"
            variante="cartao"
            :item="ativos[0] ?? alvoDaPrevia"
            :previa="previa"
            :estado="estadoDaPrevia"
            :termo="texto"
            @abrir="escolher(ativos[0] ?? alvoDaPrevia)"
          />
          <div class="bsc__cartao" :class="{ 'bsc__cartao--previa': !!alvoDaPrevia }">
            <BuscaLista
              :grupos="grupos"
              :ativo="ativo"
              :base="baseDaLista"
              :carregando="carregandoAtivos && !ativos.length && modo === 'resultados' ? 3 : 0"
              :pergunta="modo === 'resultados' ? { texto, apoio: apoioDaPergunta } : null"
              :termo="modo === 'resultados' ? texto : ''"
              :so-no-computador="modo === 'resultados' ? ativos[0]?.id ?? null : null"
              @escolher="escolher"
              @perguntar="perguntar()"
              @marcar="ativo = $event"
            >
              <template v-if="modo === 'pergunta'" #topo>
                <div class="bsc__perg-topo">
                  <BuscaPerguntaCartao id="busca-op-0" :texto="texto" :apoio="apoioDaPergunta" :ativo="ativo === 0" @perguntar="perguntar()" @marcar="ativo = 0" />
                </div>
              </template>
            </BuscaLista>
            <BuscaPrevia
              v-if="alvoDaPrevia"
              class="bsc__so-pc"
              variante="lado"
              :item="alvoDaPrevia"
              :previa="previa"
              :estado="estadoDaPrevia"
              @abrir="escolher(alvoDaPrevia)"
            />
          </div>
        </template>
      </div>

      <div class="bsc__pe">
        <p class="bsc__estado" role="status">{{ estadoTexto }}</p>
        <p class="bsc__teclas" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> andam</span>
          <span><kbd>↵</kbd> {{ modo === 'pergunta' || modo === 'nada' ? 'pergunta' : 'abre' }}</span>
          <span><kbd>Esc</kbd> limpa</span>
        </p>
      </div>
      <p class="bsc__aviso">{{ linhaDoPe }}</p>
    </div>
  </div>
</template>

<style scoped>
.bsc {
  /* as cores da busca, todas de token (07/12/2026: a seta no areia apagado, o realce no azul claro) */
  --bsc-tile: var(--nu-card);
  --bsc-marcada: var(--nu-linha-marcada);
  --bsc-painel: var(--nu-row-hover);
  --bsc-chevron: var(--nu-sand);
  --bsc-marca: var(--nu-blue-bg);
  --bsc-cartao-fio: var(--nu-cartao-fio);
  padding-bottom: 24px;
}
.bsc__azul { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; min-height: 108px; }
.bsc__titulos { display: flex; flex-direction: column; gap: 8px; }
.bsc__h1 { margin: 0; font-size: 30px; font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.1; color: var(--nu-white); }
.bsc__chamada { margin: 0; font-size: 15px; color: var(--nu-azul-apoio); }
.bsc__data { font-size: 14px; color: var(--nu-azul-apoio); padding-top: 10px; white-space: nowrap; }

.bsc__coluna { position: relative; z-index: 2; width: min(900px, calc(100% - 2 * var(--nu-coluna))); margin: -46px auto 0; }
.bsc__corpo { margin-top: 16px; }
.bsc__cartao {
  background: var(--nu-white); border-radius: var(--nu-r-cartao-m); box-shadow: var(--nu-cartao-sombra);
  padding: 6px 10px 10px;
}
.bsc__cartao--previa { display: grid; grid-template-columns: minmax(0, 1fr) 350px; padding: 0; }
.bsc__cartao--previa > :first-child { padding: 6px 10px 10px; }
.bsc__perg-topo { padding: 14px 4px 4px; }

.bsc__erro { padding: 24px; display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
.bsc__erro-t { margin: 0; font-size: 15px; color: var(--nu-gray); }
.bsc__erro-b {
  font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-blue-text); background: none; border: 0; padding: 4px 0; cursor: pointer;
  text-decoration: underline; text-underline-offset: 4px;
}
.bsc__erro-b:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 4px; }

.bsc__pe { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 14px; padding: 0 6px; }
.bsc__estado { margin: 0; font-size: 13.5px; color: var(--nu-gray); }
.bsc__estado--cel { display: none; }
.bsc__teclas { margin: 0; display: flex; align-items: center; gap: 14px; font-size: 13px; color: var(--nu-gray); flex: none; }
.bsc__teclas span { display: flex; align-items: center; gap: 5px; }
.bsc__teclas kbd {
  font: inherit; font-size: 12px; font-weight: var(--nu-w-medio); line-height: 1; color: var(--nu-gray); background: var(--nu-white);
  border-radius: 7px; padding: 3px 7px; box-shadow: 0 0 0 1px var(--nu-line-2), 0 1px 0 var(--nu-line-2);
}
.bsc__aviso { margin: 26px 0 0; font-size: 12.5px; color: var(--nu-placeholder); }
.bsc__so-cel { display: none; }

@media (max-width: 1023px) {
  .bsc__azul { min-height: 0; padding-top: 4px; }
  .bsc__h1 { font-size: 22px; font-weight: var(--nu-w-texto); }
  .bsc__chamada, .bsc__data { display: none; }
  .bsc__coluna { width: auto; margin: -28px 16px 0; }
  .bsc__corpo { margin-top: 12px; display: flex; flex-direction: column; gap: 12px; }
  .bsc__estado--cel { display: block; margin: 18px 4px 0; font-size: 13px; }
  .bsc__cartao { border-radius: 22px; padding: 2px 6px 8px; }
  .bsc__cartao--previa { display: block; }
  .bsc__cartao--previa > :first-child { padding: 0; }
  .bsc__so-pc { display: none; }
  .bsc__so-cel { display: flex; }
  .bsc__pe { margin-top: 0; }
  .bsc__pe .bsc__estado { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .bsc__teclas { display: none; }
  .bsc__aviso { margin: 16px 4px 0; font-size: 12.5px; }
}
</style>
