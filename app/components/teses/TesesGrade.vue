<script setup lang="ts">
// /teses: "A grade" (02/11/2026), a direção que o dono escolheu entre três
// ("gostei da 3, pode manter nela"). Cartões ricos numa grade com uma barra de filtros que gruda no topo: o tipo
// (o shelf da API: Grandes ideias / Estratégias), "mudou em 30 dias" (pela
// convicção dia a dia) e a ordem. Cada cartão diz a tese numa frase, os papéis,
// a convicção com o desenho dos últimos meses e a última mudança. No celular
// vira um feed vertical, com a barra rolando de lado.
//
// 2ª rodada da Aportou (11/11/2026): o cartão conversa com a tela de tese nova.
// Segunda passada (08/12/2026): sem selo no corpo do cartão. A convicção e o
// retorno desde o lançamento numa linha de texto (o retorno no tom); o nº de
// ativos em texto e os papéis no NuTicker (os três primeiros) e "+N" neutro; a capa só quando a tese tem
// imagem; no pé o desenho da convicção, a última mudança e "Abrir tese". Tipo e
// ordem usam o trilho da base (NuTrilho, a pílula que desliza). Campo vazio não
// vira selo. Os dados, os filtros, a ordem e os links são os de antes.
//
// Robustez (11/11/2026): o topo entra em cascata (eyebrow, título, dek) e a
// grade logo depois, em --nu-dur-entrada --nu-ease-saida; os cartões que
// nascem abaixo da dobra entram ao rolar (v-revelar em cada cartão: uma
// fileira por vez). O cartão é branco com a sombra do branco; sob o ponteiro
// sobe 2px, apertado afunda, e o anel de foco abraça o cartão. Toda transição
// por token. Vazio e erro têm o próximo passo num botão.
//
// Sem catalisador no cartão: a lista de /theses não traz, e o campo `catalyst`
// do detalhe (~440 KB por tese) é texto que empilha vereditos antigos, não uma
// data próxima confiável. Sem "status" (Núcleo / Em risco) pelo mesmo motivo:
// ele mora por papel, só no detalhe.
import type { ThesisCardApi } from '~/types/market'
import { contextoDaTese, type TeseVitrineVM } from '~/composables/useTesesVitrine'

const props = defineProps<{
  cards: ThesisCardApi[]
  favoritos: string[]
  /** a lista ainda não chegou (o SSR falhou e o cliente tenta de novo): esqueleto */
  carregando?: boolean
}>()
const { teses, estado, revisadaEm } = useTesesVitrine(toRef(props, 'cards'), toRef(props, 'favoritos'))

type Tipo = 'todas' | 'tema' | 'estrategia'
type Ordem = 'conviccao' | 'mudanca' | 'nome'
const tipo = ref<Tipo>('todas')
const recentes = ref(false)
const ordem = ref<Ordem>('conviccao')

const mudouRecente = (t: TeseVitrineVM) => t.mudouRecente
const contagem = computed(() => ({
  todas: teses.value.length,
  tema: teses.value.filter((t) => t.tipo === 'tema').length,
  estrategia: teses.value.filter((t) => t.tipo === 'estrategia').length,
  recentes: teses.value.filter(mudouRecente).length,
}))
const TIPOS: { id: Tipo; rotulo: string }[] = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'tema', rotulo: 'Grandes ideias' },
  { id: 'estrategia', rotulo: 'Estratégias' },
]
const tiposDoTrilho = computed(() => TIPOS.map((o) => ({ valor: o.id, rotulo: o.rotulo, contagem: contagem.value[o.id] })))
const ordensDoTrilho = computed(() => ORDENS.map((o) => ({ valor: o.id, rotulo: o.rotulo, desabilitada: o.id === 'mudanca' && estado.value !== 'pronto' })))
const ORDENS: { id: Ordem; rotulo: string }[] = [
  { id: 'conviccao', rotulo: 'Convicção' },
  { id: 'mudanca', rotulo: 'Mudou por último' },
  { id: 'nome', rotulo: 'A a Z' },
]

