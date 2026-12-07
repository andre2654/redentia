<script setup lang="ts">
// Miolo da carteira — usado APENAS pela página /carteira. A página é um
// wrapper fino que cuida de auth, assinatura e SEO.
//
// A MOLDURA NOVA (07/12/2026, K1Carteira): com carteira, o azul de borda a
// borda, a conversa e as abas (K1Carteira, que distribui pelas abas tudo o que
// a página mostrava em fila). Sem Open Finance conectado a página VIRA o
// convite (CarteiraVazia). Seção sem dado real não renderiza. Nunca número
// inventado.
//
// DE ONDE VEM: o payload do /portfolio (useCarteira, na página) e a resposta de
// GET /me/carteira/visao (o motor de avisos, a renda, o imposto e os riscos).
// Com a flag do servidor desligada para a pessoa (404 visao_desligada) ou sem
// resposta, a K1Carteira segue sem as partes que dependem da visão. No dev,
// ?cenario= força o mock da visão (normal, calmo, velho, semgasto).
import type { CarteiraPayload } from '~/types/carteira'
import type { CarteiraVisao } from '~/types/carteiraVisao'
import { visaoMock, type CenarioVisao } from '~/dev/carteiraVisaoMock'
import { marcaNaResposta } from '~/utils/carteiraVisao'
import { marcaNoTexto } from '~/utils/marcaNoTexto'
import K1Carteira from '~/components/carteira/k1/K1Carteira.vue'

const props = defineProps<{ payload: CarteiraPayload }>()
const emit = defineEmits<{ (e: 'connected'): void }>()

const conectada = computed(() => props.payload.hero.state === 'patrimonio' && !!props.payload.agora && !!props.payload.ativos?.length)

const route = useRoute()
const { visao, refresh: atualizarVisao } = await useCarteiraVisao({ immediate: conectada.value })
const mockDoDev = computed(() => import.meta.dev && !!route.query.cenario)
// o mock passa pelo mesmo `marcaNaResposta` da resposta real (useCarteiraVisao)
const visaoUsada = computed<CarteiraVisao | null>(() => {
  if (mockDoDev.value) return marcaNaResposta(visaoMock(String(route.query.cenario) as CenarioVisao), marcaNoTexto)
  return visao.value
})
function conectou() {
  void atualizarVisao()
  emit('connected')
}
</script>

<template>
  <!-- CLARITY (11/10/2026): toda seção com dado da pessoa leva
       data-clarity-mask="true"; o convite de conexão segue legível no funil. -->
  <K1Carteira v-if="conectada" :payload="payload" :visao="visaoUsada" :mock="mockDoDev" @connected="conectou" />
  <CarteiraVazia v-else @connected="conectou" />
</template>
