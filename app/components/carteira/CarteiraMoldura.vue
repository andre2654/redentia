<template>
  <div class="cmo-caixa">
    <div class="cmo__abertura">
      <div class="cmo__cena">
        <slot name="topo" />
      </div>
      <div class="cmo__contas">
        <slot name="contas" />
      </div>
    </div>
    <div class="cmo">
      <div class="cmo__conteudo"><slot /></div>
    </div>
  </div>
</template>

<style scoped>
.cmo-caixa { container: moldura / inline-size; background: var(--nu-hn-papel);
  --noite: #050712;
  --luz: radial-gradient(ellipse 100% 82% at 92% -12%, #335ee8 0%, #172d7b 37%, #0b1436 66%, transparent 100%);
}
.cmo__abertura {
  margin: 8px; color: var(--nu-white); border-radius: 14px;
  background: var(--luz), var(--noite);
}
.cmo__cena {
  container: doc / inline-size; display: flex; flex-direction: column;
  min-height: clamp(348px, 58svh, 620px);
}
.cmo__contas { container: contas / inline-size; padding: 0 clamp(10px,3cqi,36px) 12px; }
@media (max-width: 759px) and (max-height: 820px) {
  .cmo__cena { min-height: max(348px, 100svh - 224px); }
}
@container moldura (min-width: 760px) {
  .cmo__cena { min-height: clamp(340px, 100svh - 270px, 700px); }
  .cmo__contas { padding-block: 0 clamp(12px, 8svh - 42px, 22px); }
}
/* Nas telas altas já cabe o início da distribuição acima do chat. */
@media (min-width: 760px) and (height > 1000px) {
  .cmo__cena { min-height: clamp(560px, 100svh - 450px, 700px); }
}
@media (max-height: 620px) and (max-width: 760px) {
  .cmo__contas { padding-bottom: 6px; }
}

.cmo {
  --cvi-g: clamp(16px, 5cqi, 68px);
  max-width: calc(1120px + 2 * var(--cvi-g)); margin: auto;
  color: var(--nu-hn-tinta); font-variant-numeric: tabular-nums;
}
.cmo__conteudo { container: doc / inline-size; }
/* Espaço para o campo flutuante quando o próximo título fica na dobra. */
@media (min-width: 760px) and (max-height: 1000px) {
  html.nu-chat-barra .cmo__abertura { margin-bottom: 94px; }
}
@media (max-width: 759px) and (max-height: 820px) {
  html.nu-chat-barra .cmo__abertura { margin-bottom: 86px; }
}
</style>
