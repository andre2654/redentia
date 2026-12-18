<script setup lang="ts">
import { recadoNoAr } from '~/composables/useRecado'
// Faixa contextual (PR-R6): páginas que declaram seções (useSectionRail) trocam
// o ticker "Mercado agora" por um rail de seções; todo o resto mantém o ticker,
// automático. Ver useSectionRail.ts p/ a nota de SSR (rail entra na hidratação).
const railSections = useState<RailState | null>('nu:section-rail', () => null)
// 24/11 (o dono: "tirar esse carrossel ali e passar para dentro do scroll"): o Início logado e a /carteira nova
// dispensam a faixa presa embaixo do topo e mostram o mesmo conteúdo dentro da página. A decisão é DAQUI, pela rota e
// pela sessão: o layout é desenhado antes da página, e um aviso vindo dela chegava tarde (a faixa saía no HTML do
// servidor e sumia na hidratação). Na /carteira antiga a faixa das seções (railSections) continua valendo.
const route = useRoute()
// A primeira intenção importa a folha. Manter a instância depois disso
// preserva a saída animada, o foco e o estado das tentativas.
const { aberta: cadastro } = useCadastroFolha()
const { aberto: quiz, montado } = useQuizAssinatura()
const { ticker: espiar, registrar: registrarEspiar } = useEspiarAtivo()
// Auditoria 17/12 (#N0): o plugin do espiar só intercepta o clique se alguém se registrou (disponivel()), e o
// EspiarAtivo só monta depois da primeira abertura: sem este registro o clique num link de ativo navegava em vez
// de abrir a janelinha. O layout se registra; o EspiarAtivo continua montando só na primeira abertura.
let soltarEspiar: (() => void) | undefined
onMounted(() => { soltarEspiar = registrarEspiar() })
onBeforeUnmount(() => { soltarEspiar?.() })
function aposPrimeiraAbertura(estado: Readonly<Ref<unknown>>) {
  const montar = ref(false)
  onMounted(() => {
    watch(estado, valor => { if (valor) montar.value = true }, { immediate: true })
  })
  return montar
}
const comCadastro = aposPrimeiraAbertura(cadastro)
const comQuiz = aposPrimeiraAbertura(quiz)
const comEspiar = aposPrimeiraAbertura(espiar)
// Auditoria 17/12 (#N5): o recado saiu do ar em 28/10 (useRecado.ts); a faixa e a janela só
// entram no HTML e na hidratação enquanto ele está no ar; o ?recado=1 continua abrindo.
const recadoVivo = computed(() => recadoNoAr() || route.query.recado === '1')
onMounted(() => { montado.value = true })
onBeforeUnmount(() => { montado.value = false })
// O atalho do cabeçalho acompanha o exemplo da calculadora aberta.
provide('conversaDaCalculadora', shallowRef<(() => Promise<void>) | null>(null))
// 14/12: a home nova do visitante também dispensa a faixa (a primeira dobra é a promessa e o produto, e a página
// deixa de buscar o mercado na carga); o Início inteiro fica sem ela, com ou sem sessão.
const semFaixa = computed(() => route.path === '/carteira' || route.path === '/')
// Nas ferramentas a primeira resposta é a conta. Reserve a régua para cotações.
const mostrarMercado = computed(() => /^\/(asset|noticias|graficos|setor|setores)(?:\/|$)/.test(route.path))
// Teses (auditoria #39): a régua de seções só entra na hidratação (useSectionRail
// muda o estado só no cliente) e empurrava o <main> 45 px. No HTML e no primeiro
// render do cliente de /tese/*, o lugar dela fica reservado com a mesma altura;
// depois de montar, a reserva sai (sem seções, a página fica como antes).
const hidratando = ref(true)
onMounted(() => { hidratando.value = false })
// A página de erro (tese que não existe) não tem régua: sem reserva, nada sobe ao montar (revisão da leva 2b, A9).
const erroDaPagina = useError()
const reservaRegua = computed(() => hidratando.value && !erroDaPagina.value && /^\/tese\/[^/]+\/?$/.test(route.path))
const publica = computed(() => !/^\/(assinar|conta|carteira|login|avisos|conectar|dev|simulacao)(?:\/|$)/.test(route.path))
</script>

