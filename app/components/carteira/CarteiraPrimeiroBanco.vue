<script setup lang="ts">
// O cartão do primeiro banco (Q1QuizDepois, 07/12/2026): o banco que a
// pessoa marcou primeiro no quiz, em destaque, com o botão, os três passos
// do Open Finance e "Depois: …" com os outros bancos marcados. Sem banco do
// quiz, o mesmo cartão fica genérico (os logos da vitrine e "Conectar pelo
// Open Finance").
// Só desenha: quem abre o widget é o pai (CarteiraVazia), que emite
// `conectar` → usePluggyConnect. O widget abre genérico: não há mapa de IDs
// de conector por banco, então a pessoa escolhe o banco na tela da Pluggy
// (o passo 1 diz isso).
import { INSTITUICOES } from '~/content/instituicoes'
import { bancoComArtigo, nomeCurtoDoBanco } from '~/utils/quizAssinatura'

const props = withDefaults(defineProps<{
  /** o slug do primeiro banco do quiz; null = cartão genérico */
  banco: string | null
  /** os outros bancos do quiz (slugs), para o "Depois: …" */
  depois?: string[]
  /** o widget está abrindo ou registrando */
  ocupado?: boolean
  /** a linha do teste no pé do cartão ("Teste até quinta, 10/12. …") */
  teste?: string | null
}>(), { depois: () => [], ocupado: false, teste: null })
const emit = defineEmits<{ (e: 'conectar'): void }>()

const instituicao = (s: string) => INSTITUICOES.find((i) => i.slug === s)
const inst = computed(() => (props.banco ? instituicao(props.banco) ?? null : null))
const VITRINE = ['nubank', 'itau', 'bradesco', 'bb', 'santander', 'inter', 'xp']
const vitrine = VITRINE.map(instituicao).filter((i): i is (typeof INSTITUICOES)[number] => !!i)
const proximos = computed(() => props.depois.map((s) => ({ slug: s, inst: instituicao(s), nome: nomeCurtoDoBanco(s) })).filter((b) => !!b.inst))

const nome = computed(() => (props.banco ? nomeCurtoDoBanco(props.banco) : ''))
const comArtigo = computed(() => (props.banco ? bancoComArtigo(props.banco) : ''))
const rotulo = computed(() => {
  if (props.ocupado) return 'Abrindo a conexão segura'
  return props.banco ? `Conectar ${comArtigo.value}` : 'Conectar pelo Open Finance'
})
const passos = computed(() => props.banco
  ? [
      { t: `Escolha ${comArtigo.value}`, d: 'Na tela do Open Finance, que abre aqui.' },
      { t: `Autorize no app ${props.banco === 'xp' || props.banco === 'rico' ? 'da' : 'do'} ${nome.value}`, d: 'É só leitura. Ninguém mexe no dinheiro.' },
      { t: 'Volte para a Aportou', d: 'A carteira aparece em seguida.' },
    ]
  : [
      { t: 'Escolha o seu banco', d: 'Na tela do Open Finance, que abre aqui.' },
      { t: 'Autorize no app dele', d: 'É só leitura. Ninguém mexe no dinheiro.' },
      { t: 'Volte para a Aportou', d: 'A carteira aparece em seguida.' },
    ])
</script>

