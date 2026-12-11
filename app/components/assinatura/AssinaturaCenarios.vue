<script setup lang="ts">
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
const props = withDefaults(defineProps<{
  /** origem da medição e do ?de= do quiz, até 24 caracteres */
  de: string
  titulo?: string
  texto?: string
}>(), {
  titulo: 'A sua carteira é boa? A gente testa em 2.000 cenários.',
  texto: 'A Aportou junta os seus bancos e simula a carteira nos próximos cinco anos, em 2.000 futuros possíveis. Você vê o caminho pessimista, o do meio e o otimista, em reais de hoje, e para de investir no escuro.',
})

const { perfil } = useMoldura()
const { origem } = useConvites()
const quiz = useQuizAssinatura()

const PONTOS = [
  '2.000 futuros para os próximos 5 anos',
  'O pessimista, o do meio e o otimista, em reais',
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
  <section ref="raiz" class="acn nu-cartao-b" aria-labelledby="acn-titulo">
    <div class="acn__texto">
      <p class="nu-secao__rotulo">Os 2.000 cenários</p>
      <h2 id="acn-titulo" class="acn__titulo">{{ titulo }}</h2>
      <p class="acn__dek">{{ texto }}</p>
      <ul class="acn__pontos">
        <li v-for="p in PONTOS" :key="p">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          {{ p }}
        </li>
      </ul>
      <NuBotaoSeta :to="destino" tamanho="m" class="acn__botao" :aria-haspopup="destino ? undefined : 'dialog'" @click="tocar">{{ rotulo }}</NuBotaoSeta>
    </div>

    <div class="acn__tela" aria-hidden="true">
      <p class="acn__tela-rotulo">Daqui a 5 anos</p>
      <HomeLeque tom="claro" />
      <p class="acn__tela-pe">2.000 cenários possíveis · ilustração do método</p>
    </div>
  </section>
</template>

<style scoped>
/* O cartão branco do canvas: o texto à esquerda, o painel creme com o leque à direita,
   no mesmo desenho da "tela do app" do Como funciona (HomeComoFunciona). */
.acn {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); align-items: stretch; gap: 12px;
  padding: 12px;
}
.acn__texto { display: flex; flex-direction: column; align-items: flex-start; gap: 0; padding: 28px 24px 28px 28px; }
.acn__titulo {
  margin: 10px 0 0; max-width: 24ch; color: var(--nu-ink);
  font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance;
}
.acn__dek { margin: 14px 0 0; max-width: 52ch; color: var(--nu-gray); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.6; }
.acn__pontos { display: grid; gap: 10px; margin: 22px 0 0; padding: 0; list-style: none; }
.acn__pontos li { display: flex; align-items: center; gap: 10px; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.35; }
.acn__pontos svg { flex: none; padding: 3px; box-sizing: content-box; border-radius: 50%; background: var(--nu-painel); color: var(--nu-blue-text); }
.acn__texto > .acn__botao { margin-top: 28px; }

.acn__tela {
  position: relative; display: flex; flex-direction: column; justify-content: space-between;
  min-height: 340px; padding: 18px 0 14px; overflow: hidden;
  border-radius: var(--nu-r-cartao-p); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio);
}
.acn__tela-rotulo { margin: 0 20px; color: var(--nu-blue-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.acn__tela-pe { margin: 0 20px; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.acn__tela :deep(.hlq) { aspect-ratio: auto; flex: 1; min-height: 0; margin: 8px 0; }

/* celular: o leque primeiro (é o que prende o olho), o texto e o botão embaixo, largo */
@media (max-width: 767px) {
  .acn { grid-template-columns: minmax(0, 1fr); }
  .acn__tela { order: -1; min-height: 0; aspect-ratio: 16 / 11; }
  .acn__texto { padding: 18px 10px 14px; }
  .acn__texto > .acn__botao { align-self: stretch; margin-top: 24px; }
  .acn__titulo { max-width: none; }
}
</style>
