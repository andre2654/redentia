<script setup lang="ts">
// Os três cartões do Início de quem assina (ZHomeLogada, 07/12/2026), embaixo da
// caixa de conversa. Tudo é da carteira da pessoa e nada entra no HTML do
// servidor (a borda cacheia a página): o pai só monta isto no cliente, com o
// perfil 'assinante'.
//  - Pede a sua atenção: os dois primeiros avisos do motor da carteira
//    (useAvisoDaCarteira, o urgente na frente), a mesma lista do botão "N pontos
//    de atenção" do azul. Antes das 10h de um dia de pregão, nada (a regra da
//    carteira, avisosLiberados). O motor olhou e nada pede: o cartão diz isso;
//  - Quem mexeu hoje: os três papéis que mais mexeram no R$ do dia (o
//    /portfolio/today, o mesmo `resultado` da /carteira);
//  - Proventos: o que está anunciado para as posições, de hoje em diante (a
//    agenda × a quantidade, useProventosAReceber), e o próximo pagamento.
// O R$ segue o olho do azul. Carregando é esqueleto, na altura do cartão pronto.
import type { CarteiraResumoVM } from '~/types/carteira'
import { quemMexeuHoje } from '~/utils/inicio'
import { reais } from '~/utils/moldura'

const props = defineProps<{
  resumo: CarteiraResumoVM | null
  /** os avisos do dia; null = sem resposta (ou ainda não liberados) */
  pontos: { id: string; titulo: string }[] | null
  /** a consulta dos avisos voltou (com ou sem resposta) */
  consultado: boolean
  olhados: number | null
}>()

const { visiveis } = useValoresVisiveis()
const aReceber = useProventosAReceber()
onMounted(() => { void aReceber.carregar() })

const esconder = (s: string) => (visiveis.value ? s : s.replace(/R\$\s?[\d.,]+( mil| milhões?| bi)?/g, 'R$ ••••'))
const avisos = computed(() => (props.pontos ?? []).slice(0, 2).map((a) => ({ id: a.id, titulo: esconder(a.titulo) })))
const mexeram = computed(() => quemMexeuHoje(props.resumo?.resultado?.linhas))
const valor = (v: number, sinal = false) => (visiveis.value ? reais(v, sinal) : sinal ? `${v < 0 ? '−' : '+'}R$ ••••` : 'R$ ••••')
</script>

<template>
  <section class="hcc" aria-label="A sua carteira hoje">
    <!-- Pede a sua atenção -->
    <article class="hcc__cartao">
      <NuxtLink to="/carteira" class="hcc__cab">
        <h2 class="hcc__titulo">Pede a sua atenção</h2>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
      </NuxtLink>
      <template v-if="pontos && avisos.length">
        <NuxtLink v-for="a in avisos" :key="a.id" to="/carteira" class="hcc__aviso" data-clarity-mask="true">
          <i aria-hidden="true" /><span>{{ a.titulo }}</span>
        </NuxtLink>
      </template>
      <p v-else-if="pontos" class="hcc__nada">
        <i aria-hidden="true" />Nada pede a sua atenção hoje.<template v-if="olhados"> A {{ MARCA.nome }} conferiu {{ olhados }} {{ olhados === 1 ? 'ponto' : 'pontos' }} da sua carteira.</template>
      </p>
      <p v-else-if="consultado" class="hcc__nada hcc__nada--cinza">Os avisos de hoje aparecem na sua carteira.</p>
      <span v-else class="hcc__esq" aria-hidden="true">
        <NuSkeleton variant="line" width="88%" height="16px" radius="chip" />
        <NuSkeleton variant="line" width="72%" height="16px" radius="chip" />
      </span>
      <!-- o que traz a pessoa de volta sem abrir o site: onde ela recebe estes avisos (e-mail, WhatsApp) -->
      <span class="hcc__vao" />
      <NuxtLink to="/avisos" class="hcc__canal">Escolher onde receber os avisos</NuxtLink>
    </article>

    <!-- Quem mexeu hoje -->
    <article class="hcc__cartao">
      <NuxtLink to="/carteira" class="hcc__cab">
        <h2 class="hcc__titulo">Quem mexeu hoje</h2>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
      </NuxtLink>
      <ul v-if="mexeram.length" class="hcc__lista">
        <li v-for="m in mexeram" :key="m.ticker">
          <NuxtLink :to="`/asset/${m.ticker}`" class="hcc__papel" data-clarity-mask="true">
            <NuAssetLogo :ticker="m.ticker" :letter="m.ticker.charAt(0)" tile-bg="var(--nu-band)" tile-fg="var(--nu-ink)" :size="28" :radius="8" decorativo />
            <span class="hcc__nome">{{ m.nome }}</span>
            <span class="hcc__valor" :class="m.diaValor < 0 ? 'hcc__valor--queda' : 'hcc__valor--alta'">{{ valor(m.diaValor, true) }}</span>
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="hcc__nada hcc__nada--cinza">O preço de hoje ainda não chegou para os seus papéis.</p>
    </article>

    <!-- Proventos -->
    <article class="hcc__cartao">
      <NuxtLink to="/carteira#renda" class="hcc__cab">
        <h2 class="hcc__titulo">Proventos</h2>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
      </NuxtLink>
      <template v-if="aReceber.estado.value === 'pronto' && aReceber.valor.value">
        <p class="hcc__total" data-clarity-mask="true">{{ valor(aReceber.valor.value.total) }} <span>a receber</span></p>
        <span class="hcc__vao" />
        <NuxtLink :to="`/dividendos/${aReceber.valor.value.proximo.ticker}`" class="hcc__proximo" data-clarity-mask="true">
          <NuAssetLogo :ticker="aReceber.valor.value.proximo.ticker" :letter="aReceber.valor.value.proximo.ticker.charAt(0)" tile-bg="var(--nu-white)" tile-fg="var(--nu-ink)" :size="30" :radius="8" decorativo />
          <span class="hcc__nome"><b>{{ aReceber.valor.value.proximo.ticker }}</b> <span>em {{ aReceber.valor.value.proximo.dia }}</span></span>
          <b>{{ valor(aReceber.valor.value.proximo.valor) }}</b>
        </NuxtLink>
      </template>
      <p v-else-if="aReceber.estado.value === 'pronto'" class="hcc__nada hcc__nada--cinza">Nenhum provento anunciado para os seus papéis nos próximos meses.</p>
      <p v-else-if="aReceber.estado.value === 'erro'" class="hcc__nada hcc__nada--cinza">
        A agenda não carregou agora. <button type="button" class="hcc__de-novo" @click="aReceber.estado.value = 'fechado'; aReceber.carregar()">Tentar de novo</button>
      </p>
      <span v-else class="hcc__esq" aria-hidden="true">
        <NuSkeleton variant="line" width="60%" height="28px" radius="chip" />
        <NuSkeleton width="100%" height="46px" radius="card" />
      </span>
    </article>
  </section>
