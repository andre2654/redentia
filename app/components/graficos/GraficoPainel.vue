<script setup lang="ts">
import { codigoEmbed, AVISO, type Grafico } from '~/utils/graficos'
import { alturaDoGrafico } from '~/utils/graficos-svg'

const props = defineProps<{ grafico: Grafico }>()
const codigo = computed(() => codigoEmbed(props.grafico, alturaDoGrafico(props.grafico)))
const copiado = ref(false)

async function copiar() {
  try {
    await navigator.clipboard.writeText(codigo.value)
    copiado.value = true
  } catch {
    copiado.value = false
  }
}
</script>

<template>
  <section :id="grafico.ancora" class="gp">
    <h2>{{ grafico.titulo }}</h2>
    <p class="gp-linha">{{ grafico.linha }}</p>
    <div class="gp-chart" role="list">
      <div v-for="barra in grafico.barras" :key="barra.rotulo" class="gp-row" role="listitem">
        <span class="gp-rotulo">{{ barra.rotulo }}</span>
        <span class="gp-trilho" aria-hidden="true">
          <span class="gp-fill" :style="{ width: `${Math.round(barra.preenchimento * 1000) / 10}%` }" />
        </span>
        <span class="gp-valor">{{ barra.valorTexto }}</span>
      </div>
    </div>
    <p class="gp-fonte">{{ grafico.fonte }}</p>
    <p class="gp-data">{{ grafico.dataTexto }}</p>
    <p class="gp-nota">{{ grafico.nota }}</p>
    <p class="gp-aviso">{{ AVISO }}</p>
    <p class="gp-marca">aportou.com.br</p>
    <div class="gp-acoes">
      <a class="nu-botao nu-botao--p nu-botao--contorno gp-baixar" :href="grafico.pngPath" download>Baixar PNG</a>
    </div>
    <div class="gp-embed">
      <p class="gp-embed-rotulo">Código para incorporar. Uso livre com crédito.</p>
      <textarea class="gp-code" readonly rows="3" :value="codigo" />
      <button type="button" class="nu-botao nu-botao--p nu-botao--carvao gp-copiar" @click="copiar">
        {{ copiado ? 'Copiado' : 'Copiar código' }}
      </button>
    </div>
  </section>
</template>

<style scoped>
/* Repasse da identidade (07/12/2026): o gráfico no cartão branco do canvas,
   título de seção de 30px, barras cobalto no trilho creme, os botões da base
   (Copiar o código é a ação forte, carvão; Baixar PNG, a secundária) e nenhum
   hex local. A marca embaixo diz aportou.com.br (no B2C nada visível diz
   Redentia). */
.gp {
  scroll-margin-top: 24px;
  padding: clamp(24px, 3vw, 32px);
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra);
}
h2 {
  margin: 0; color: var(--nu-ink);
  font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance;
}
.gp-linha { margin: 8px 0 0; max-width: 62ch; color: var(--nu-gray); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.6; }
.gp-chart { margin-top: 24px; padding-top: 8px; border-top: 1px solid var(--nu-cartao-fio); }
.gp-row {
  display: grid;
  grid-template-columns: minmax(140px, 220px) minmax(0, 1fr) auto;
  column-gap: 16px;
  row-gap: 8px;
  align-items: center;
  margin-top: 16px;
}
.gp-rotulo, .gp-valor { color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.3; }
.gp-valor { font-variant-numeric: tabular-nums; white-space: nowrap; }
.gp-trilho { display: block; width: 100%; min-width: 0; height: 12px; border-radius: var(--nu-r-pill); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); overflow: hidden; }
.gp-fill { display: block; height: 100%; border-radius: var(--nu-r-pill); background: var(--nu-blue); }
.gp-fonte, .gp-data, .gp-nota, .gp-aviso, .gp-marca { margin: 12px 0 0; max-width: 68ch; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.gp-fonte { margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--nu-cartao-fio); }
.gp-aviso, .gp-marca { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.gp-acoes { margin-top: 20px; }
.gp-embed { margin-top: 20px; }
.gp-embed-rotulo { margin: 0 0 8px; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); }
.gp-code {
  display: block; width: 100%; box-sizing: border-box; margin: 0; padding: 12px 16px;
  border: 0; border-radius: var(--nu-r-cartao-p); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio);
  color: var(--nu-ink); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; line-height: 1.45;
  resize: vertical; white-space: pre-wrap; overflow-wrap: anywhere;
}
.gp-code:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.gp-copiar { margin-top: 12px; }

@media (max-width: 720px) {
  .gp-row { grid-template-columns: minmax(0, 1fr) auto; }
  .gp-rotulo { grid-column: 1; grid-row: 1; }
  .gp-valor { grid-column: 2; grid-row: 1; justify-self: end; }
  .gp-trilho { grid-column: 1 / -1; grid-row: 2; }
  .gp { padding: 20px; }
}
</style>