// ——— a lista abre pelo que é da pessoa (n_f_FTeses, repasse 07/12) ———
// Quem assina: os papéis da carteira (useCarteiraNoTopo, o mesmo pedido da
// lateral, só no cliente e depois de montar) acendem nas teses que os têm, e
// essas teses vêm primeiro. A lista de /theses traz só os primeiros papéis de
// cada tese, então a marca diz o papel que achou, nunca "N dos seus M".
const { perfil } = useMoldura()
const { carteira, carregar } = useCarteiraNoTopo()
const montado = ref(false)
onMounted(() => { montado.value = true })
watch(perfil, (p) => { if (p === 'assinante') void carregar() }, { immediate: import.meta.client })
const meus = computed(() => (montado.value && perfil.value === 'assinante' ? new Set(carteira.value?.tickers ?? []) : new Set<string>()))
const seusNaTese = (t: TeseVitrineVM) => t.tickers.filter((tk) => meus.value.has(tk))

const visiveis = computed(() => {
  const l = teses.value.filter((t) => (tipo.value === 'todas' || t.tipo === tipo.value) && (!recentes.value || mudouRecente(t)))
  const porNome = (a: TeseVitrineVM, b: TeseVitrineVM) => a.titulo.localeCompare(b.titulo, 'pt-BR')
  const suas = (a: TeseVitrineVM, b: TeseVitrineVM) => (seusNaTese(b).length ? 1 : 0) - (seusNaTese(a).length ? 1 : 0)
  if (ordem.value === 'nome') return l.sort((a, b) => suas(a, b) || porNome(a, b))
  if (ordem.value === 'mudanca') return l.sort((a, b) => suas(a, b) || (b.mudanca?.data ?? '').localeCompare(a.mudanca?.data ?? '') || porNome(a, b))
  return l.sort((a, b) => suas(a, b) || (b.conviccao ?? -1) - (a.conviccao ?? -1) || porNome(a, b))
})
const comAtivoSeu = computed(() => visiveis.value.filter((t) => seusNaTese(t).length).length)
function limpar() { tipo.value = 'todas'; recentes.value = false }
// a lista não chegou nem no servidor nem no cliente: tentar de novo é recarregar
function tentarDeNovo() { reloadNuxtApp() }

const falhouImagem = ref<Record<string, boolean>>({})

// ——— os selos do cartão: o que a lista de /theses já traz, por tese ———
// (returnLabel é o retorno desde o lançamento, o mesmo do selo da tela de tese;
// a lista não traz o mês do lançamento, então o selo diz "desde o lançamento")
const QUANTOS_PAPEIS = 3
const extras = computed(() => {
  const m: Record<string, { retorno: { texto: string; queda: boolean } | null; ativos: number }> = {}
  for (const c of props.cards) {
    const r = c.returnLabel?.trim()
    m[c.id] = {
      retorno: r ? { texto: `${r} desde o lançamento`, queda: c.returnPct != null ? c.returnPct < 0 : /^[-−]/.test(r) } : null,
      ativos: c.companiesCount > 0 ? c.companiesCount : (c.tickers?.length ?? 0) + Math.max(0, c.extraTickers ?? 0),
    }
  }
  return m
})
const maisPapeis = (t: TeseVitrineVM) => Math.max(0, t.tickers.length - QUANTOS_PAPEIS) + t.mais
</script>