<template>
  <div class="nu-shell" :class="{ 'nu-publica': publica, 'nu-sem-regua': !mostrarMercado && !railSections && !reservaRegua }">
    <NuHeader />
    <!-- Aviso de cookies no fluxo, abaixo do header: não cobre a marca
         nem o hero do ativo. -->
    <ConsentBanner />
    <AvisoWhatsApp />
    <NuSectionRail v-if="railSections" />
    <div v-else-if="reservaRegua" class="nu-regua-reserva" aria-hidden="true" />
    <LazyNuMarketTicker v-else-if="!semFaixa && mostrarMercado" />
    <!-- A faixa do recado do André (26/10/2026, pedido do dono): abre a
         janela NuRecado e some sozinha na data do recado. -->
    <LazyNuRecadoFaixa v-if="recadoVivo" />
    <main>
      <slot />
    </main>
    <!-- Sem o convite da newsletter antes do rodapé (02/11/2026, dono: "remova
         isso, porque já tem no footer"): a assinatura semanal fica no rodapé. -->
    <!-- O rodapé hidrata com a página (auditoria 17/12): com hydrate-on-visible o primeiro
         toque num acordeão do rodapé, logo depois de ele aparecer, se perdia (a hidratação
         não repete o clique), e /avisos pedia as preferências duas vezes. -->
    <NuFooter />
    <!-- Sem modal de anúncio: o NuMcpPromo (o pop-up que abria 5 s depois de
         entrar) saiu de vez em 15/10/2026, a pedido do dono. Não remonte
         anúncio por cima da página sem decisão dele. -->
    <!-- A folha de cadastro (21/10/2026): o que pedia conta abre esta folha em
         vez de mandar para o /login. Fechada até um gatilho chamar
         useCadastroFolha().abrir(). -->
    <LazyCadastroFolha v-if="comCadastro" />
    <!-- O onboarding obrigatório ("O que te trouxe aqui?") saiu em 02/11/2026,
         a pedido do dono: o quiz da assinatura já pergunta o que importa. -->
    <!-- O recado do André (26/10/2026, o dia vermelho depois do 2º turno):
         decisão do dono. Abre sozinho uma vez para quem está logado, fora das
         páginas de busca; a faixa acima abre para todo mundo. Some sozinho na
         data de useRecado. -->
    <LazyNuRecado v-if="recadoVivo" />
    <!-- "Converse com o seu dinheiro" (06/12/2026, pedido do dono): a janela que
         apresenta a Aportou no WhatsApp. Abre sozinha uma vez, só para quem
         tem conta, só no Início e na carteira, nunca na visita em que a conta
         nasceu e depois do recado; ?converse=1 abre sempre. As travas estão em
         utils/converse.ts e utils/convites.ts. -->
    <NuConverse />
    <!-- O chat em painel (02/11/2026, pedido do dono): a barra de pergunta no pé
       de toda página, o painel à direita e o cursor mágico que mostra pedaços
       da página à Redentia. Os três são position: fixed (o clip do shell não
       os prende); o shell encolhe ao lado do painel (ChatPainel). -->
    <ChatBarra />
    <ChatAcesso />
    <!-- A janelinha de espiar ativo (03/11/2026, pedido do dono): o clique num
         link para /asset/X abre um cartão no canto em vez da página
         (plugins/espiar-ativo.client.ts); maximizar leva à página. -->
    <LazyEspiarAtivo v-if="comEspiar" />
    <!-- O quiz da assinatura, um só no site: abre da oferta (/assinar, paywall)
         e do chat, quando quem entrou e não assina pergunta (ChatPainel). -->
    <LazyAssinaturaQuiz v-if="comQuiz" />
  </div>
</template>

<style scoped>
/* overflow-x: CLIP (não hidden) — hidden transforma o shell em scroll
   container e mata o position:sticky do ticker; clip corta igual sem isso. */
.nu-shell { min-height: 100vh; background: var(--nu-page); overflow-x: clip; display: flex; flex-direction: column; }
main { flex: 1; }

.nu-sem-regua { --nut-h: 0px; }
/* o lugar da régua de seções (NuSectionRail: 44 px + 1 px de linha), só até a hidratação */
.nu-regua-reserva { position: sticky; top: var(--nuh-h, 72px); z-index: 40; height: 45px; box-sizing: border-box; background: var(--nu-page); border-bottom: 1px solid var(--nu-line-2); }
/* Tipografia editorial nas aberturas. O miolo numérico continua em Figtree. */
.nu-publica > main :deep(h1:not(.hab__titulo, .hmt__h1, .tbo__h1, .bno__titulo)) {
  font-family: var(--nu-hn-serifa); font-weight: 300; letter-spacing: -.025em; line-height: 1.05;
  overflow-wrap: anywhere;
}
.nu-publica > main :deep(:is(.nsh__title, .cbd__title, .csp__title, .mfe__h2, .rkh__spot-title, .rkh__group-title)) {
  font-family: var(--nu-hn-serifa); font-weight: 300; line-height: 1.06; letter-spacing: -.02em; overflow-wrap: anywhere;
}
.nu-publica > main :deep(:is(.tgr__topo, .ggr__topo, .lgh)) { padding-block: clamp(24px, 3.6vw, 54px) 22px; }
.nu-publica > main :deep(:is(.tgr__titulo, .ggr__titulo, .bc__titulo, .lgh__title, .rks__h1)) {
  margin-top: 14px; font-size: clamp(38px, 4.8vw, 66px); max-width: 24ch;
}
.nu-publica > main :deep(:is(.tgr__dek, .ggr__dek, .lgh__dek)) { margin-top: 10px; font-size: clamp(16px, 1.4vw, 19px); font-weight: 400; }
.nu-publica > main :deep(.mfe__painel) {
  background: var(--nu-hn-noite); border-radius: var(--nu-r-card-lg); padding: clamp(26px, 4vw, 54px) clamp(20px, 4vw, 54px);
}
.nu-publica > main :deep(.mfe__p) { color: var(--nu-hn-claro-86); font-size: clamp(16px, 1.4vw, 19px); font-weight: 400; }

</style>
