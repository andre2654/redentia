<script setup lang="ts">
// Os 2.000 cenários da home nova (14/12/2026). O dono pediu a seção maior,
// "para explicarmos melhor o que é isso", com menos texto e menos botão: o
// gráfico grande se explica pelos rótulos em cima do desenho, há uma frase de
// resposta e um controle só, de três posições.
//
// Veloz: o leque "equilibrada" já sai no HTML do servidor. Os outros dois
// (45 KB) ficam num pedaço à parte, baixado quando a seção se aproxima da tela,
// para o clique responder na hora; se a rede falhar, o controle fica onde está
// e tenta de novo no próximo toque.
import { LEQUE_EQUILIBRADA, type LequeDaHome } from '~/content/home/leques'

type Perfil = 'rf' | 'eq' | 'ac'
const PERFIS: { k: Perfil; nome: string }[] = [
  { k: 'rf', nome: 'Mais renda fixa' },
  { k: 'eq', nome: 'Equilibrada' },
  { k: 'ac', nome: 'Mais ações' },
]

const perfil = ref<Perfil>('eq')
const outros = shallowRef<Record<'rf' | 'ac', LequeDaHome> | null>(null)
const secao = ref<HTMLElement | null>(null)
let pedido: Promise<void> | null = null
let vigia: IntersectionObserver | null = null

function carregar(): Promise<void> {
  pedido ??= import('~/content/home/leques-outros')
    .then((m) => { outros.value = { rf: m.LEQUE_RENDA_FIXA, ac: m.LEQUE_ACOES } })
    .catch(() => { pedido = null })
  return pedido
}

const falha = ref(false)
let escolha = 0
async function escolher(k: Perfil) {
  const atual = ++escolha
  falha.value = false
  if (k !== 'eq' && !outros.value) await carregar()
  if (escolha !== atual) return
  if (k === 'eq' || outros.value) perfil.value = k
  else falha.value = true
}

const dados = computed<LequeDaHome>(() =>
  perfil.value === 'eq' || !outros.value ? LEQUE_EQUILIBRADA : outros.value[perfil.value])

onMounted(() => {
  if (!secao.value || !('IntersectionObserver' in window)) return
  vigia = new IntersectionObserver((entradas) => {
    if (entradas.some(e => e.isIntersecting)) { void carregar(); vigia?.disconnect() }
  }, { rootMargin: '800px 0px' })
  vigia.observe(secao.value)
})
onBeforeUnmount(() => vigia?.disconnect())
</script>

<template>
  <section id="cenarios" ref="secao" class="hn-larga hce" aria-labelledby="hce-titulo">
    <div class="hce__noite">
      <div class="hce__topo">
        <div>
          <p class="hn-mo">Exemplo · R$ 163 mil hoje</p>
          <h2 id="hce-titulo" class="hn-se hn-h2">Quanto pode valer em 5 anos?</h2>
        </div>
        <div class="hce__controle" role="group" aria-label="Carteira de exemplo">
          <button v-for="p in PERFIS" :key="p.k" type="button" class="hce__opcao"
            :aria-pressed="perfil === p.k" @click="escolher(p.k)" @pointerenter="carregar" @focus="carregar"
          >{{ p.nome }}</button>
        </div>
      </div>
      <p v-if="falha" role="alert">Não foi possível abrir esse exemplo. Toque de novo para tentar.</p>
      <div aria-live="polite" aria-atomic="true">
        <p class="hce__frase">Ganha poder de compra em <strong>{{ dados.acima }} cenários</strong>. Perde em {{ dados.abaixo }}.</p>
        <dl class="hce__valores">
          <div v-for="(nome, i) in ['Pessimista', 'Do meio', 'Otimista']" :key="nome">
            <dt>{{ nome }}</dt>
            <dd>{{ dados.valores[2 - i] }}</dd>
          </div>
        </dl>
      </div>
      <HomeNovaLeque :key="perfil" :dados="dados" class="hce__leque" />
      <div class="hce__anos" aria-hidden="true"><span>Hoje</span><span v-for="ano in 5" :key="ano">{{ ano }} {{ ano === 1 ? 'ano' : 'anos' }}</span></div>
      <p class="hce__legenda">Exemplo fictício em reais de hoje, sem novos aportes.</p>
      <details class="hce__legenda">
        <summary>Como ler o gráfico</summary>
        <p>Dos 2.000 cenários, 10% ficam abaixo do pessimista e 10% superam o otimista. O valor do meio é a mediana. A simulação não prevê resultados.</p>
      </details>
    </div>
  </section>
</template>

<style scoped>
.hce__legenda summary { display: inline-flex; align-items: center; min-height: 44px; cursor: pointer; text-decoration: underline; text-underline-offset: 4px; }
.hce__legenda summary::after { content: '＋'; margin-left: 6px; }
.hce__legenda[open] summary::after { content: '−'; }
.hce { margin-top: clamp(36px, 5vw, 72px); scroll-margin-top: 82px; }
.hce__noite { padding: clamp(26px, 4vw, 60px) clamp(16px, 4vw, 56px); border-radius: 14px; background: var(--nu-hn-noite); color: var(--nu-hn-branco); }
.hce__topo { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 20px; }
.hce__topo > div:first-child { max-width: 560px; }
.hce .hn-mo { margin-bottom: 14px; color: var(--nu-hn-sol); }
.hce__controle { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 2px; padding: 4px; border-radius: 10px; background: var(--nu-hn-claro-08); }
.hce__opcao { min-height: 44px; padding: 0 14px; border: 0; border-radius: 6px; background: transparent; color: var(--nu-hn-branco); font: 500 15px var(--nu-font); cursor: pointer; }
.hce__opcao:hover { background: var(--nu-hn-claro-16); }
.hce__opcao[aria-pressed=true] { background: var(--nu-hn-branco); color: var(--nu-hn-tinta); }
.hce__opcao:focus-visible { outline: 2px solid var(--nu-hn-sol); outline-offset: 2px; }
.hce .hce__frase { margin: 24px 0; font-size: clamp(17px, 1.6vw, 22px); line-height: 1.45; }
.hce__valores { display: grid; grid-template-columns: repeat(3, 1fr); margin: 0; border-block: 1px solid var(--nu-hn-claro-16); padding-block: 20px; text-align: center; }
.hce__valores div + div { border-left: 1px solid var(--nu-hn-claro-16); }
.hce__valores dt { font-size: clamp(12px, 1.5vw, 16px); color: var(--nu-hn-claro-86); }
.hce__valores dd { margin: 6px 0 0; font-size: clamp(15px, 4.3vw, 38px); font-weight: 500; letter-spacing: -.03em; white-space: nowrap; }
.hce__leque { animation: hce-troca .3s ease both; }
.hce__anos { display: flex; justify-content: space-between; margin-bottom: 24px; font-size: clamp(11px, 1.3vw, 14px); color: var(--nu-hn-claro-86); }
.hce .hce__legenda { font-size: 14px; color: var(--nu-hn-claro-86); line-height: 1.45; margin-top: 6px; }
@keyframes hce-troca { from { opacity: .4; } }
@media (max-width: 600px) {
  .hce__controle { width: 100%; }
  .hce__opcao { font-size: 13px; padding: 0 2px; }
  .hce__valores { padding-block: 14px; }
  .hce__anos { margin-bottom: 16px; }
  .hce .hce__legenda { font-size: 13px; }
}
@media (prefers-reduced-motion: reduce) { .hce__leque { animation: none; } }
</style>