<template>
  <div class="tgr">
    <!-- o topo azul curto (repasse 07/12): a trilha leva o rótulo de sempre, o H1 e o dek são os de antes -->
    <LeituraTopo
      rotulo="Teses de investimento"
      :trilha="[{ rotulo: 'Início', to: '/' }, { rotulo: 'Teses de investimento' }]"
      dek="Cada tese é uma leitura do mundo transformada em ações, com a convicção revista a cada estudo."
    >
      <template #titulo>Ideias que a Aportou acompanha.</template>
    </LeituraTopo>

    <!-- a lista: a barra gruda só enquanto a grade está na tela (solta quando ela acaba) -->
    <div class="tgr__lista">
    <!-- a barra que gruda: o tipo e a ordem no segmentado da base; "mudou em 30 dias"
         é liga/desliga, a pílula de filtro (.nu-pilula--contorno) que vira carvão -->
    <div class="tgr__barra">
      <div class="tgr__barra-in">
        <div class="tgr__chips">
          <NuTrilho v-model="tipo" class="tgr__trilho" :opcoes="tiposDoTrilho" rotulo="Filtrar teses por tipo" />
          <button
            type="button" class="nu-pilula nu-pilula--contorno tgr__chip" :aria-pressed="recentes"
            :disabled="estado !== 'pronto'" @click="recentes = !recentes"
          >Mudou em 30 dias<b v-if="estado === 'pronto'" class="tgr__chip-n">{{ contagem.recentes }}</b></button>
        </div>
        <div class="tgr__ordem">
          <span id="tgr-ordem" class="tgr__ordem-r">Ordem</span>
          <NuTrilho v-model="ordem" class="tgr__seg" :opcoes="ordensDoTrilho" rotulo="Ordenar as teses" />
          <label class="tgr__select">
            <span class="tgr__sr">Ordenar por</span>
            <select v-model="ordem" class="nu-campo nu-campo--p nu-campo--select">
              <option v-for="o in ORDENS" :key="o.id" :value="o.id" :disabled="o.id === 'mudanca' && estado !== 'pronto'">{{ o.rotulo }}</option>
            </select>
          </label>
        </div>
      </div>
    </div>

    <div class="tgr__conta">
      <p class="tgr__conta-t" aria-live="polite">
        {{ visiveis.length === teses.length ? `${teses.length} teses` : `${visiveis.length} de ${teses.length} teses` }}<span v-if="revisadaEm" class="tgr__conta-rev"> · revisadas em {{ revisadaEm.slice(8, 10) }}/{{ revisadaEm.slice(5, 7) }}</span><span v-if="comAtivoSeu" class="tgr__conta-seu"> · {{ comAtivoSeu === 1 ? 'a primeira tem' : `as ${comAtivoSeu} primeiras têm` }} papel da sua carteira</span>
      </p>
      <!-- no celular a ordem desce para cá: a barra fica só com os filtros -->
      <label class="tgr__select tgr__select--m">
        <span class="tgr__sr">Ordenar por</span>
        <select v-model="ordem" class="nu-campo nu-campo--p nu-campo--select">
          <option v-for="o in ORDENS" :key="o.id" :value="o.id" :disabled="o.id === 'mudanca' && estado !== 'pronto'">{{ o.rotulo }}</option>
        </select>
      </label>
    </div>

    <!-- esqueleto dos cartões: só quando a lista não veio no SSR e o cliente tenta de novo -->
    <ul v-if="carregando && !teses.length" class="tgr__grade" aria-hidden="true">
      <li v-for="i in 6" :key="i">
        <span class="tgr__cartao tgr__cartao--sk">
          <span class="tgr__corpo">
            <NuSkeleton variant="line" width="140px" height="12px" />
            <NuSkeleton variant="text" :lines="2" last-width="60%" height="22px" class="tgr__sk-nome" />
            <NuSkeleton variant="text" :lines="2" last-width="80%" height="13px" class="tgr__sk-frase" />
            <span class="tgr__meta"><NuSkeleton variant="line" width="70%" height="14px" /></span>
            <span class="tgr__papeis"><NuSkeleton variant="line" width="64px" height="24px" radius="999px" /><NuSkeleton variant="line" width="64px" height="24px" radius="999px" /></span>
            <span class="tgr__pe">
              <NuSkeleton variant="line" width="140px" height="24px" radius="8px" />
              <NuSkeleton variant="line" width="80px" height="14px" />
            </span>
          </span>
        </span>
      </li>
    </ul>
    <ul v-else-if="visiveis.length" class="tgr__grade">
      <li v-for="t in visiveis" :key="t.slug" v-revelar class="tgr__item">
        <NuxtLink v-contexto-chat="contextoDaTese(t)" :to="t.href" class="tgr__cartao">
          <span v-if="t.capa && !falhouImagem[t.slug]" class="tgr__capa">
            <img :src="t.capa" :alt="t.titulo" loading="lazy" class="tgr__capa-img" @error="falhouImagem[t.slug] = true">
          </span>
          <span class="tgr__corpo">
            <span class="tgr__topo-l">
              <span class="tgr__tema">{{ t.tema }}<span class="tgr__ponto" aria-hidden="true">·</span>{{ t.tipo === 'estrategia' ? 'Estratégia' : 'Grande ideia' }}</span>
              <NuSelo v-if="t.seguindo" tom="verde" ponto class="tgr__seguindo">Seguindo</NuSelo>
              <NuSelo v-else-if="seusNaTese(t).length" tom="azul" class="tgr__seu">{{ seusNaTese(t)[0] }} é seu</NuSelo>
            </span>
            <span class="tgr__nome">{{ t.titulo }}</span>
            <span class="tgr__frase">{{ t.frase }}</span>
            <!-- a convicção e o retorno em texto (sem selo), um por linha: o número em tinta, o retorno no tom -->
            <span v-if="t.conviccao != null || extras[t.slug]?.retorno" class="tgr__meta">
              <span v-if="t.conviccao != null">Convicção <b>{{ t.conviccao }} de 100</b></span>
              <span v-if="extras[t.slug]?.retorno" :class="extras[t.slug]!.retorno!.queda ? 'tgr__ret--queda' : 'tgr__ret--alta'">{{ extras[t.slug]!.retorno!.texto }}</span>
            </span>
            <!-- o que tem dentro: quantos ativos (texto) e os primeiros papéis no NuTicker; o "+N" é o neutro -->
            <span v-if="extras[t.slug]?.ativos || t.tickers.length" class="tgr__papeis">
              <span v-if="extras[t.slug]?.ativos" class="tgr__ativos">{{ extras[t.slug]!.ativos }} {{ extras[t.slug]!.ativos === 1 ? 'ativo' : 'ativos' }}</span>
              <NuTicker v-for="(tk, k) in t.tickers.slice(0, QUANTOS_PAPEIS)" :key="tk" :codigo="tk" :class="{ 'tgr__tk--3': k === 2 }" />
              <!-- no cartão estreito cabem dois papéis: o "+N" conta o terceiro -->
              <NuTicker v-if="maisPapeis(t)" :codigo="`+${maisPapeis(t)}`" tom="neutro" class="tgr__tk--larga" />
              <NuTicker v-if="maisPapeis(t) || t.tickers.length > 2" :codigo="`+${maisPapeis(t) + (t.tickers.length > 2 ? 1 : 0)}`" tom="neutro" class="tgr__tk--estreita" />
            </span>
            <span class="tgr__pe">
              <span class="tgr__evol">
                <span v-if="t.serie || estado === 'esperando'" class="tgr__conv-linha">
                  <TesesConviccaoLinha v-if="t.serie" :serie="t.serie" :altura="24" :largura="96" />
                  <NuSkeleton v-else variant="line" width="100%" height="24px" radius="8px" />
                </span>
                <span class="tgr__mudou">
                  <template v-if="t.mudancaFrase">{{ t.mudancaFrase }}</template>
                  <template v-else-if="t.serie">Estável desde {{ t.serie[0]!.d.slice(8, 10) }}/{{ t.serie[0]!.d.slice(5, 7) }}</template>
                  <NuSkeleton v-else-if="estado === 'esperando'" variant="line" width="120px" height="12px" />
                </span>
              </span>
              <span class="tgr__abrir">Abrir tese<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
            </span>
          </span>
        </NuxtLink>
      </li>
    </ul>
    <div v-else class="tgr__vazio" role="status">
      <template v-if="teses.length">
        <p class="tgr__vazio-t">Nenhuma tese com esse filtro agora.</p>
        <NuBotaoSeta variante="carvao" tamanho="m" class="tgr__vazio-b" @click="limpar">Ver todas as teses</NuBotaoSeta>
      </template>
      <template v-else>
        <p class="tgr__vazio-t">As teses não carregaram agora. Recarregue a página em alguns minutos.</p>
        <NuBotaoSeta variante="carvao" tamanho="m" class="tgr__vazio-b" @click="tentarDeNovo">Tentar de novo</NuBotaoSeta>
      </template>
    </div>
    </div>
  </div>