<template>
  <section class="cpb" :aria-label="banco ? `Conectar ${comArtigo}` : 'Conectar o seu banco'">
    <div class="cpb__topo">
      <div class="cpb__quem">
        <span v-if="inst" class="cpb__logo"><ClienteInstLogo :inst="inst" :size="52" /></span>
        <span v-else class="cpb__logos" aria-hidden="true">
          <span v-for="b in vitrine.slice(0, 4)" :key="b.slug" class="cpb__logo cpb__logo--p"><ClienteInstLogo :inst="b" :size="36" /></span>
        </span>
        <span class="cpb__quem-txt">
          <span class="cpb__nome">{{ inst ? inst.name : 'Seu banco ou corretora' }}</span>
          <span class="cpb__d">{{ inst ? 'O primeiro banco que você marcou no quiz' : 'Nubank, Itaú, XP, BTG e mais de cem outros' }}</span>
        </span>
      </div>
      <NuBotaoSeta class="cpb__botao" :loading="ocupado" @click="emit('conectar')">{{ rotulo }}</NuBotaoSeta>
    </div>

    <div class="cpb__fio" />

    <ol class="cpb__passos">
      <li v-for="(p, i) in passos" :key="i" class="cpb__passo">
        <span class="cpb__num" aria-hidden="true">{{ i + 1 }}</span>
        <span class="cpb__passo-txt">
          <span class="cpb__passo-t">{{ p.t }}</span>
          <span class="cpb__passo-d">{{ p.d }}</span>
        </span>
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
.cpb {
  container: cpb / inline-size;
  display: flex; flex-direction: column; gap: 24px; padding: 28px 32px;
  border-radius: var(--nu-r-cartao-g); background: var(--nu-white); color: var(--nu-ink); box-shadow: var(--nu-cartao-sombra-azul);
  animation: cpb-entra 800ms var(--nu-ease-saida) 200ms backwards;
}
.cpb__topo { display: flex; align-items: center; justify-content: space-between; gap: 24px; }
.cpb__quem { display: flex; align-items: center; gap: 14px; min-width: 0; }
.cpb__logo { display: grid; place-items: center; width: 52px; height: 52px; flex: none; border-radius: 50%; overflow: hidden; background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-line-2); }
.cpb__logo :deep(.cil) { border: 0; border-radius: 50% !important; }
.cpb__logos { display: flex; padding-left: 6px; }
.cpb__logo--p { width: 36px; height: 36px; margin-left: -6px; box-shadow: 0 0 0 3px var(--nu-white); }
.cpb__logo--pp { width: 24px; height: 24px; }
.cpb__quem-txt { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.cpb__nome { font-size: var(--nu-fs-xl); font-weight: var(--nu-w-medio); }
.cpb__d { color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); }
.cpb__botao { flex: none; width: 300px; }
.cpb__fio { height: 1px; background: var(--nu-cartao-fio); }
.cpb__passos { list-style: none; margin: 0; padding: 0; display: flex; gap: 24px; }
.cpb__passo { flex: 1; display: flex; gap: 12px; align-items: flex-start; }
.cpb__num { display: grid; place-items: center; width: 28px; height: 28px; flex: none; border-radius: 50%; background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); font-size: 13px; font-weight: var(--nu-w-medio); }
.cpb__passo-txt { display: flex; flex-direction: column; gap: 2px; padding-top: 3px; }
.cpb__passo-t { font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.cpb__passo-d { color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.4; }
.cpb__pe { display: flex; align-items: center; justify-content: space-between; gap: 12px 24px; flex-wrap: wrap; color: var(--nu-gray); font-size: 14.5px; font-weight: var(--nu-w-texto); }
.cpb__depois { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
@keyframes cpb-entra { from { opacity: 0; transform: translateY(10px); } }

/* o corte é pela LARGURA DO CARTÃO (a coluna ao lado da lateral, a folha, o dev), não pela janela */
@container cpb (max-width: 760px) {
  .cpb__topo { flex-direction: column; align-items: stretch; }
  .cpb__botao { width: auto; }
  .cpb__passos { flex-direction: column; gap: 16px; }
}
/* celular (Q1QuizDepois_cel): o botão depois dos passos */
@media (max-width: 640px) { .cpb { padding: 22px 20px; gap: 20px; } }
@container cpb (max-width: 520px) {
  .cpb__nome { font-size: var(--nu-fs-lg); }
  .cpb__d { font-size: var(--nu-fs-sm); }
  .cpb__topo { display: contents; }
  .cpb__quem { order: 1; }
  .cpb__fio { order: 2; }
  .cpb__passos { order: 3; }
  .cpb__botao { order: 4; }
  .cpb__pe { order: 5; }
}
@media (prefers-reduced-motion: reduce) { .cpb { animation: none; } }
</style>
