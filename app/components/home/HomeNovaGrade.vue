<script setup lang="ts">
import { CONTAS_EXEMPLO, DESTINO_CONECTAR, PATRIMONIO_EXEMPLO, PROVENTOS_EXEMPLO } from '~/content/home/exemplo'

// Em telas estreitas, a pessoa escolhe qual exemplo quer explorar.
const opcoes = ['Bancos', 'WhatsApp', 'Proventos', 'Divisão'] as const
const selecionada = ref<typeof opcoes[number]>('Bancos')
</script>

<template>
  <section id="como" class="hn-col hn-secao hn-depois hgr" aria-labelledby="hgr-titulo">
    <div class="hn-cabeca">
      <h2 id="hgr-titulo" class="hn-se hn-h2">Carteira de exemplo</h2>
      <NuxtLink class="hn-bt hn-bt--tinta" :to="DESTINO_CONECTAR">Conectar minha carteira <HomeNovaSeta /></NuxtLink>
    </div>

    <div class="hgr__opcoes" role="group" aria-label="Ver exemplo">
      <button v-for="opcao in opcoes" :key="opcao" type="button" :aria-pressed="opcao === selecionada"
        @click="selecionada = opcao">{{ opcao }}</button>
    </div>
    <div class="hgr__grade">
      <article class="hgr__bloco" :class="{ 'hgr__ativo': selecionada === 'Bancos' }">
        <div class="hgr__texto">
          <h3 class="hn-se hgr__nome">Seus bancos juntos</h3>
          <p>O saldo de cada banco e o total.</p>
        </div>
        <div class="hgr__peca">
          <div class="hgr__soma">
            <div class="hgr__ligados">
              <ul>
                <li v-for="c in CONTAS_EXEMPLO" :key="c.nome">
                  <span class="hn-banco"><img :src="c.logo" alt="" width="26" height="26" loading="lazy" decoding="async"></span>
                  <span class="hgr__banco">{{ c.nome }}</span>
                  <span class="hgr__saldo">{{ c.valor }}</span>
                </li>
              </ul>
            </div>
            <div class="hgr__total">
              <p class="hn-mo hgr__rotulo">Saldo total</p>
              <p class="hgr__numero">{{ PATRIMONIO_EXEMPLO }}</p>
              <div class="hgr__partes" aria-hidden="true">
                <span v-for="c in CONTAS_EXEMPLO" :key="c.nome" :style="{ width: `${c.parte}%`, opacity: c.peso }" />
              </div>
              <p class="hgr__nota">Atualização diária</p>
            </div>
          </div>
        </div>
      </article>

      <article class="hgr__bloco" :class="{ 'hgr__ativo': selecionada === 'WhatsApp' }">
        <div class="hgr__texto">
          <h3 class="hn-se hgr__nome">Avisos no WhatsApp</h3>
          <p>Receba o aviso e pergunte quanto falta cair.</p>
        </div>
        <div class="hgr__peca">
          <ConversaAportou assunto="proventos" compacta />
          <a class="hgr__campo" href="#conversa">Ver outras conversas <HomeNovaSeta /></a>
        </div>
      </article>

      <article class="hgr__bloco" :class="{ 'hgr__ativo': selecionada === 'Proventos' }">
        <div class="hgr__texto">
          <h3 class="hn-se hgr__nome">Proventos por mês</h3>
          <p>Dividendos, juros e aluguéis.</p>
        </div>
        <div class="hgr__peca">
          <div><p class="hgr__numero">{{ PROVENTOS_EXEMPLO.total }}</p><p class="hgr__nota">{{ PROVENTOS_EXEMPLO.periodo }}</p></div>
          <div class="hgr__barras" aria-hidden="true">
            <span v-for="(alt, i) in PROVENTOS_EXEMPLO.barras" :key="i" :class="{ 'hgr__barra--ultimo': i === PROVENTOS_EXEMPLO.barras.length - 1 }" :style="{ height: `${alt}%` }" />
          </div>
          <div class="hn-mo hgr__meses" aria-hidden="true"><span v-for="(l, i) in PROVENTOS_EXEMPLO.meses" :key="i">{{ l[0] }}</span></div>
        </div>
      </article>

      <article class="hgr__bloco" :class="{ 'hgr__ativo': selecionada === 'Divisão' }">
        <div class="hgr__texto">
          <h3 class="hn-se hgr__nome">Divisão da carteira</h3>
          <p>Quanto pesa cada classe de investimento.</p>
        </div>
        <div class="hgr__peca">
          <div class="hgr__mapa" role="img" aria-label="Carteira de exemplo: 46% em ações, 27% em renda fixa, 22% em fundos imobiliários e 5% em caixa.">
            <div class="hgr__fatia hgr__fatia--1"><span>Ações</span><span>46%</span></div>
            <div class="hgr__fatia hgr__fatia--2"><span>Renda fixa</span><span>27%</span></div>
            <div class="hgr__fatia hgr__fatia--3"><span>FIIs</span><span>22%</span></div>
            <div class="hgr__fatia hgr__fatia--caixa"><span>Caixa</span><span>5%</span></div>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.hgr { scroll-margin-top: 90px; }