</template>

<style scoped>
/* Repasse (07/12/2026): o topo é o azul curto (LeituraTopo); abaixo, o creme
   da página com a barra de filtros do R1Rankings (pílula carvão ligada, branca
   com fio desligada) e o cartão branco do canvas (raio 24, a sombra de base).
   O conteúdo, os filtros, a ordem e os links são os de antes. */
.tgr { --lado: var(--nu-coluna); background: var(--nu-page); }
/* a barra gruda dentro da lista: quando a grade acaba, ela solta (não cobre o FAQ) */
.tgr__lista { position: relative; }

.tgr__barra-in, .tgr__conta { animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) 180ms both; }
.tgr__grade { animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) 240ms both; }

/* ——— a barra ——— */
.tgr__barra {
  /* gruda no alto da tela (a moldura nova não tem barra presa no topo) */
  position: sticky; top: 0; z-index: 30;
  background: color-mix(in srgb, var(--nu-page) 92%, transparent);
  -webkit-backdrop-filter: saturate(1.4) blur(14px); backdrop-filter: saturate(1.4) blur(14px);
}
.tgr__barra-in { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 24px var(--lado) 12px; }
.tgr__chips { display: flex; align-items: center; gap: 8px; min-width: 0; }
.tgr__trilho { flex: none; }
/* "mudou em 30 dias" é liga/desliga: a pílula de filtro da base (.nu-pilula--contorno), carvão quando ligada */
.tgr__chip { flex: none; height: 36px; }
.tgr__chip[aria-pressed="true"] { background: var(--nu-ink); color: var(--nu-white); box-shadow: none; }
.tgr__chip:disabled { opacity: .4; cursor: not-allowed; }
.tgr__chip-n { color: var(--nu-gray); }
.tgr__chip[aria-pressed="true"] .tgr__chip-n { color: var(--nu-on-dark-2); }
.tgr__ordem { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
.tgr__ordem-r { color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); }
.tgr__select { display: none; position: relative; }
.tgr__select select { width: auto; padding-right: 40px; }
.tgr__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.tgr__conta { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 4px var(--lado) 0; }
.tgr__conta-seu { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); }
.tgr__conta-t { margin: 0; color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; }
.tgr__conta .tgr__select { display: none; }