</template>

<style scoped>
.hcc { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.hcc__cartao {
  box-sizing: border-box; display: flex; flex-direction: column; min-width: 0;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-m); box-shadow: var(--nu-cartao-sombra);
  padding: 18px 22px 18px 24px;
}
.hcc__cab {
  display: flex; align-items: center; justify-content: space-between; height: 26px; border-radius: 8px; color: var(--nu-ink);
}
.hcc__cab svg { color: var(--nu-gray); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.hcc__cab:hover svg { transform: translateX(3px); color: var(--nu-ink); }
.hcc__cab:focus-visible, .hcc__aviso:focus-visible, .hcc__papel:focus-visible, .hcc__proximo:focus-visible, .hcc__de-novo:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }
.hcc__titulo { margin: 0; font-size: 17px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.hcc__aviso { display: flex; gap: 12px; padding: 14px 0; color: var(--nu-ink); font-size: 15px; line-height: 1.4; font-weight: var(--nu-w-medio); border-radius: 8px; }
.hcc__aviso + .hcc__aviso { border-top: 1px solid var(--nu-band); padding-bottom: 0; }
.hcc__aviso i, .hcc__nada i { width: 8px; height: 8px; border-radius: var(--nu-r-pill); background: var(--nu-azul-aviso); margin-top: 7px; flex: none; }
.hcc__aviso:hover span { text-decoration: underline; text-underline-offset: 3px; }
.hcc__nada { display: flex; gap: 12px; margin: 14px 0 0; font-size: 15px; line-height: 1.45; color: var(--nu-ink); }
.hcc__nada i { background: var(--nu-green); }
.hcc__nada--cinza { display: block; color: var(--nu-gray); }
.hcc__esq { display: flex; flex-direction: column; gap: 12px; margin-top: 16px; }
.hcc__lista { list-style: none; margin: 14px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.hcc__papel { display: flex; align-items: center; gap: 10px; font-size: 14px; color: var(--nu-ink); border-radius: 8px; }
.hcc__papel:hover .hcc__nome { text-decoration: underline; text-underline-offset: 3px; }
.hcc__nome { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hcc__nome span { color: var(--nu-gray); }
.hcc__valor { font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.hcc__valor--alta { color: var(--nu-green-text); }
.hcc__valor--queda { color: var(--nu-red-text); }
.hcc__total { margin: 10px 0 0; font-size: 26px; line-height: 1.1; font-weight: var(--nu-w-medio); letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.hcc__total span { font-size: 15px; letter-spacing: 0; color: var(--nu-gray); }
.hcc__vao { flex: 1; min-height: 12px; }
.hcc__proximo {
  display: flex; align-items: center; gap: 10px; margin-top: 12px; padding: 8px 12px; border-radius: 16px;
  background: var(--nu-page); font-size: 14px; color: var(--nu-ink);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.hcc__proximo:hover { background: var(--nu-cream-2); }
.hcc__proximo b { font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.hcc__proximo .hcc__nome b { font-weight: var(--nu-w-medio); }
.hcc__canal {
  align-self: flex-start; display: inline-flex; align-items: center; min-height: 44px; margin: 6px 0 -10px;
  color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio);
  text-decoration: underline; text-decoration-color: var(--nu-line); text-decoration-thickness: 1px; text-underline-offset: 3px;
  transition: color var(--nu-dur-media) var(--nu-ease-cor);
}
.hcc__canal:hover { color: var(--nu-ink); }
.hcc__canal:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; border-radius: 4px; }
.hcc__de-novo { border: 0; background: none; padding: 0; font: inherit; color: var(--nu-blue-text); font-weight: var(--nu-w-medio); cursor: pointer; border-radius: 6px; }
.hcc__de-novo:hover { text-decoration: underline; }

@media (max-width: 1023px) {
  .hcc { grid-template-columns: minmax(0, 1fr); gap: 12px; }
}
</style>
