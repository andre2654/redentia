<script setup lang="ts">
// O Open Finance abre com a lista de instituições, mesmo quando houve quiz.
import CarteiraConvite from './CarteiraConvite.vue'
import { INSTITUICOES } from '~/content/instituicoes'
import { bancoComArtigo, nomeCurtoDoBanco } from '~/utils/quizAssinatura'

const props = withDefaults(defineProps<{
  /** o slug do primeiro banco do quiz; null = cartão genérico */
  banco: string | null
  /** os outros bancos do quiz (slugs), para o "Depois: …" */
  depois?: string[]
  comCeu: boolean
  erro?: string | null
  /** o widget está abrindo ou registrando */
  ocupado?: boolean
  /** a linha do teste no pé do cartão ("Teste até quinta, 10/12. …") */
  teste?: string | null
}>(), { depois: () => [], ocupado: false, teste: null })
const emit = defineEmits<{ (e: 'conectar'): void }>()

const instituicao = (s: string) => INSTITUICOES.find((i) => i.slug === s)
const inst = computed(() => (props.banco ? instituicao(props.banco) ?? null : null))
const proximos = computed(() => props.depois.map((s) => ({ slug: s, inst: instituicao(s), nome: nomeCurtoDoBanco(s) })).filter((b) => !!b.inst))

const comArtigo = computed(() => (props.banco ? bancoComArtigo(props.banco) : ''))
const rotulo = computed(() => {
  if (props.ocupado) return 'Abrindo conexão…'
  if (props.erro) return 'Tentar de novo'
  return props.banco ? `Conectar ${comArtigo.value}` : 'Escolher instituição'
})
const passos = computed(() => [
  props.banco ? `Escolha ${comArtigo.value} no Open Finance` : 'Escolha seu banco ou corretora',
  'Autorize a leitura no app do banco',
  'Volte à Aportou para ver a carteira',
])
</script>

<template>
  <section class="cpb" :class="{ 'cpb--boas-vindas': comCeu }" aria-label="Conectar pelo Open Finance">
    <component :is="comCeu ? 'div' : CarteiraConvite" class="cpb__convite">
      <div v-if="comCeu" class="cpb__banco">
        <ClienteInstLogo v-if="inst" :inst="inst" :size="44" />
        <h2 id="cvz-titulo">{{ inst?.name || 'Seu banco ou corretora' }}</h2>
      </div>
      <h1 v-else id="cvz-titulo">{{ banco ? `Conecte ${comArtigo}.` : 'Seus investimentos em um só lugar.' }}</h1>
      <p>Com o Open Finance, a Aportou pode consultar seus investimentos, sem movimentar seu dinheiro.</p>
      <NuBotaoSeta class="cpb__botao" :variante="comCeu ? 'carvao' : 'creme'" :loading="ocupado" @click="emit('conectar')">{{ rotulo }}</NuBotaoSeta>
      <p v-if="erro" class="cpb__erro" role="alert">{{ erro }}</p>
    </component>
    <ol class="cpb__passos">
      <li v-for="(passo, i) in passos" :key="i">
        <span aria-hidden="true">{{ i + 1 }}</span>{{ passo }}
      </li>
    </ol>
    <div v-if="proximos.length || teste" class="cpb__pe">
      <span v-if="proximos.length" class="cpb__depois">
        Depois:
        <template v-for="b in proximos" :key="b.slug">
          <span class="cpb__logo cpb__logo--pp" aria-hidden="true"><ClienteInstLogo :inst="b.inst!" :size="24" /></span>
          <span>{{ b.nome }}</span>
        </template>
      </span>
      <span v-if="teste" class="cpb__teste">{{ teste }}</span>
    </div>
  </section>
</template>

<style scoped>
.cpb { color: var(--nu-hn-tinta); }
.cpb--boas-vindas { background: var(--nu-hn-papel); border-radius: 16px; padding: clamp(20px,4vw,42px); box-shadow: var(--nu-shadow-quente); }
.cpb__banco { display: flex; gap: 14px; align-items: center; }
.cpb__banco h2 { font: 300 clamp(28px,4vw,44px)/1.1 var(--nu-hn-serifa); letter-spacing: -.035em; margin: 0; }
.cpb--boas-vindas .cpb__convite { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 10px 30px; }
.cpb--boas-vindas p { margin: 0; max-width: 52ch; line-height: 1.45; }
.cpb__botao { margin-top: 24px; min-width: min(100%,256px); max-width: 100%; }
.cpb--boas-vindas .cpb__botao { grid-area: 1 / 2 / 3; margin: 0; }
.cpb .cpb__erro { grid-column: 1/-1; font-size: 15px; line-height: 1.45; margin-top: 12px; color: #ffdbb7; }
.cpb--boas-vindas .cpb__erro { color: var(--nu-red-text); }
.cpb__passos { list-style: none; display: grid; grid-template-columns: repeat(3,1fr); gap: 18px; margin: clamp(24px,3.2vw,44px) 0 0; padding: 0; }
.cpb__passos li { display: flex; gap: 14px; align-items: center; font: 500 clamp(16px,1.35vw,18px)/1.35 var(--nu-font); text-wrap: balance; }
.cpb__passos span { display: grid; place-items: center; flex: none; width: 38px; height: 38px; border-radius: 50%; background: var(--nu-hn-painel); font: 400 22px/1 var(--nu-hn-serifa); padding-top: 4px; color: var(--nu-blue-text); }
.cpb__pe, .cpb__depois { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.cpb__pe { margin-top: 22px; justify-content: space-between; color: var(--nu-hn-cinza); font-size: 15px; line-height: 1.5; }
@media(max-width:760px) {
  .cpb__passos { grid-template-columns: 1fr; gap: 14px; }
  .cpb__passos li { text-wrap: pretty; }
  .cpb__passos span { width: 32px; height: 32px; font-size: 20px; }
  .cpb--boas-vindas .cpb__convite { display: block; }
  .cpb--boas-vindas p { margin-block: 14px; }
  .cpb__botao { width: 100%; }
}
</style>
