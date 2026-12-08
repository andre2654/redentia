<script setup lang="ts">
// A folha do Explorar no celular (a barra de baixo, MolduraBarraCel): a busca,
// o menu curto que não cabe na barra e o que morava nos menus Ferramentas (14
// itens) e Informações (6) do header antigo, nos mesmos grupos e com as mesmas
// descrições (utils/topo.ts). Nenhuma página fica sem caminho no celular.
// Tela cheia sobre a página, Tab preso, Escape fecha e o foco volta à barra
// (useModalA11y). Sem sessão, os destinos que pedem login ficam de fora.
import { gruposDoExplorar } from '~/utils/moldura'

const props = defineProps<{ aberto: boolean }>()
const emit = defineEmits<{ fechar: [] }>()
const { clearSession } = useAuthState()
// a sessão que a moldura desenhou (useMoldura): igual no servidor e na hidratação
const { logado: isAuthenticated } = useMoldura()
const grupos = computed(() => gruposDoExplorar(isAuthenticated.value))

const caixa = ref<HTMLElement | null>(null)
const aberto = computed(() => props.aberto)
useModalA11y(caixa, aberto)

function tecla(e: KeyboardEvent) { if (e.key === 'Escape') emit('fechar') }
watch(aberto, (a) => {
  if (!import.meta.client) return
  document.documentElement.style.overflow = a ? 'hidden' : ''
  if (a) document.addEventListener('keydown', tecla)
  else document.removeEventListener('keydown', tecla)
})
onBeforeUnmount(() => {
  if (!import.meta.client) return
  document.removeEventListener('keydown', tecla)
  if (props.aberto) document.documentElement.style.overflow = ''
})
async function sair() {
  emit('fechar')
  clearSession()
  await navigateTo('/')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="mex">
      <div v-if="aberto" ref="caixa" class="mex" role="dialog" aria-modal="true" aria-labelledby="mex-titulo" tabindex="-1">
        <div class="mex__topo">
          <p id="mex-titulo" class="mex__titulo">Explorar</p>
          <button type="button" class="mex__fechar" aria-label="Fechar" @click="emit('fechar')">
            <MolduraIcone nome="fechar" :tamanho="20" />
          </button>
        </div>
        <div class="mex__rolo">
          <NuxtLink to="/busca" class="mex__busca" @click="emit('fechar')">
            <MolduraIcone nome="buscar" :tamanho="18" />Buscar ativo, tese ou guia
          </NuxtLink>
          <section v-for="g in grupos" :key="g.titulo" class="mex__grupo" :aria-label="g.titulo">
            <p class="mex__grupo-titulo">{{ g.titulo }}</p>
            <NuxtLink v-for="i in g.itens" :key="i.to" :to="i.to" class="mex__item" @click="emit('fechar')">
              <span class="mex__item-txt">
                <span class="mex__item-nome">{{ i.rotulo }}<span v-if="i.tag" class="mex__tag">{{ i.tag }}</span></span>
                <span v-if="i.desc" class="mex__item-desc">{{ i.desc }}</span>
              </span>
              <MolduraIcone nome="seta" :tamanho="16" class="mex__seta" />
            </NuxtLink>
          </section>
          <div class="mex__pe">
            <template v-if="isAuthenticated">
              <NuxtLink to="/conta" class="mex__cta" @click="emit('fechar')">Configurações</NuxtLink>
              <button type="button" class="mex__cta mex__cta--sair" @click="sair">Sair</button>
            </template>
            <NuxtLink v-else to="/login" class="mex__cta" @click="emit('fechar')">Entrar</NuxtLink>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.mex { position: fixed; inset: 0; z-index: 100; display: flex; flex-direction: column; background: var(--nu-page); outline: none; }
.mex__topo { display: flex; align-items: center; justify-content: space-between; flex: none; height: 56px; padding: 0 8px 0 20px; border-bottom: 1px solid var(--nu-lateral-fio); }
.mex__titulo { margin: 0; font-size: 17px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.mex__fechar { width: 44px; height: 44px; border: 0; border-radius: 50%; background: transparent; color: var(--nu-ink); display: grid; place-items: center; cursor: pointer; }
.mex__fechar:hover { background: var(--nu-row-hover); }
.mex__fechar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -2px; }
.mex__rolo { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 16px 20px calc(24px + env(safe-area-inset-bottom)); }
.mex__busca {
  display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 16px; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-lateral-fio); background: var(--nu-white); color: var(--nu-lateral-texto); font-size: 16px;
}
.mex__busca:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.mex__grupo { margin-top: 24px; display: flex; flex-direction: column; }
.mex__grupo-titulo { margin: 0 0 6px; font-size: 13px; font-weight: var(--nu-w-medio); color: var(--nu-lateral-texto); }
.mex__item {
  display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 10px 2px; border-bottom: 1px solid var(--nu-lateral-fio); color: var(--nu-ink);
}
.mex__item:hover { color: var(--nu-ink); }
.mex__item:hover .mex__seta { transform: translateX(2px); color: var(--nu-ink); }
.mex__item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: var(--nu-r-tag); }
.mex__item-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.mex__item-nome { font-size: 16px; font-weight: var(--nu-w-medio); display: flex; align-items: center; gap: 8px; }
.mex__item-desc { font-size: 13px; line-height: 1.35; color: var(--nu-lateral-texto); }
.mex__tag { font-size: 11px; font-weight: var(--nu-w-medio); color: var(--nu-blue-text); background: var(--nu-blue-bg); border-radius: var(--nu-r-tag-p); padding: 1px 6px; }
.mex__seta { color: var(--nu-placeholder); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.mex__pe { display: flex; gap: 8px; margin-top: 28px; }
.mex__cta {
  flex: 1; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-line); background: transparent; font: inherit; font-size: 15px; font-weight: var(--nu-w-medio); color: var(--nu-ink); cursor: pointer;
}
.mex__cta:hover { background: var(--nu-white); color: var(--nu-ink); }
.mex__cta:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.mex__cta--sair, .mex__cta--sair:hover { color: var(--nu-red-text); }
.mex-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-lenta) var(--nu-ease-saida); }
.mex-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-cor); }
.mex-enter-from, .mex-leave-to { opacity: 0; transform: translateY(24px); }
@media (prefers-reduced-motion: reduce) { .mex-enter-active, .mex-leave-active { transition: opacity var(--nu-dur-rapida) linear; } .mex-enter-from, .mex-leave-to { transform: none; } }
</style>
