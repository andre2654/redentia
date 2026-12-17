<script setup lang="ts">
import { CONVERSAS } from '~/content/home/conversas'

const temas = ['queda', 'proventos', 'indo'] as const
const assunto = ref<typeof temas[number]>('queda')
const aberto = ref(false)
</script>

<template>
  <aside class="amostra" :class="{ 'amostra--aberta': aberto }" aria-label="Exemplo da assinatura">
    <svg class="amostra__agua" viewBox="0 0 600 260" preserveAspectRatio="none" aria-hidden="true">
      <path v-for="n in 17" :key="n" :d="'M-8 ' + (30 + n * 11) + ' Q300 ' + (360 - n * 12) + ' 608 ' + (16 + n * 14)" />
    </svg>
    <h2>Sua carteira<br>no WhatsApp</h2>
    <button type="button" class="amostra__abrir" :aria-expanded="aberto" aria-controls="login-demo" @click="aberto = !aberto">
      <span>Aportou no WhatsApp<small>{{ aberto ? 'Fechar exemplo' : 'Ver exemplo da assinatura' }}</small></span>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    <div id="login-demo" class="amostra__janela">
      <ConversaAportou :assunto="assunto" compacta>
        <div class="amostra__temas" role="group" aria-label="Perguntas de exemplo">
          <button v-for="t in temas" :key="t" type="button" :aria-pressed="assunto === t" @click="assunto = t">
            {{ CONVERSAS[t].tema }}
          </button>
        </div>
      </ConversaAportou>
    </div>
    <p>Disponível com a carteira conectada na assinatura</p>
  </aside>
</template>

<style scoped>
.amostra { isolation: isolate; position: relative; overflow: hidden; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 32px; padding: 48px 28px; border-radius: 26px; background: var(--nu-hn-ceu-manha); color: var(--nu-white); text-align: center; }
.amostra__agua { position: absolute; inset: auto 0 0; width: 100%; height: 37%; z-index: -1; fill: none; stroke: var(--nu-white); opacity: .16; mask-image: linear-gradient(to right, black, transparent 42% 58%, black); }
.amostra h2 { margin: 0; font: 300 clamp(54px,5vw,82px)/.98 var(--nu-hn-serifa); letter-spacing: -.04em; }
.amostra p { margin: 0; font: 400 14px/1.4 var(--nu-font); }
.amostra__abrir { display: none; }
.amostra__janela { width: min(100%, 390px); border-radius: 18px; overflow: hidden; box-shadow: var(--nu-hn-sombra-janela); }
.amostra__temas { display: flex; gap: 5px; padding: 10px 12px; background: var(--nu-white); }
.amostra__temas button { flex: 1; min-height: 44px; padding: 0 6px; cursor: pointer; border: 0; border-radius: 9px; font: 500 14px var(--nu-font); color: var(--nu-hn-cinza-2); background: transparent; }
.amostra__temas button:hover { background: var(--nu-hn-papel); }
.amostra__temas button[aria-pressed=true] { background: var(--nu-hn-tinta); color: var(--nu-white); }
.amostra button:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 1px; }
@media (min-width: 900px) {
  .amostra__janela :deep(.cap__topo) { padding: 14px 18px; font-size: 16px; }
  .amostra__janela :deep(.cap__falas) { min-height: 272px; padding: 16px; justify-content: center; font-size: 16px; gap: 10px; }
  .amostra__janela :deep(.cap__fim .cfg) { width: 62px; }
}
@media (max-width: 899px) {
  .amostra { width: min(100%, 430px); padding: 0; border-radius: 16px; gap: 0; background-size: 100% 205%; }
  .amostra h2, .amostra p, .amostra:not(.amostra--aberta) .amostra__janela { display: none; }
  .amostra__abrir { display: flex; width: 100%; text-align: left; justify-content: space-between; align-items: center; border: none; background: transparent; padding: 18px 20px; font: 500 17px/1.4 var(--nu-font); color: inherit; cursor: pointer; }
  .amostra__abrir:focus-visible { outline-offset: -4px; outline-color: var(--nu-white); }
  .amostra__abrir small { display: block; font-size: 13px; font-weight: 400; }
  .amostra--aberta .amostra__abrir svg { transform: rotate(180deg); }
  .amostra--aberta { background-size: auto; }
  .amostra__janela { width: calc(100% - 16px); margin-bottom: 8px; border-radius: 12px; }
  .amostra__temas { padding: 6px; gap: 2px; }
  .amostra__temas button { font-size: 13px; }
}
</style>
