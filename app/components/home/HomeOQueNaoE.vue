<script setup lang="ts">
// "O que a Aportou não é." (11/11/2026): a peça do quadro Home que entra na
// home de verdade, logo depois do "como funciona". É o posicionamento da marca
// (contrato, seção 1: não é corretora, não é guru, não diz "compre" nem
// "venda") e o cartão "SEUS DADOS", na faixa da marca (NuFaixaMarca), sobre a
// sálvia.
//
// Só entra aqui o que o site já sustenta em outro lugar:
//  - Open Finance regulado pelo Banco Central, só leitura, sem ver a senha do
//    banco e sem vender dado: o FAQ da home (useMercado, MERCADO_FAQS) e o
//    cartão "Só leitura" do /assinar (AssinaturaBancos);
//  - desconectar o banco quando quiser: o botão "Desconectar" da conta
//    (ContaOpenFinance).
// O quadro dizia "Você apaga a conta quando quiser". O site não tem esse
// caminho (não há exclusão de conta em /conta, e a Política de Privacidade não
// descreve o pedido), então a linha ficou de fora; no lugar dela, o que existe:
// desconectar o banco. O "Não é guru" do quadro falava em "carteira
// recomendada"; aqui ficou só o que o site garante (não vende curso nem sala
// de sinais, e não promete ganho: "Simulações não garantem resultado").
//
// Robustez (11/11/2026): a entrada é o v-revelar (o eyebrow, o título e as três
// linhas em cascata; o cartão sobe junto), os espaços seguem o ritmo de 8 px e
// a seção, o de 72 a 128 px na coluna de 1.240 (--nu-coluna).

const NAO_E = [
  { t: 'Não é corretora.', d: 'Seu dinheiro continua onde está. A Aportou só lê a sua carteira.' },
  { t: 'Não é guru.', d: 'Não vende curso nem sala de sinais, e não promete ganho.' },
  { t: 'Não diz “compre” nem “venda”.', d: 'Mostra o dado, explica o que ele significa, e a decisão é sua.' },
] as const
</script>

<template>
  <!-- Segunda passada (08/12/2026): sai a faixa sálvia com o corte gigante e o cartão carvão. A seção é a da
       página (rótulo sem caixa alta, título de 30 à esquerda), a lista em linhas com o fio do cartão e "Seus dados"
       no cartão branco. O H2, o H3 e os textos são os mesmos (também no /institucional/about). -->
  <section class="hne nu-secao nu-secao--bloco" aria-labelledby="hne-titulo">
    <div class="hne__texto">
      <p class="nu-secao__rotulo">Sem letra miúda</p>
      <h2 id="hne-titulo" class="nu-secao__titulo hne__titulo">O que a Aportou não é.</h2>
      <ul class="hne__lista">
        <li v-for="x in NAO_E" :key="x.t" class="hne__item">
          <span class="nu-icone hne__x" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17" /></svg>
          </span>
          <span class="hne__frase">
            <strong>{{ x.t }}</strong>
            <span>{{ x.d }}</span>
          </span>
        </li>
      </ul>
    </div>

    <div class="hne__dados nu-cartao-b">
      <h3 class="hne__dados-t">Seus dados</h3>
      <ul class="hne__checks">
        <li><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg><span>Conexão por <strong>Open Finance</strong>, o sistema regulado pelo Banco Central.</span></li>
        <li><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg><span>Acesso <strong>somente leitura</strong>: a Aportou não move o seu dinheiro nem vê a senha do banco.</span></li>
        <li><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg><span>Seus dados <strong>não são vendidos</strong>.</span></li>
        <li><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg><span>Você <strong>desconecta o banco</strong> quando quiser.</span></li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.hne { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); align-items: start; gap: 32px 64px; padding-inline: var(--nu-coluna); }
.hne__titulo { margin-top: 8px; }
.hne__lista { list-style: none; margin: var(--nu-respiro-titulo) 0 0; padding: 0; }
.hne__item { display: flex; align-items: flex-start; gap: 16px; padding: 18px 0; }
.hne__item + .hne__item { border-top: 1px solid var(--nu-cream-line); }
.hne__frase { display: flex; flex-direction: column; gap: 4px; min-width: 0; padding-top: 2px; }
.hne__frase strong { color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.hne__frase span { color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.hne__dados { padding: clamp(24px, 2.6vw, 32px); }
.hne__dados-t { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.hne__checks { list-style: none; margin: 16px 0 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
.hne__checks li { display: flex; align-items: flex-start; gap: 12px; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.hne__checks svg { flex: none; margin-top: 1px; color: var(--nu-green-text); }
.hne__checks strong { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
@media (max-width: 900px) { .hne { grid-template-columns: minmax(0, 1fr); } }
</style>
