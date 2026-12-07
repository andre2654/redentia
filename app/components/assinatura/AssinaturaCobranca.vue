<script setup lang="ts">
// A linha da cobrança escrita com datas (Q1QuizResultado, 07/12/2026): hoje
// R$ 0,00, o aviso por e-mail na véspera e a primeira cobrança. As datas vêm
// de utils/cobranca.ts, no fuso de São Paulo. O aviso da véspera é só por
// e-mail: o WhatsApp não manda esse aviso, então a linha não promete.
// Identidade nova (07/12/2026): a frase inteira do canvas em cada passo
// ("R$ 0,00. Tudo liberado.", "Primeira cobrança, R$ 19,99."), 14px no dia e
// 15px na frase; a compacta continua curta.
// `compacta`: uma linha só, com pontos no meio (para caber sob um botão).
// `tom`: 'claro' sobre creme ou branco, 'escuro' sobre navy ou azul.
import { PRECO_MENSAL } from '~/utils/assinatura'
import { datasDoTeste } from '~/utils/cobranca'

const props = withDefaults(defineProps<{ tom?: 'claro' | 'escuro'; compacta?: boolean }>(), { tom: 'claro', compacta: false })

const datas = datasDoTeste()
// o teste libera tudo desde o primeiro dia (o acesso de quem assina), e o aviso da véspera é só por e-mail
const passos = props.compacta
  ? [
      { quando: 'Hoje', oque: 'R$ 0,00' },
      { quando: datas.avisoTxt, oque: 'aviso por e-mail' },
      { quando: datas.cobrancaTxt, oque: `${PRECO_MENSAL}/mês` },
    ]
  : [
      { quando: 'Hoje', oque: 'R$ 0,00. Tudo liberado.' },
      { quando: datas.avisoTxt, oque: 'Aviso por e-mail.' },
      { quando: datas.cobrancaTxt, oque: `Primeira cobrança, ${PRECO_MENSAL}.` },
    ]
</script>

<template>
  <ol class="aco" :class="[`aco--${props.tom}`, { 'aco--compacta': props.compacta }]" aria-label="Como funciona a cobrança">
    <li v-for="(p, i) in passos" :key="i" class="aco__passo" :class="{ 'aco__passo--hoje': i === 0 }">
      <span v-if="!props.compacta" class="aco__ponto" aria-hidden="true" />
      <span class="aco__texto">
        <strong class="aco__quando">{{ p.quando }}</strong>
        <span class="aco__oque">{{ p.oque }}</span>
      </span>
    </li>
  </ol>
</template>

<style scoped>
.aco {
  --aco-tinta: var(--nu-ink);
  --aco-sec: var(--nu-gray);
  --aco-trilho: var(--nu-painel-fio);
  --aco-ponto: var(--nu-white);
  --aco-ponto-borda: var(--nu-line);
  --aco-ativo: var(--nu-blue);
  --aco-ativo-halo: var(--nu-blue-on-blue-2);
  margin: 0; padding: 0; list-style: none;
  display: flex; flex-direction: column;
  font-family: var(--nu-font); font-variant-numeric: tabular-nums; color: var(--aco-tinta);
}
.aco--escuro {
  --aco-tinta: var(--nu-cream-text);
  --aco-sec: var(--nu-cream-text-70);
  --aco-trilho: var(--nu-cream-text-12);
  --aco-ponto: transparent;
  --aco-ponto-borda: var(--nu-cream-text-45);
  --aco-ativo: var(--nu-blue-soft);
  --aco-ativo-halo: var(--nu-cream-text-12);
}

.aco__passo { position: relative; display: flex; gap: 14px; padding-bottom: 14px; }
.aco__passo:last-child { padding-bottom: 0; }
/* o trilho que liga um ponto ao próximo */
.aco__passo:not(:last-child)::before {
  content: ''; position: absolute; left: 5px; top: 21px; bottom: 0; width: 2px; background: var(--aco-trilho);
}
.aco__ponto {
  flex: none; width: 12px; height: 12px; margin-top: 5px; box-sizing: border-box;
  border-radius: 50%; border: 2px solid var(--aco-ponto-borda); background: var(--aco-ponto);
}
.aco__passo--hoje .aco__ponto { border: none; background: var(--aco-ativo); box-shadow: 0 0 0 4px var(--aco-ativo-halo); }
.aco__texto { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.aco__quando { font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.aco__oque { font-size: 15px; color: var(--aco-sec); line-height: 1.35; }

/* compacta: "Hoje R$ 0,00 · Quarta, 09/12 aviso por e-mail · Quinta, 10/12 R$ 19,99/mês" */
.aco--compacta { flex-direction: row; flex-wrap: wrap; align-items: baseline; column-gap: 8px; row-gap: 2px; }
.aco--compacta .aco__passo { padding: 0; gap: 0; }
.aco--compacta .aco__passo::before { content: none; }
.aco--compacta .aco__passo:not(:last-child)::after { content: '·'; margin-left: 8px; color: var(--aco-sec); }
.aco--compacta .aco__texto { flex-direction: row; gap: 5px; white-space: nowrap; }
.aco--compacta .aco__quando, .aco--compacta .aco__oque { font-size: var(--nu-fs-xs); }
</style>
