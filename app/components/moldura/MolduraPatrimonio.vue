<script setup lang="ts">
// O cartão do Patrimônio na lateral de quem assina (ZHomeLogada, W4): o valor,
// a barra fina por classe, a variação do dia e, abaixo de um fio, o QR com
// "WhatsApp · Abrir aqui". O patrimônio é o que se lê primeiro.
//
// O DADO: o mesmo GET /portfolio/today que a régua do topo lia
// (useCarteiraNoTopo), no cliente e depois de montar; nada entra no HTML do
// servidor. A barra por classe só conta o que o /today precifica (a renda fixa
// que ele não marca fica de fora: ver o contrato da moldura).
// O OLHO: os R$ seguem o olho do Agora (useValoresVisiveis): abrem escondidos e
// o "mostrar" vale para a visita. A porcentagem nunca se esconde.
import { linhaDoDiaNoCartao, reais } from '~/utils/moldura'
import { linkDoWhatsapp } from '~/utils/converse'

const { carteira, estado, carregar } = useCarteiraNoTopo()
const { visiveis, alternar } = useValoresVisiveis()
onMounted(() => { void carregar() })

const pronto = computed(() => estado.value === 'pronto' && !!carteira.value)
const total = computed(() => carteira.value?.total ?? null)
const dia = computed(() => {
  const d = carteira.value?.dia
  return linhaDoDiaNoCartao(d?.diaValor ?? null, d?.carteiraPct ?? null)
})
const diaTexto = computed(() => {
  const d = dia.value
  if (!d) return null
  if (visiveis.value) return d.texto
  // escondido: o R$ vira bolinhas e a porcentagem fica
  return d.texto.replace(/[+−]?R\$ [\d.,]+/, (m) => `${m.startsWith('+') ? '+' : m.startsWith('−') ? '−' : ''}R$ ••••`)
})
const zap = linkDoWhatsapp() ?? 'https://wa.me/5511940804337'
</script>

<template>
  <div class="mpt">
    <div class="mpt__topo">
      <NuxtLink to="/carteira" class="mpt__link">
        <span class="mpt__rotulo">Patrimônio</span>
        <template v-if="pronto">
          <span class="mpt__valor" data-clarity-mask="true">{{ total !== null && visiveis ? reais(total) : 'R$ ••••••' }}</span>
          <span v-if="carteira!.classes.length" class="mpt__barra" role="img" :aria-label="`Por classe: ${carteira!.classes.map((c) => `${c.classe} ${Math.round(c.fracao * 100)}%`).join(', ')}`">
            <span v-for="c in carteira!.classes" :key="c.classe" :style="{ flex: c.fracao, background: c.cor }" />
          </span>
          <span v-if="diaTexto" class="mpt__dia" :class="`mpt__dia--${dia!.dir}`" data-clarity-mask="true">{{ diaTexto }}</span>
        </template>
        <template v-else-if="estado === 'sem'">
          <span class="mpt__vazio">Conecte os seus bancos para ver o total aqui.</span>
        </template>
        <template v-else>
          <span class="mpt__esq" aria-hidden="true">
            <NuSkeleton width="150px" height="22px" radius="chip" />
            <NuSkeleton width="100%" height="5px" radius="pill" />
            <NuSkeleton width="130px" height="12px" radius="pill" />
          </span>
          <span class="nu-sr-only">Carregando o patrimônio</span>
        </template>
      </NuxtLink>
      <button
        v-if="pronto" type="button" class="mpt__olho" :aria-pressed="visiveis"
        :aria-label="visiveis ? 'Esconder valores' : 'Mostrar valores'" :title="visiveis ? 'Esconder valores' : 'Mostrar valores'" @click="alternar"
      >
        <MolduraIcone :nome="visiveis ? 'olho' : 'olho-fechado'" :tamanho="16" />
      </button>
    </div>
    <div class="mpt__fio" />
    <a :href="zap" target="_blank" rel="noopener" class="mpt__zap">
      <MolduraQr />
      <span class="mpt__zap-txt">
        <span class="mpt__zap-nome"><span class="mpt__zap-bola"><MolduraIcone nome="whatsapp" :tamanho="15" /></span>WhatsApp</span>
        <span class="mpt__zap-abrir">Abrir aqui<MolduraIcone nome="seta-fora" :tamanho="12" /></span>
      </span>
    </a>
  </div>
</template>

<style scoped>
.mpt {
  display: flex; flex-direction: column; gap: 12px; padding: 14px; border-radius: var(--nu-r-lateral);
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
}
.mpt__topo { position: relative; }
.mpt__link { display: flex; flex-direction: column; gap: 8px; border-radius: var(--nu-r-chip); color: var(--nu-ink); }
.mpt__link:hover { color: var(--nu-ink); }
.mpt__link:hover .mpt__valor { color: var(--nu-blue-text); }
.mpt__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 4px; }
.mpt__rotulo { font-size: 13px; color: var(--nu-lateral-texto); }
.mpt__valor { font-size: 22px; font-weight: var(--nu-w-medio); letter-spacing: -0.02em; line-height: 1; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.mpt__barra { display: flex; gap: 2px; height: 5px; }
.mpt__barra span:first-child { border-radius: 999px 0 0 999px; }
.mpt__barra span:last-child { border-radius: 0 999px 999px 0; }
.mpt__barra span:only-child { border-radius: 999px; }
.mpt__dia { font-size: 13px; font-weight: var(--nu-w-medio); color: var(--nu-lateral-texto); }
.mpt__dia--up { color: var(--nu-green-text); }
.mpt__dia--down { color: var(--nu-red-text); }
.mpt__vazio { font-size: 13px; line-height: 1.4; color: var(--nu-lateral-texto); }
.mpt__esq { display: flex; flex-direction: column; gap: 10px; }
.mpt__olho {
  position: absolute; top: -6px; right: -6px; width: 30px; height: 30px; border: 0; border-radius: 50%; padding: 0; cursor: pointer;
  display: grid; place-items: center; background: transparent; color: var(--nu-lateral-texto);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.mpt__olho:hover { background: var(--nu-row-hover); color: var(--nu-ink); }
.mpt__olho:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 0; }
.mpt__fio { height: 1px; background: var(--nu-lateral-fio); }
.mpt__zap { display: flex; align-items: center; gap: 10px; border-radius: var(--nu-r-chip); color: var(--nu-ink); }
.mpt__zap:hover { color: var(--nu-ink); }
.mpt__zap:hover .mpt__zap-abrir { color: var(--nu-blue-hover); text-decoration: underline; text-underline-offset: 3px; }
.mpt__zap:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.mpt__zap-txt { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.mpt__zap-nome { display: flex; align-items: center; gap: 6px; font-size: 13.5px; font-weight: var(--nu-w-medio); line-height: 1.25; white-space: nowrap; }
.mpt__zap-bola { width: 22px; height: 22px; flex: none; border-radius: 50%; background: var(--nu-whatsapp-fundo); display: grid; place-items: center; }
.mpt__zap-abrir { display: flex; align-items: center; gap: 4px; margin-top: 2px; font-size: 12.5px; font-weight: var(--nu-w-medio); color: var(--nu-blue); white-space: nowrap; }
</style>
