<script setup lang="ts">
import { linkDoWhatsapp } from '~/utils/converse'
import { medirNaVercel } from '~/utils/funilVercel'
// O convite dos 2.000 cenários (10/12/2026, pedido do dono: "acho forte a parte
// dos cenários, que testamos em 2k de cenários, mas mostramos pouco e usamos
// pouco como CTA"). O leque (HomeLeque, a ilustração do método) morava só no
// cartão do meio do "Como funciona", dentro da sanfona fechada da home. Aqui
// ele vira a chamada: a pergunta de quem não sabe se a carteira é boa, o leque
// grande ao lado e um botão só.
//
// Mora no fim da conta do preço teto (a entrada de mais da metade das visitas)
// e na home aberta, antes da sanfona. O destino depende de quem olha:
//  - visitante: o quiz pelo /assinar (?quiz=1&de=…), como os outros convites;
//  - conta sem assinatura: o quiz abre ali mesmo (vive no layout);
//  - quem assina: a própria carteira, onde o leque de verdade já roda.
// Sem preço, sem cartão e sem cobrança (decisões do dono de 10/12). Mede a
// vista (uma vez por página) e o toque no GA4, com a origem.
//
// Visual (13/12/2026, a volta ao site de 07/12): o cartão creme do "Como
// funciona" (HomeComoFunciona), com a tela carvão e o leque em tom carvão. O
// perfil vem do useConvites, como nas outras chamadas do site; quem entrou tem
// o snapshot da assinatura lido depois de montar (até lá, na dúvida, conta como
// quem assina e o botão leva à carteira, que tem o muro).
const props = withDefaults(defineProps<{
  /** origem da medição e do ?de= do quiz, até 24 caracteres */
  de: string
  /** Mesmo fecho da home, sem o cartão ilustrado. */
  fecho?: boolean
  titulo?: string
  texto?: string
}>(), {
  titulo: 'A sua carteira é boa? A gente testa em 2.000 cenários.',
  texto: 'A Aportou junta os seus bancos e simula a carteira nos próximos cinco anos, em 2.000 cenários possíveis. Você vê o caminho pessimista, o do meio e o otimista, em reais de hoje, e para de investir no escuro.',
})

const { perfil, origem } = useConvites()
const { isAuthenticated } = useAuthState()
const assinatura = useAssinatura()
const quiz = useQuizAssinatura()

const whatsapp = linkDoWhatsapp(undefined, 'Como está minha carteira hoje?')
const PONTOS = [
  '2.000 cenários para os próximos 5 anos',
  'Pergunte sobre sua carteira no WhatsApp',
  'Só leitura, pelo Open Finance',
]

const rotulo = computed(() => (perfil.value === 'assinante' ? 'Ver os meus cenários' : 'Testar a minha carteira'))
const destino = computed(() => {
  if (perfil.value === 'assinante') return '/carteira'
  if (perfil.value === 'visitante') return `/assinar?quiz=1&de=${props.de}`
  return undefined
})

function medir(evento: string) {
  if (import.meta.server) return
  ;(window as any).gtag?.('event', evento, { origem: props.de, perfil: perfil.value })
  medirNaVercel(evento, { origem: props.de, perfil: perfil.value })
}

function tocar() {
  medir('cenarios_convite_click')
  if (!destino.value) quiz.abrir(origem(props.de))
}

const raiz = ref<HTMLElement | null>(null)
let olho: IntersectionObserver | null = null
onMounted(() => {
  if (isAuthenticated.value && !assinatura.carregado.value) void assinatura.carregar()
  if (!raiz.value || typeof IntersectionObserver === 'undefined') return
  olho = new IntersectionObserver((entradas) => {
    if (!entradas.some((e) => e.isIntersecting)) return
    medir('cenarios_convite_view')
    olho?.disconnect()
    olho = null
  }, { threshold: 0.4 })
  olho.observe(raiz.value)
})
onBeforeUnmount(() => olho?.disconnect())
</script>

