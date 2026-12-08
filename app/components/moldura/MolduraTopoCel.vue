<script setup lang="ts">
// O topo fino do celular (ZHomeLogada_cel, ZHomeVisitante_cel): a marca, a
// lupa e, à direita, a inicial de quem entrou ou a pílula "Criar conta" do
// visitante. 56px, rola com a página (não gruda: a barra de baixo é a
// navegação). Nas páginas com o bloco azul (definePageMeta({ azul: true })) ele
// fica POR CIMA do azul, com a marca e os ícones brancos: "no celular, o azul
// sobe até o topo e a marca fica branca" (n_T5).
//
// Na /busca (Y1Busca_cel) a lupa e a pílula dão lugar a "Cancelar": volta para
// onde a pessoa estava (sem histórico, para o Início). Sem JS, o link leva ao Início.
defineProps<{ sobreAzul?: boolean }>()
const { initial } = useAuthState()
// a sessão que a moldura desenhou (useMoldura): igual no servidor e na hidratação
const { logado: isAuthenticated } = useMoldura()
const route = useRoute()
const router = useRouter()
const naBusca = computed(() => route.path === '/busca')
function cancelar() {
  if (import.meta.client && window.history.state?.back) router.back()
  else void navigateTo('/')
}
</script>

<template>
  <header class="nmo-topo mtc" :class="{ 'mtc--azul': sobreAzul }">
    <NuxtLink to="/" class="mtc__marca" aria-label="Aportou, início">
      <MarcaAportou :altura="22" :sobre="sobreAzul ? 'azul' : 'claro'" />
    </NuxtLink>
    <div v-if="naBusca" class="mtc__dir">
      <NuxtLink to="/" class="mtc__cancelar" @click.prevent="cancelar">Cancelar</NuxtLink>
    </div>
    <div v-else class="mtc__dir">
      <NuxtLink to="/busca" class="mtc__lupa" aria-label="Buscar ativo, tese ou guia">
        <MolduraIcone nome="buscar" :tamanho="21" />
      </NuxtLink>
      <NuxtLink v-if="isAuthenticated" to="/conta" class="mtc__avatar" aria-label="Sua conta">
        <span aria-hidden="true">{{ initial }}</span>
      </NuxtLink>
      <NuxtLink v-else to="/assinar?quiz=1&de=topo-mobile" class="mtc__pilula">Criar conta</NuxtLink>
    </div>
  </header>
</template>

<style scoped>
.mtc {
  display: none; position: relative; z-index: 20; height: 56px; padding: 0 16px 0 20px;
  align-items: center; justify-content: space-between; color: var(--nu-ink);
}
@media (max-width: 1023px) { .mtc { display: flex; } }
/* sobre o azul: o azul começa no alto da página e o topo vai por cima dele */
.mtc--azul { position: absolute; top: 0; left: 0; right: 0; color: var(--nu-white); }
.mtc__marca { display: block; padding: 6px 0; color: inherit; border-radius: var(--nu-r-tag); }
.mtc__marca:hover { color: inherit; }
.mtc__marca:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.mtc--azul .mtc__marca:focus-visible, .mtc--azul :is(.mtc__lupa, .mtc__avatar, .mtc__pilula):focus-visible { outline-color: var(--nu-white); }
.mtc__dir { display: flex; align-items: center; gap: 4px; }
.mtc__lupa {
  width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; color: inherit;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.mtc__lupa:hover { color: inherit; background: var(--nu-row-hover); }
.mtc--azul .mtc__lupa:hover { background: var(--nu-azul-botao); }
.mtc__lupa:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -2px; }
.mtc__avatar { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; }
.mtc__avatar span {
  width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-size: 14px; font-weight: var(--nu-w-medio);
  background: var(--nu-ink); color: var(--nu-white);
}
.mtc--azul .mtc__avatar span { background: var(--nu-white); color: var(--nu-ink); }
.mtc__avatar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -2px; }
.mtc__pilula {
  height: 36px; padding: 0 14px; border-radius: var(--nu-r-pill); display: inline-flex; align-items: center;
  background: var(--nu-ink); color: var(--nu-white); font-size: 14px; font-weight: var(--nu-w-medio); white-space: nowrap;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.mtc__pilula:hover { background: var(--nu-ink-hover); color: var(--nu-white); }
.mtc--azul .mtc__pilula { background: var(--nu-white); color: var(--nu-ink); box-shadow: var(--nu-azul-sombra-etiqueta); }
.mtc--azul .mtc__pilula:hover { background: var(--nu-blue-on-blue); color: var(--nu-ink); }
.mtc__pilula:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.mtc__cancelar {
  height: 44px; padding: 0 12px; margin-right: -12px; display: flex; align-items: center; border-radius: var(--nu-r-pill);
  font-size: 15px; font-weight: var(--nu-w-medio); color: inherit; transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.mtc__cancelar:hover { color: inherit; background: var(--nu-row-hover); }
.mtc--azul .mtc__cancelar:hover { background: var(--nu-azul-botao); }
.mtc__cancelar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -2px; }
.mtc--azul .mtc__cancelar:focus-visible { outline-color: var(--nu-white); }
</style>
