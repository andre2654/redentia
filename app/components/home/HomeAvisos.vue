<script setup lang="ts">
import type { AvisoDoInicio } from '~/composables/useAvisoDaCarteira'
import AtivosJanela from '~/components/carteira/visao/AtivosJanela.vue'
import { semQuebraNoReal } from '~/utils/carteiraVisao'

const props = defineProps<{
  itens: AvisoDoInicio[] | null
  visiveis: boolean
  alerta: { ticker: string; texto: string } | null
  provento: string | null
}>()

const painel = useChatPainel()
const aberto = ref(false)
const lista = ref<HTMLElement>()
const avisos = computed(() => props.itens ?? [])
const destaques = computed(() => avisos.value.slice(0, 2))
const icones = {
  atencao: 'M12 8v5m0 3v.15M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  info: 'M12 12v5m0-10v.15M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  renda: 'M10 3a9 9 0 1 0 11 11H10V3Zm4 0v7h7a9 9 0 0 0-7-7Z',
  queda: 'M3 7l6 6 4-4 8 9m-6 0h6v-6',
  recebido: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  ok: 'm5 12 4 4 10-10',
}
function tipo(a: AvisoDoInicio) {
  if (a.urgente || a.gravidade === 'alta') return 'atencao'
  if (a.id.startsWith('proventos.')) return 'recebido'
  if (a.gravidade === 'bom') return 'ok'
  return a.id.startsWith('renda.') ? 'renda' : 'info'
}
function mostrar(texto: string) {
  return semQuebraNoReal(props.visiveis ? texto : texto.replace(/R\$\s?[\d.,]+( milh(?:ão|ões)| mil| bi)?/g, 'R$ ••••'))
}
async function abrir(indice = 0) {
  aberto.value = true
  await nextTick()
  // A janela tem uma única lista. A chamada de cada aviso leva diretamente à sua explicação.
  const destino = lista.value?.querySelectorAll('article')[indice]
  if (destino && indice) {
    destino.focus({ preventScroll: true })
    destino.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
}
async function perguntar(a: AvisoDoInicio) {
  aberto.value = false
  await nextTick()
  painel.sobre({
    id: 'leitura:aviso', tipo: 'carteira', rotulo: mostrar(a.titulo), rota: '/',
    texto: [a.titulo, a.texto, a.ressalva, a.confianca].filter(Boolean).map(t => mostrar(t!)).join(' '),
  }, mostrar(a.pergunta || `Recebi o aviso “${a.titulo.replace(/\.$/, '')}”. O que isso significa para mim?`))
}
</script>

<template>
  <section class="avisos" aria-label="Avisos da carteira" data-clarity-mask="true">
    <div v-if="alerta || provento || avisos.length" class="avisos__destaques">
      <NuxtLink v-if="alerta" :to="'/asset/' + alerta.ticker" class="avisos__linha">
        <svg class="avico atencao" viewBox="0 0 24 24" aria-hidden="true"><path :d="icones.queda" /></svg>
        <span>{{ alerta.texto }}</span>
        <HomeNovaSeta />
      </NuxtLink>
      <NuxtLink v-if="provento" to="/carteira#renda" class="avisos__linha">
        <svg class="avico recebido" viewBox="0 0 24 24" aria-hidden="true"><path :d="icones.recebido" /></svg>
        <span>{{ provento }}</span>
        <HomeNovaSeta />
      </NuxtLink>
      <button v-for="(a, indice) in destaques" :key="a.id" class="avisos__linha" type="button" aria-haspopup="dialog" @click="abrir(indice)">
        <svg class="avico" :class="tipo(a)" viewBox="0 0 24 24" aria-hidden="true"><path :d="icones[tipo(a)]" /></svg>
        <span><span v-if="tipo(a) === 'atencao'" class="avisos__sr">Pede atenção. </span>{{ mostrar(a.titulo) }}</span>
        <svg class="avisos__seta" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
      </button>
    </div>
    <p v-else-if="itens" class="avisos__vazio">
      <svg class="avico" viewBox="0 0 24 24" aria-hidden="true"><path :d="icones.ok" /></svg>
      Nenhum aviso novo.
    </p>
    <button v-if="avisos.length > destaques.length" class="avisos__todos" type="button" aria-haspopup="dialog" @click="abrir()">
      Ver {{ avisos.length }} avisos <HomeNovaSeta />
    </button>

    <AtivosJanela v-if="aberto" titulo="Avisos da carteira" pagina="avisos" @fechar="aberto = false">
      <div ref="lista" class="avisos__lista">
        <article v-for="a in avisos" :key="a.id" tabindex="-1" :aria-label="mostrar(a.titulo)">
          <svg class="avico" :class="tipo(a)" viewBox="0 0 24 24" aria-hidden="true"><path :d="icones[tipo(a)]" /></svg>
          <h4>{{ mostrar(a.titulo) }}</h4>
          <button type="button" class="avisos__perguntar" title="Perguntar à Aportou"
            :aria-label="'Perguntar à Aportou sobre o aviso “' + mostrar(a.titulo) + '”'" @click="perguntar(a)">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4.3-1L3 21l1.4-4.6A9 9 0 1 1 21 11.5Z" />
              <path d="M9.7 9a2.35 2.35 0 1 1 3.6 2.1c-.9.6-1.3.9-1.3 1.7M12 15.9v.1" />
            </svg>
          </button>
          <p v-if="a.texto">{{ mostrar(a.texto) }}</p>
          <p v-if="a.ressalva || a.confianca === 'estimativa' || a.confianca === 'incompleto'" class="avisos__nota">
            <strong v-if="a.confianca === 'estimativa'">Estimativa. </strong>
            <strong v-if="a.confianca === 'incompleto'">Dados incompletos. </strong>
            {{ a.ressalva ? mostrar(a.ressalva) : '' }}
          </p>
        </article>
      </div>
    </AtivosJanela>
  </section>
</template>

<style scoped>
.avisos {
  display: flex; align-items: center; gap: 4cqi; margin: clamp(16px, 2cqi, 30px) var(--nu-coluna);
  font: 500 15px/1.4 var(--nu-font); color: var(--nu-hn-tinta);
}
.avisos__destaques { flex: 1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 4cqi; }
.avisos__destaques > :only-child { grid-column: 1/-1; }
button, a { border: 0; padding: 0; font: inherit; color: inherit; cursor: pointer; background: transparent; text-align: left; text-decoration: none; }
button:focus-visible, a:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 3px; border-radius: 6px; }
.avisos__linha, .avisos__vazio {
  display: flex; align-items: center; gap: 12px; min-height: 48px; padding-block: 6px;
  overflow-wrap: anywhere; text-wrap: pretty;
}
.avisos__vazio { color: var(--nu-hn-cinza); margin: 0; font-weight: 400; }
.avisos__linha > svg:last-child { color: var(--nu-hn-cinza); flex: none; width: 16px; }
.avisos__seta, .avico { fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.avico { flex: none; width: 34px; height: 34px; padding: 7px; border-radius: 50%; color: var(--nu-hn-cinza-2); background: var(--nu-hn-painel); }
.avico.atencao { color: var(--nu-amber-text); background: var(--nu-amber-bg); }
.avico.recebido { color: var(--nu-green-text); background: var(--nu-green-bg); }
.avisos__todos {
  display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: var(--nu-blue-text); font: 500 15px var(--nu-font);
}
.avisos__sr { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); overflow: hidden; }
.avisos__lista article { display: grid; grid-template-columns: auto minmax(0,1fr) 44px; gap: 0 12px; align-items: center; padding-block: 16px 20px; overflow-wrap: anywhere; }
.avisos__lista article:focus { outline: none; }
.avisos__perguntar { display: grid; place-items: center; height: 44px; border-radius: 50%; color: var(--nu-blue-text); }
.avisos__lista article + article { border-top: 1px solid var(--nu-hn-fio); }
.avisos__lista h4 { font: 600 17px/1.35 var(--nu-font); margin: 0; }
.avisos__lista p { grid-column: 2/-1; color: var(--nu-hn-cinza-2); margin: 7px 0 0; font: 400 15px/1.45 var(--nu-font); }
.avisos__lista .avisos__nota { color: var(--nu-hn-cinza); font-size: 14px; }
@media (hover: hover) {
  .avisos__linha:hover, .avisos__linha:hover > svg:last-child { color: var(--nu-blue-text); }
  .avisos__perguntar:hover { background: var(--nu-blue-tint); }
  .avisos__todos:hover { text-decoration: underline; text-underline-offset: 4px; }
}
@media (prefers-reduced-motion: no-preference) {
  .avisos__linha, .avisos__linha > svg:last-child { transition: color .2s, transform .2s var(--nu-ease-saida); }
  .avisos__linha:is(:hover, :focus-visible) > svg:last-child { transform: translateX(3px); }
}
@container inicio (max-width: 960px) {
  .avisos__destaques { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .avisos__linha > svg:last-child { margin-left: auto; }
}
@container inicio (max-width: 680px) {
  .avisos { display: block; margin-block: 14px; }
  .avisos__linha { min-height: 50px; gap: 10px; }
  .avisos__todos { margin-left: 44px; }
}
@container leitura (max-width: 440px) {
  .avisos__lista article { column-gap: 8px; padding-block: 12px 16px; }
  .avisos__lista .avico { width: 28px; height: 28px; padding: 5px; }
  .avisos__lista h4 { font-size: 16px; }
  .avisos__lista p { grid-column: 1/-1; }
}
</style>