<template>
  <div v-if="fecho" ref="raiz">
    <NuFecho titulo="Sua carteira em 2.000 cenários">
      <NuxtLink v-if="destino" :to="destino" @click="tocar">{{ rotulo }} <HomeNovaSeta /></NuxtLink>
      <button v-else type="button" aria-haspopup="dialog" @click="tocar">{{ rotulo }} <HomeNovaSeta /></button>
    </NuFecho>
  </div>
  <section v-else ref="raiz" class="acn" aria-labelledby="acn-titulo">
    <div class="acn__texto">
      <NuEyebrow como="p">Os 2.000 cenários</NuEyebrow>
      <h2 id="acn-titulo" class="acn__titulo">{{ titulo }}</h2>
      <p class="acn__dek">{{ texto }}</p>
      <ul class="acn__pontos">
        <li v-for="p in PONTOS" :key="p">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          {{ p }}
        </li>
      </ul>
      <NuBotaoSeta :to="destino" tamanho="m" class="acn__botao" :aria-haspopup="destino ? undefined : 'dialog'" @click="tocar">{{ rotulo }}</NuBotaoSeta>
      <a v-if="assinatura.ent.value?.whatsapp_conversa && whatsapp && perfil === 'assinante' && de !== 'inicio-cenarios'" :href="whatsapp" target="_blank" rel="noopener noreferrer" class="acn__whatsapp"
        @click="medirNaVercel('whatsapp_abrir', { origem: de })">Perguntar no WhatsApp ↗</a>
    </div>

    <div class="acn__tela" aria-hidden="true">
      <p class="acn__tela-rotulo">Daqui a 5 anos</p>
      <HomeLeque tom="carvao" />
      <p class="acn__tela-pe">2.000 cenários possíveis · ilustração do método</p>
    </div>
  </section>
</template>

<style scoped>
/* O cartão creme do "Como funciona" (HomeComoFunciona): faixa quente, raio 28,
   a sombra de fio; o texto à esquerda e, à direita, a tela carvão do app com o
   leque, no raio concêntrico (o do cartão menos o respiro de 12 px). */
.acn {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); align-items: stretch; gap: 12px;
  padding: 12px; border-radius: var(--nu-r-card); background: var(--nu-band); box-shadow: var(--nu-shadow-quente);
}
.acn__texto { display: flex; flex-direction: column; align-items: flex-start; padding: 28px 24px 28px 28px; }
.acn__titulo {
  margin: 18px 0 0; max-width: 24ch; color: var(--nu-ink);
  font-size: var(--nu-fs-h3); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1.1; text-wrap: balance;
}
.acn__dek { margin: 16px 0 0; max-width: 52ch; color: var(--nu-gray-3); font-size: 16.5px; font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.5; }
.acn__pontos { display: grid; gap: 10px; margin: 22px 0 0; padding: 0; list-style: none; }
.acn__pontos li { display: flex; align-items: center; gap: 10px; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.35; }
.acn__pontos svg { flex: none; padding: 3px; box-sizing: content-box; border-radius: 50%; background: var(--nu-ink); color: var(--nu-white); }
.acn__texto > .acn__botao { margin-top: 28px; }

.acn__whatsapp { display: inline-flex; min-height: 44px; align-items: center; margin-top: 6px; color: var(--nu-ink); text-underline-offset: 4px; }
.acn__whatsapp:hover { color: var(--nu-blue); }
.acn__tela {
  position: relative; display: flex; flex-direction: column; justify-content: space-between;
  min-height: 340px; padding: 16px 0 12px; overflow: hidden;
  border-radius: calc(var(--nu-r-card) - 12px); background: var(--nu-ink); color: var(--nu-white);
}
.acn__tela-rotulo { margin: 0 18px; color: var(--nu-blue-soft); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.acn__tela-pe { margin: 0 18px; color: var(--nu-on-dark-2); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.acn__tela :deep(.hlq) { aspect-ratio: auto; flex: 1; min-height: 0; margin: 6px 0; }

/* celular: o leque primeiro (é o que prende o olho), o texto e o botão embaixo, largo */
@media (max-width: 767px) {
  .acn { grid-template-columns: minmax(0, 1fr); }
  .acn__tela { order: -1; min-height: 0; aspect-ratio: 16 / 12; }
  .acn__texto { padding: 18px 10px 20px; }
  .acn__texto > .acn__botao { align-self: stretch; margin-top: 24px; }
  .acn__titulo { max-width: none; }
}
</style>
