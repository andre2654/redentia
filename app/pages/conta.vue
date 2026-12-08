<script setup lang="ts">
// /conta — Configurações (PR1). Contrato de UX: mockups Claude Design. UMA
// página só: cabeçalho da conta (avatar + nome + email + Sair) + duas colunas —
// sidebar de ATALHOS DE SCROLL (scrollspy) à esquerda e TODAS as seções
// empilhadas à direita (direção do dono 2026-07-14: a sidebar não troca
// conteúdo, só rola até a seção). Auth OBRIGATÓRIA (mesmo padrão da /carteira):
// anônimo → /login?redirect. noindex + private/no-store (routeRules).
//
// Cada seção tem id (âncora do scrollspy) + scroll-margin-top.
//
// A identidade nova (07/12/2026, docs/aportou/identidade-nova.md e
// moldura-nova.md): a página mora na coluna da moldura (a lateral já tem a
// marca, o menu e o patrimônio), então o topo é só quem é a pessoa e o "Sair";
// as seções são os cartões brancos do canvas, e os avisos vêm logo depois do
// Perfil (o que traz a pessoa de volta fica a um toque). Não há barra presa no
// topo: o menu de atalhos cola no alto da tela.
import type { MeResponse } from '~/types/auth'
import type { PluggyConnection } from '~/types/pluggy'
import type { McpStatus } from '~/composables/useMcp'
definePageMeta({
  middleware: [
    (to) => {
      const token = useCookie<string | null>('nu:token')
      if (!token.value) {
        return navigateTo(`/login?redirect=${encodeURIComponent(to.fullPath)}`, { replace: true })
      }
    },
  ],
})

const { initial, displayName, clearSession } = useAuthState()
// só o /dev/conta fornece (dados de exemplo para a foto, sem API); em produção é null
const exemplo = inject<{ me?: MeResponse, conexoes?: PluggyConnection[], mcp?: McpStatus } | null>('conta:exemplo', null)
const { data: me } = exemplo?.me ? { data: ref<MeResponse | null>(exemplo.me) } : await useMe()

const u = computed(() => me.value?.user ?? null)
const name = computed(() => u.value?.name || displayName.value || 'Sua conta')
const email = computed(() => u.value?.email || '')

async function logout() {
  clearSession()
  await navigateTo('/')
}

// Deep-link de seção (/conta#mcp etc., usado pelo modal do MCP e por URLs
// compartilhadas): o scrollBehavior do router não resolve aqui porque as
// seções hidratam depois do mount (a altura acima do alvo muda). Rola no
// próximo tick e re-ancora uma vez após a hidratação dos cards; scrollIntoView
// respeita o scroll-margin-top das seções (header sticky).
const route = useRoute()
function scrollToHash() {
  const id = route.hash?.slice(1)
  if (!id) return
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' }), 450)
}
onMounted(() => nextTick(scrollToHash))
watch(() => route.hash, () => nextTick(scrollToHash))

usePageSeo({
  title: 'Configurações',
  description: `Gerencie seu perfil, notificações, conexões de Open Finance e a segurança da sua conta ${MARCA.nome}.`,
  robots: 'noindex, nofollow',
})
</script>

<template>
  <div class="conta">
    <header class="conta__top">
      <div class="conta__id">
        <span class="conta__avatar" aria-hidden="true">{{ initial }}</span>
        <div class="conta__idtext">
          <p class="conta__rotulo nu-secao__rotulo">Sua conta</p>
          <h1 class="conta__name">{{ name }}</h1>
          <span v-if="email" class="conta__email">{{ email }}</span>
        </div>
      </div>
      <button type="button" class="conta__logout nu-botao nu-botao--p nu-botao--contorno" @click="logout">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>
        <span class="conta__logout-txt">Sair</span>
      </button>
    </header>

    <div class="conta__cols">
      <ContaSidebar class="conta__nav" />

      <div class="conta__panel">
        <section id="perfil" v-revelar class="conta__sec">
          <ContaPerfil />
        </section>
        <section id="notificacoes" v-revelar class="conta__sec">
          <ContaNotificacoes />
        </section>
        <section id="assinatura" v-revelar class="conta__sec">
          <ContaAssinatura />
        </section>
        <section id="open-finance" v-revelar class="conta__sec">
          <ContaOpenFinance />
        </section>
        <section id="mcp" v-revelar class="conta__sec">
          <ContaMcp />
        </section>
        <section id="seguranca" v-revelar class="conta__sec">
          <ContaSeguranca />
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* A identidade nova (07/12/2026): a coluna da moldura (--nu-coluna), o rótulo azul em cima do nome
   (sem caixa alta), o nome no tamanho de título de seção, o "Sair" no botão de contorno. */
.conta {
  background: var(--nu-page);
  min-height: 100vh;
  padding: 56px var(--nu-coluna) 96px;
}
/* o topo chega com a entrada curta; as seções de baixo, ao rolar (v-revelar) */
.conta__top { animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) backwards; }
.conta__top { display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; }
.conta__id { display: flex; align-items: center; gap: 20px; min-width: 0; }
.conta__avatar {
  flex-shrink: 0; width: 64px; height: 64px;
  border-radius: 50%; background: var(--nu-blue); color: var(--nu-white);
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 26px; font-weight: var(--nu-w-medio);
}
.conta__idtext { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.conta__name {
  margin: 0; color: var(--nu-ink);
  font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15;
  overflow-wrap: anywhere;
}
.conta__email { display: block; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); overflow-wrap: anywhere; }
.conta__logout { flex-shrink: 0; gap: 8px; }
.conta__logout svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.conta__logout:hover svg { transform: translateX(3px); }

.conta__cols { display: flex; gap: 40px; align-items: flex-start; margin-top: 40px; }
/* não há barra presa no topo (moldura-nova.md, 2): o menu cola no alto da tela */
.conta__nav { flex: 0 0 220px; position: sticky; top: 24px; }
.conta__panel { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
.conta__sec { scroll-margin-top: 24px; }

@media (max-width: 1023px) {
  .conta { padding-top: 32px; padding-bottom: 64px; }
  .conta__cols { flex-direction: column; gap: 16px; margin-top: 28px; }
  /* a faixa de atalhos vai de ponta a ponta e leva um fio embaixo; cola no alto da tela */
  .conta__nav {
    position: sticky; top: 0; z-index: 2; flex-basis: auto; align-self: stretch;
    margin: 0 calc(-1 * var(--nu-coluna)); padding: 8px var(--nu-coluna) 4px;
    background: var(--nu-page); box-shadow: 0 1px 0 var(--nu-painel-fio);
  }
  .conta__sec { scroll-margin-top: 72px; }
  /* em coluna, o align-items: flex-start deixava o painel na largura do conteúdo: um e-mail comprido
     o esticava para fora da tela e cortava os interruptores */
  .conta__panel { align-self: stretch; width: 100%; }
}
/* no celular o "Sair" fica na linha do nome, só com o ícone (o rótulo segue para o leitor de tela) */
@media (max-width: 640px) {
  .conta__top { flex-wrap: nowrap; align-items: flex-start; }
  .conta__avatar { width: 52px; height: 52px; font-size: 22px; }
  .conta__id { gap: 14px; }
  .conta__logout { width: 44px; min-height: 44px; padding: 0; }
  .conta__logout-txt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
}
@media (prefers-reduced-motion: reduce) {
  .conta__logout svg { transition: none; }
  .conta__top { animation: none; }
}
</style>