.hgr__opcoes { display: none; }
.hgr__grade { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 16px; }
.hgr__bloco { padding: clamp(20px, 2.1vw, 32px); display: flex; flex-direction: column; gap: 22px; background: var(--nu-hn-painel); border-radius: 16px; }
.hgr__texto { display: grid; gap: 6px; }
.hgr__nome { font-size: clamp(28px, 2.5vw, 36px); }
.hgr__texto p { color: var(--nu-hn-cinza); font-size: 15px; line-height: 1.5; }
.hgr__peca { display: flex; flex-direction: column; gap: 12px; margin-block: auto; min-width: 0; }
.hgr__peca :deep(.cap) { background: var(--nu-hn-creme); }
.hgr__campo { display: flex; align-items: center; justify-content: space-between; min-height: 44px; color: inherit; text-decoration: none; font-size: 15px; }
.hgr__campo:hover { text-decoration: underline; text-underline-offset: 4px; }
.hgr__campo :deep(svg) { transform: rotate(-90deg); }
.hgr .hgr__numero { font-size: clamp(26px, 2.6vw, 38px); font-weight: 500; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.hgr__nota, .hgr__rotulo { color: var(--nu-hn-cinza); font-size: 13px; }
.hgr__soma { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); background: var(--nu-hn-branco); border-radius: 12px; overflow: hidden; box-shadow: var(--nu-hn-sombra-peca); }
.hgr__ligados ul { margin: 0; padding: 6px 16px; list-style: none; }
.hgr__ligados li { display: flex; align-items: center; gap: 7px; padding: 13px 0; font-size: 14px; }
.hgr__ligados li + li { border-top: 1px solid var(--nu-hn-fio); }
.hgr__saldo { margin-left: auto; font-variant-numeric: tabular-nums; }
.hgr__total { display: flex; flex-direction: column; justify-content: center; gap: 9px; padding: 16px; background: var(--nu-hn-creme); }
.hgr__partes { display: flex; gap: 3px; }
.hgr__partes span { height: 8px; border-radius: 4px; background: var(--nu-hn-azul); }
.hgr__barras, .hgr__meses { display: grid; grid-template-columns: repeat(11, minmax(0, 1fr)); gap: 6px; align-items: end; }
.hgr__barras { height: 120px; }
.hgr__barras span { border-radius: 4px; background: var(--nu-hn-mapa-1); }
.hgr__barras .hgr__barra--ultimo { background: var(--nu-hn-azul); }
.hgr__meses { font-size: 11px; color: var(--nu-hn-cinza); text-align: center; }
/* diz onde está o seu dinheiro */
.hgr__mapa { display: grid; grid-template-columns: 46fr 27fr 27fr; grid-template-rows: 3fr 1fr; gap: 4px; height: 212px; color: var(--nu-hn-tinta-azul); font-size: 13px; }
.hgr__fatia { display: flex; flex-direction: column; gap: 2px; padding: 10px; border-radius: 4px; }
.hgr__fatia span + span { opacity: .72; }
.hgr__fatia--1 { grid-row: 1 / 3; background: var(--nu-hn-mapa-1); }
.hgr__fatia--2 { background: var(--nu-hn-mapa-2); }
.hgr__fatia--3 { background: var(--nu-hn-mapa-3); }
.hgr__fatia--caixa { grid-column: 2 / 4; flex-direction: row; align-items: center; gap: 6px; padding: 0 10px; background: var(--nu-hn-mapa-caixa); color: var(--nu-hn-cinza-2); }

@media (max-width: 1130px) {
  .hgr__soma { grid-template-columns: minmax(0, 1fr); }
  .hgr__ligados li { padding-block: 7px; }
  .hgr__total { gap: 6px; }
  .hgr__total .hgr__nota { display: none; }
}
@media (max-width: 800px) {
  .hgr .hn-bt { display: none; }
  .hgr .hn-cabeca { margin-bottom: 20px; }
  .hgr__opcoes { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 4px; margin: 0 0 12px; }
  .hgr__opcoes button { font: 500 14px var(--nu-font); cursor: pointer; padding: 4px; border: 1px solid var(--nu-hn-fio-2); background: transparent; color: var(--nu-hn-tinta); border-radius: 8px; min-height: 44px; }
  .hgr__opcoes [aria-pressed=true] { background: var(--nu-hn-tinta); color: var(--nu-hn-branco); }
  .hgr__grade { grid-template-columns: minmax(0,1fr); }
  .hgr__bloco { padding: 18px; gap: 14px; }
  .hgr__bloco:not(.hgr__ativo) { display: none; }
  .hgr__peca :deep(.cap__fim) { gap: 2px; }
  .hgr__peca :deep(.cap__canal) { font-size: 11px; }
  .hgr__peca :deep(.cap__topo) { gap: 5px; }
  .hgr__peca :deep(.cap__resposta) { padding: 7px; }
  .hgr__fatia { padding: 7px; font-size: 12px; }
  .hgr__fatia--caixa { align-items: center; }
}
@media (max-width: 409px) {
  .hgr__opcoes { grid-template-columns: repeat(2,minmax(0,1fr)); }
}
@media (max-width: 800px) and (prefers-reduced-motion: no-preference) {
  .hgr__ativo { animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida); }
}
</style>
