<script setup lang="ts">
// O menu da pessoa no pé da lateral (ZHomeLogada): a inicial, o primeiro nome e
// a seta; abre para cima com Minha carteira, Configurações e Sair (os itens do
// menu da conta do topo antigo, NuTopoConta). Escape e clique fora fecham, e o
// foco volta ao botão.
const { initial, firstName, clearSession } = useAuthState()
const aberto = ref(false)
const raiz = ref<HTMLElement | null>(null)
const botao = ref<HTMLButtonElement | null>(null)
const menuId = useId()
const route = useRoute()

function fechar(devolver = false) {
  aberto.value = false
  if (devolver) botao.value?.focus()
}
function fora(e: MouseEvent) { if (raiz.value && !raiz.value.contains(e.target as Node)) fechar() }
function tecla(e: KeyboardEvent) { if (e.key === 'Escape') fechar(true) }
watch(aberto, (a) => {
  if (!import.meta.client) return
  if (a) {
    document.addEventListener('click', fora, true)
    document.addEventListener('keydown', tecla)
    void nextTick(() => raiz.value?.querySelector<HTMLElement>('[role="menuitem"]')?.focus())
  }
  else {
    document.removeEventListener('click', fora, true)
    document.removeEventListener('keydown', tecla)
  }
})
watch(() => route.fullPath, () => fechar())
onBeforeUnmount(() => {
  if (!import.meta.client) return
  document.removeEventListener('click', fora, true)
  document.removeEventListener('keydown', tecla)
})

async function sair() {
  fechar()
  clearSession()
  await navigateTo('/')
}
</script>

<template>
  <div ref="raiz" class="mps">
    <Transition name="mps">
      <div v-if="aberto" :id="menuId" class="mps__menu" role="menu" aria-label="Sua conta">
        <NuxtLink to="/carteira" role="menuitem" class="mps__item" @click="fechar()">Minha carteira</NuxtLink>
        <NuxtLink to="/conta" role="menuitem" class="mps__item" @click="fechar()">Configurações</NuxtLink>
        <div class="mps__div" role="separator" />
        <button type="button" role="menuitem" class="mps__item mps__item--sair" @click="sair">Sair</button>
      </div>
    </Transition>
    <button
      ref="botao" type="button" class="mps__botao" aria-haspopup="menu" :aria-expanded="aberto" :aria-controls="aberto ? menuId : undefined"
      @click="aberto = !aberto"
    >
      <span class="mps__inicial" aria-hidden="true">{{ initial }}</span>
      <span class="mps__nome" data-clarity-mask="true">{{ firstName ?? 'Sua conta' }}</span>
      <MolduraIcone nome="abaixo" :tamanho="16" class="mps__seta" />
    </button>
  </div>
</template>

<style scoped>
.mps { position: relative; }
.mps__botao {
  display: flex; align-items: center; gap: 10px; width: 100%; padding: 4px 8px; border: 0; border-radius: var(--nu-r-chip); background: transparent;
  cursor: pointer; font: inherit; color: var(--nu-ink); text-align: left;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.mps__botao:hover, .mps__botao[aria-expanded="true"] { background: color-mix(in srgb, var(--nu-white) 60%, transparent); }
.mps__botao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 0; }
.mps__inicial { width: 32px; height: 32px; flex: none; border-radius: 50%; background: var(--nu-ink); color: var(--nu-white); font-size: 13px; font-weight: var(--nu-w-medio); display: grid; place-items: center; }
.mps__nome { flex: 1; min-width: 0; font-size: 14px; font-weight: var(--nu-w-texto); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mps__seta { color: var(--nu-lateral-texto); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.mps__botao[aria-expanded="true"] .mps__seta { transform: rotate(180deg); }
.mps__menu {
  position: absolute; left: 0; right: 0; bottom: calc(100% + 8px); z-index: 5; padding: 8px;
  display: flex; flex-direction: column; gap: 2px; border-radius: var(--nu-r-lateral); background: var(--nu-white); box-shadow: var(--nu-shadow-float);
  transform-origin: 50% 100%;
}
.mps__item {
  display: flex; align-items: center; width: 100%; min-height: 40px; padding: 0 12px; border: 0; border-radius: var(--nu-r-chip); background: transparent;
  font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-ink); text-align: left; cursor: pointer;
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.mps__item:hover { background: var(--nu-row-hover); color: var(--nu-ink); }
.mps__item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.mps__item--sair, .mps__item--sair:hover { color: var(--nu-red-text); }
.mps__item--sair:hover { background: var(--nu-red-bg); }
.mps__div { height: 1px; margin: 4px 8px; background: var(--nu-line-2); }
.mps-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-lenta) var(--nu-ease-saida); }
.mps-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-cor); }
.mps-enter-from { opacity: 0; transform: translateY(6px) scale(.985); }
.mps-leave-to { opacity: 0; transform: translateY(4px); }
@media (prefers-reduced-motion: reduce) { .mps-enter-active, .mps-leave-active, .mps__seta, .mps__botao { transition: none; } }
</style>
