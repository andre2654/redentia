<script setup lang="ts">
// A barra de baixo do celular (ZHomeLogada_cel, W4: "no celular o cartão vira
// o item WhatsApp na barra de baixo"). Quatro itens: Início, Carteira (ou
// Calculadoras, sem sessão), Explorar e WhatsApp. O Explorar abre a folha com
// o resto do site (MolduraExplorar): o que morava nos menus Ferramentas e
// Informações do header antigo. Presa no pé, 64px mais a área segura do
// aparelho; a coluna de conteúdo desconta essa altura (layouts/default.vue).
import { barraDoCelular, itemAceso } from '~/utils/moldura'
import { linkDoWhatsapp } from '~/utils/converse'

const route = useRoute()
const { isAuthenticated } = useAuthState()
const itens = computed(() => barraDoCelular(isAuthenticated.value))
const zap = linkDoWhatsapp() ?? 'https://wa.me/5511940804337'
const explorar = ref(false)
watch(() => route.fullPath, () => { explorar.value = false })
</script>

<template>
  <nav class="nmo-barra mbc" aria-label="Navegação do celular">
    <template v-for="item in itens" :key="item.to">
      <button
        v-if="item.icone === 'explorar'" type="button" class="mbc__item" :class="{ 'mbc__item--aceso': explorar }"
        aria-haspopup="dialog" :aria-expanded="explorar" @click="explorar = true"
      >
        <MolduraIcone nome="explorar" :tamanho="22" />{{ item.rotulo }}
      </button>
      <a v-else-if="item.icone === 'whatsapp'" :href="zap" target="_blank" rel="noopener" class="mbc__item" aria-label="Abrir a Aportou no WhatsApp">
        <MolduraIcone nome="whatsapp" :tamanho="22" />{{ item.rotulo }}
      </a>
      <NuxtLink
        v-else :to="item.to" class="mbc__item" :class="{ 'mbc__item--aceso': !explorar && itemAceso(route.path, item) }"
        :aria-current="itemAceso(route.path, item) ? 'page' : undefined"
      >
        <MolduraIcone :nome="item.icone" :tamanho="22" />{{ item.rotulo }}
      </NuxtLink>
    </template>
  </nav>
  <MolduraExplorar :aberto="explorar" @fechar="explorar = false" />
</template>

<style scoped>
.mbc {
  display: none; position: fixed; z-index: 44; left: 0; right: 0; bottom: 0;
  height: calc(64px + env(safe-area-inset-bottom)); padding-bottom: env(safe-area-inset-bottom);
  background: var(--nu-white); border-top: 1px solid var(--nu-lateral-fio); align-items: stretch;
}
@media (max-width: 1023px) { .mbc { display: flex; } }
.mbc__item {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
  border: 0; background: transparent; padding: 0; cursor: pointer; font: inherit;
  color: var(--nu-lateral-texto); font-size: 11px; font-weight: var(--nu-w-medio);
  transition: color var(--nu-dur-media) var(--nu-ease-cor);
}
.mbc__item:hover { color: var(--nu-ink); }
.mbc__item--aceso, .mbc__item--aceso:hover { color: var(--nu-ink); }
.mbc__item:active { transform: scale(.96); }
.mbc__item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -4px; border-radius: 12px; }
</style>
