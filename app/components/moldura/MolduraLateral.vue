<script setup lang="ts">
// A lateral do computador (07/12/2026, "A regra do formato": uma moldura só
// para o site todo). Creme, 264px, presa na altura da tela: a marca, o campo
// "Buscar ⌘K", o menu curto e, embaixo dele, o que muda com quem vê:
//  - quem assina: o cartão do Patrimônio (com o QR do WhatsApp abaixo de um
//    fio), as Conversas, as Contas e o menu da pessoa (ZHomeLogada);
//  - visitante: o convite "Veja sua carteira", a linha "No seu ChatGPT ou
//    Claude" e o Entrar (ZHomeVisitante);
//  - conta sem assinatura: o mesmo convite, com o botão para a carteira (o
//    muro com a oferta) e o menu da pessoa. NADA de carteira, nem de exemplo
//    (veto do dono, 07/12/2026);
//  - entrou e a assinatura ainda não chegou: o esqueleto do cartão.
// O menu e os links saem no HTML do servidor (o Google segue a lateral como
// seguia o header). Os dados da pessoa nunca: chegam pelo cliente.
import { itemAceso, menuDaLateral } from '~/utils/moldura'

const route = useRoute()
const { perfil, logado } = useMoldura()
const menu = computed(() => menuDaLateral(logado.value))
// na /busca o campo fica aceso (Y1Busca: borda e anel azuis). A classe sai do
// caminho, e não do router-link-active: com ?q= o RouterLink podia sair diferente
// no servidor e no cliente (aviso de hidratação na classe).
const naBusca = computed(() => route.path === '/busca')

// ⌘K (Ctrl+K fora do Mac) leva à busca de qualquer página, como o campo promete
function atalho(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    void navigateTo('/busca')
  }
}
onMounted(() => window.addEventListener('keydown', atalho))
onBeforeUnmount(() => window.removeEventListener('keydown', atalho))
</script>

<template>
  <aside class="nmo-lado" aria-label="Navegação da Aportou">
    <div class="mla">
      <NuxtLink to="/" class="mla__marca" aria-label="Aportou, início">
        <MarcaAportou :altura="26" />
      </NuxtLink>

      <NuxtLink
        to="/busca" class="mla__busca" :class="{ 'mla__busca--aceso': naBusca }" active-class="" exact-active-class=""
        :aria-current="naBusca ? 'page' : undefined" aria-label="Buscar ativo, tese ou guia (atalho ⌘K)"
      >
        <MolduraIcone nome="buscar" :tamanho="16" />
        <span class="mla__busca-txt">Buscar</span>
        <kbd class="mla__kbd" aria-hidden="true">⌘K</kbd>
      </NuxtLink>

      <nav class="mla__nav" aria-label="Principal">
        <NuxtLink
          v-for="item in menu" :key="item.to" :to="item.to" class="mla__item"
          :class="{ 'mla__item--aceso': itemAceso(route.path, item) }"
          :aria-current="itemAceso(route.path, item) ? 'page' : undefined"
        >
          <MolduraIcone :nome="item.icone" />{{ item.rotulo }}
        </NuxtLink>
      </nav>

      <template v-if="perfil === 'assinante'">
        <MolduraPatrimonio />
        <MolduraConversas />
        <div class="mla__vao" />
        <MolduraContas />
        <div class="mla__fio" />
        <MolduraPessoa />
      </template>
      <template v-else-if="perfil === 'carregando'">
        <!-- o snapshot da assinatura está chegando: o cartão em esqueleto, sem número nem convite -->
        <div class="mla__esq" aria-hidden="true">
          <NuSkeleton width="72px" height="12px" radius="pill" />
          <NuSkeleton width="150px" height="22px" radius="chip" />
          <NuSkeleton width="100%" height="5px" radius="pill" />
          <NuSkeleton width="130px" height="12px" radius="pill" />
        </div>
        <div class="mla__vao" />
        <div class="mla__fio" />
        <MolduraPessoa />
      </template>
      <template v-else>
        <MolduraConvite :conta="perfil === 'conta'" />
        <div class="mla__vao" />
        <NuxtLink v-if="perfil === 'visitante'" to="/login" class="mla__entrar">Entrar</NuxtLink>
        <template v-else>
          <div class="mla__fio" />
          <MolduraPessoa />
        </template>
      </template>
    </div>
  </aside>
</template>

<style scoped>
/* A coluna inteira fica presa à tela e rola por dentro quando a tela é baixa */
.nmo-lado {
  position: sticky; top: 0; align-self: flex-start; flex: none;
  width: var(--nu-lateral-w); height: 100vh; height: 100dvh;
  background: var(--nu-lateral); border-right: 1px solid var(--nu-lateral-fio);
  overflow-y: auto; overscroll-behavior: contain;
}
@media (max-width: 1023px) { .nmo-lado { display: none; } }
.mla { min-height: 100%; padding: 24px 16px 20px; display: flex; flex-direction: column; gap: 18px; }

.mla__marca { align-self: flex-start; display: block; padding: 2px 8px 0; color: var(--nu-ink); border-radius: var(--nu-r-tag); }
.mla__marca:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.mla__busca {
  display: flex; align-items: center; gap: 8px; height: 38px; padding: 0 8px 0 12px; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-lateral-fio); background: var(--nu-white); color: var(--nu-lateral-texto); font-size: 14px;
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.mla__busca:hover { color: var(--nu-lateral-texto); border-color: var(--nu-line); box-shadow: var(--nu-cartao-anel); }
.mla__busca:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.mla__busca--aceso, .mla__busca--aceso:hover { border-color: var(--nu-blue); color: var(--nu-ink); font-weight: var(--nu-w-medio); box-shadow: var(--nu-busca-anel); }
.mla__busca-txt { flex: 1; text-align: left; }
.mla__kbd { font-family: inherit; font-size: 12px; font-weight: var(--nu-w-medio); color: var(--nu-lateral-texto); background: var(--nu-lateral-kbd); border-radius: var(--nu-r-tag); padding: 3px 7px; }

.mla__nav { display: flex; flex-direction: column; gap: 2px; font-size: 15px; }
.mla__item {
  display: flex; align-items: center; gap: 12px; height: 38px; padding: 0 12px; border-radius: var(--nu-r-chip);
  color: var(--nu-lateral-texto); font-weight: var(--nu-w-texto);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.mla__item:hover { color: var(--nu-ink); background: color-mix(in srgb, var(--nu-white) 55%, transparent); }
.mla__item--aceso, .mla__item--aceso:hover { background: var(--nu-white); color: var(--nu-ink); font-weight: var(--nu-w-medio); box-shadow: var(--nu-cartao-anel); }
.mla__item:active { transform: scale(.985); }
.mla__item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -1px; }

.mla__esq {
  display: flex; flex-direction: column; gap: 10px; padding: 14px; border-radius: var(--nu-r-lateral);
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
}
.mla__vao { flex: 1; }
.mla__fio { height: 1px; background: var(--nu-lateral-fio); margin: 0 8px; }
.mla__entrar {
  height: 40px; flex: none; display: flex; align-items: center; justify-content: center; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-line); font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-ink);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.mla__entrar:hover { background: var(--nu-white); color: var(--nu-ink); }
.mla__entrar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .mla__item, .mla__busca, .mla__entrar { transition: none; } }
</style>