/* ——— a grade ——— */
.tgr__grade {
  list-style: none; margin: 16px 0 0; padding: 0 var(--lado);
  /* três colunas (1440 e 1024), duas no tablet, uma no celular. Sem órfão: se a
     última fileira tem um cartão só, ele ocupa a linha inteira, deitado (capa à esquerda) */
  --gap: 16px;
  display: grid; gap: var(--gap); grid-template-columns: repeat(3, minmax(0, 1fr));
}
.tgr__item { min-width: 0; }
.tgr__item:last-child:nth-child(3n+1) { grid-column: 1 / -1; }
.tgr__item:last-child:nth-child(3n+1) .tgr__cartao { flex-direction: row; }
.tgr__item:last-child:nth-child(3n+1) .tgr__capa { flex: 0 0 calc((100% - 2 * var(--gap)) / 3 + var(--gap)); aspect-ratio: auto; min-height: 100%; }
.tgr__item:last-child:nth-child(3n+1) .tgr__corpo { justify-content: center; }
/* o cartão branco do canvas (.nu-cartao-b): raio 24 e a sombra de base em
   repouso; sob o ponteiro sobe 2px e ganha a sombra erguida; apertado, afunda;
   o anel de foco abraça o cartão */
.tgr__cartao {
  display: flex; flex-direction: column; height: 100%; border-radius: var(--nu-r-cartao-g); overflow: hidden;
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); color: inherit;
  container: tese / inline-size; -webkit-tap-highlight-color: transparent;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
@media (hover: hover) {
  .tgr__cartao:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
}
.tgr__cartao:active { transform: scale(.995); transition-duration: var(--nu-dur-rapida); }
.tgr__cartao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
/* a capa: só quando a tese tem imagem */
.tgr__capa { position: relative; display: block; aspect-ratio: 16 / 9; background: var(--nu-ink); overflow: hidden; }
.tgr__capa-img {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
  /* a capa traz o selo "PESQUISA" na vertical, desenhado na própria imagem,
     na borda esquerda: no recorte largo ele aparece; o zoom ancorado à direita
     o deixa fora do quadro */
  transform: scale(1.14); transform-origin: 100% 50%;
  transition: transform var(--nu-dur-lenta) var(--nu-ease-saida);
}
.tgr__cartao:hover .tgr__capa-img { transform: scale(1.18); }
.tgr__corpo { flex: 1; display: flex; flex-direction: column; padding: 24px 24px 20px; }
.tgr__topo-l { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 28px; }
.tgr__tema { display: flex; align-items: center; gap: 6px; min-width: 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); }
.tgr__ponto { color: var(--nu-sand); }
/* "Seguindo": o estado, no selo da base */
.tgr__seguindo, .tgr__seu { flex: none; }
.tgr__nome { margin-top: 8px; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; text-wrap: balance; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.tgr__cartao:hover .tgr__nome { color: var(--nu-blue-text); }
/* a tese numa frase, em até duas linhas */
.tgr__frase {
  margin-top: 8px; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.5;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
/* a convicção e o retorno: uma linha de texto (o número em tinta, o retorno no tom) */
.tgr__meta { display: flex; flex-direction: column; gap: 2px; margin-top: 16px; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.4; font-variant-numeric: tabular-nums; }
.tgr__meta b { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.tgr__ret--alta { color: var(--nu-green-text); font-weight: var(--nu-w-medio); }
.tgr__ret--queda { color: var(--nu-red-text); font-weight: var(--nu-w-medio); }
/* os papéis: quantos ativos em texto, os primeiros no NuTicker e o "+N" neutro */
.tgr__papeis { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 12px; }
.tgr__ativos { margin-right: 4px; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.tgr__tk--estreita { display: none; }
/* o que vier logo antes do pé (os papéis, ou a meta sem papéis) abre o respiro */
.tgr__corpo > :nth-last-child(2) { margin-bottom: 20px; }
/* o pé: o desenho da convicção e a última mudança; a seta que abre */
.tgr__pe {
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  margin-top: auto; padding-top: 14px; border-top: 1px solid var(--nu-cartao-fio); min-height: 54px;
}
.tgr__evol { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
.tgr__conv-linha { flex: none; display: block; width: 56px; height: 24px; color: var(--nu-blue); }
.tgr__mudou { min-width: 0; overflow: hidden; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.35; font-variant-numeric: tabular-nums; white-space: nowrap; text-overflow: ellipsis; }
.tgr__abrir { flex: none; display: inline-flex; align-items: center; gap: 6px; color: var(--nu-blue-text); font-size: 14.5px; font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-texto); white-space: nowrap; }
.tgr__abrir svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.tgr__cartao:hover .tgr__abrir svg { transform: translateX(3px); }

.tgr__cartao--sk { pointer-events: none; }
.tgr__sk-nome { margin-top: 12px; }
.tgr__sk-frase { margin-top: 10px; }
/* vazio e erro: a frase e o próximo passo, no lugar da grade */
.tgr__vazio { padding: 40px var(--lado) 0; animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor) both; }
.tgr__vazio-t { margin: 0; max-width: 46ch; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.35; }
.tgr__vazio-b { margin-top: 24px; }

/* ——— tablet: a ordem vira menu; celular: a barra rola de lado ——— */
@media (max-width: 1100px) {
  .tgr__seg, .tgr__ordem-r { display: none; }
  .tgr__select { display: block; }
}
@media (max-width: 900px) {
  .tgr__barra-in { padding: 16px 0 8px var(--lado); gap: 10px; }
  .tgr__chips { flex: 1; overflow-x: auto; scrollbar-width: none; padding: 2px var(--lado) 2px 0; }
  .tgr__chips::-webkit-scrollbar { display: none; }
  /* a barra inteira rola: o trilho fica do tamanho dele (mais forte que o .ntr do NuTrilho) */
  .tgr__chips .tgr__trilho { max-width: none; overflow: visible; }
  .tgr__ordem { display: none; }
  .tgr__conta .tgr__select { display: block; }
  .tgr__nome { font-size: 18px; }
  /* a fileira que rola esmaece na borda direita */
  .tgr__chips { -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 32px), transparent); mask-image: linear-gradient(90deg, #000 calc(100% - 32px), transparent); }
}
/* cartão estreito (celular, duas colunas no tablet): cabem dois papéis e o "+N" conta o terceiro */
@container tese (max-width: 372px) {
  .tgr__tk--3, .tgr__tk--larga { display: none; }
  .tgr__tk--estreita { display: inline-flex; }
}
@media (max-width: 1023px) {
  .tgr__grade { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tgr__item:last-child:nth-child(3n+1) { grid-column: auto; }
  .tgr__item:last-child:nth-child(3n+1) .tgr__cartao { flex-direction: column; }
  .tgr__item:last-child:nth-child(3n+1) .tgr__capa { flex: none; aspect-ratio: 16 / 9; min-height: 0; }
  .tgr__item:last-child:nth-child(2n+1) { grid-column: 1 / -1; }
}
@media (max-width: 640px) {
  .tgr__grade { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 560px) {
  .tgr__conta-rev { display: none; }
  /* o feed do celular: a capa mais baixa, para caber mais tese por tela */
  .tgr__capa { aspect-ratio: 2 / 1; }
}
@media (prefers-reduced-motion: reduce) {
  .tgr__barra-in, .tgr__conta, .tgr__grade, .tgr__vazio, .tgr__cartao, .tgr__nome, .tgr__capa-img, .tgr__barra, .tgr__abrir svg { animation: none; transition: none; }
  .tgr__cartao:hover, .tgr__cartao:active, .tgr__cartao:hover .tgr__abrir svg { transform: none; }
  /* a capa segue recortada (o zoom esconde o selo desenhado na imagem), sem crescer */
  .tgr__cartao:hover .tgr__capa-img { transform: scale(1.14); }
}
</style>
