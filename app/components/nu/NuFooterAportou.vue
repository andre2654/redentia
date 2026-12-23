<script setup lang="ts">
const props = defineProps<{
  colunas: { title: string; links: { label: string; to: string }[] }[]
  assinatura: boolean
}>()
const { reabrir } = useConsent()
const ano = new Date().getFullYear()
const grupos = computed(() => props.colunas.filter(c => c.title !== 'Legal'))
const politicas = computed(() => props.colunas.find(c => c.title === 'Legal')?.links)
const aberto = ref<string | null>(null)
const id = useId()
const route = useRoute()
watch(() => route.path, () => { aberto.value = null })
</script>

<template>
  <footer class="nfa">
    <div class="nfa__in">
      <section v-if="assinatura" id="newsletter" class="nfa__news" aria-labelledby="nfa-news-titulo">
        <div>
          <h2 id="nfa-news-titulo">O mercado da semana</h2>
          <p>Notícias e proventos por e-mail, toda sexta.</p>
        </div>
        <NuNewsletterForm class="nfa__news-form" origem="rodape" cta="Receber" placeholder="Seu e-mail" />
      </section>

      <div class="nfa__mapa">
        <div class="nfa__marca">
          <NuxtLink to="/" class="nfa__logo" aria-label="Aportou, início"><MarcaAportou :altura="36" sobre="escuro" /></NuxtLink>
          <div class="nfa__contato">
            <a href="mailto:relacionamento@redentia.com.br">relacionamento@redentia.com.br</a>
            <span>Dias úteis, das 8h às 18h (Brasília)</span>
          </div>
          <div class="nfa__redes">
            <a href="https://www.instagram.com/aportou.app/" target="_blank" rel="noopener noreferrer" class="nfa__rede" aria-label="Instagram"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" /></svg>Instagram</a>
          </div>
        </div>

        <nav class="nfa__grid" aria-label="Mapa do site">
          <section v-for="(col, i) in grupos" :key="col.title" class="nfa__col">
            <h2>
              <span>{{ col.title }}</span>
              <button type="button" :aria-controls="`${id}-grupo-${i}`" :aria-expanded="aberto === col.title"
                @click="aberto = aberto === col.title ? null : col.title">
                {{ col.title }}
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6" aria-hidden="true">
                  <path d="M3 10h14" /><path v-if="aberto !== col.title" d="M10 3v14" />
                </svg>
              </button>
            </h2>
            <div :id="`${id}-grupo-${i}`" class="nfa__links" :class="{ 'nfa__links--aberto': aberto === col.title }">
              <NuxtLink v-for="l in col.links" :key="l.label" :to="l.to" class="nfa__link">{{ l.label }}</NuxtLink>
            </div>
          </section>
        </nav>
      </div>

      <div class="nfa__servicos">
        <nav aria-label="Privacidade e termos">
          <NuxtLink v-for="l in politicas" :key="l.to" :to="l.to">{{ l.label }}</NuxtLink>
          <button type="button" @click="reabrir">Preferências de cookies</button>
        </nav>
        <a href="https://www.redentia.com.br" class="nfa__b2b">Para escritórios: {{ MARCA.b2b }}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15" /><path d="M13.5 6.5 19 12l-5.5 5.5" /></svg></a>
      </div>
      <div class="nfa__pe">
        <p>© {{ ano }} {{ MARCA.nome }} · {{ MARCA.assinatura }} · {{ EMPRESA.razaoSocial }} · <span>CNPJ {{ EMPRESA.cnpj }}</span></p>
        <p>A Aportou não é corretora nem consultoria de valores mobiliários. O conteúdo é educativo e não é recomendação de compra ou venda. Simulações não garantem resultado.</p>
      </div>
    </div>
    <div id="ancora-cookies" />
  </footer>
</template>

<style scoped>
.nfa { background: var(--nu-navy); color: var(--nu-on-dark); font: 400 15px/1.45 var(--nu-font); }
.nfa__in { max-width: 1320px; margin-inline: auto; padding: 0 clamp(20px, 2.4vw, 32px) 32px; }
.nfa :is(h2,p) { margin: 0; }
.nfa a, .nfa button { color: inherit; text-decoration: none; transition: color var(--nu-dur-rapida); }
.nfa button { background: none; padding: 0; border: 0; font: inherit; cursor: pointer; }
.nfa :is(a,button):hover { color: var(--nu-white); text-decoration: underline; text-underline-offset: 4px; }
.nfa :is(a,button):focus-visible { outline: 2px solid var(--nu-blue-on-dark); outline-offset: 3px; }
.nfa__news { display: grid; grid-template-columns: 1fr minmax(390px, 43%); gap: 36px; align-items: center; border-bottom: 1px solid var(--nu-hn-claro-16); padding-block: clamp(32px, 3.5vw, 52px); scroll-margin-top: 100px; }
.nfa__news h2 { color: var(--nu-hn-papel); font: 300 clamp(34px, 3.2vw, 46px)/1.08 var(--nu-hn-serifa); letter-spacing: -.02em; }
.nfa__news p { margin-top: 8px; }
.nfa__news-form { min-width: 0; overflow-wrap: anywhere; }
.nfa__news-form :deep(.nnf__pill) { padding: 5px 5px 5px 17px; border-radius: 10px; min-height: 54px; }
.nfa__news-form :deep(.nnf__cta) { border-radius: 6px; padding-inline: 20px; }
.nfa__news-form :deep(.nnf__legal) { margin-top: 8px; }
.nfa__mapa { display: grid; grid-template-columns: minmax(242px, 1fr) 3.2fr; gap: 40px; padding-block: clamp(36px, 4vw, 60px); }
.nfa__marca { display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
.nfa .nfa__logo { color: var(--nu-hn-papel); }
.nfa__contato { display: grid; overflow-wrap: anywhere; font-size: 14px; }
.nfa__contato span { color: var(--nu-on-dark-2); font-size: 13px; }
.nfa__redes { display: flex; flex-direction: column; align-items: flex-start; font-size: 14px; }
.nfa__redes :deep(.aa) { margin: 0; font-size: 14px; }
.nfa__redes :deep(.aa__link) { color: var(--nu-on-dark); }
.nfa__rede, .nfa__contato a, .nfa__redes :deep(.aa__link) { display: inline-flex; align-items: center; min-height: 36px; gap: 7px; }
.nfa__rede svg { width: 18px; }
.nfa__grid { display: grid; grid-template-columns: .86fr 1.24fr .86fr 1.24fr .88fr; gap: clamp(16px, 2vw, 32px); }
.nfa__col h2 { font-size: 16px; color: var(--nu-white); font-weight: 600; margin-bottom: 10px; }
.nfa__col button { display: none; }
.nfa__links { display: flex; flex-direction: column; align-items: flex-start; }
.nfa__link { display: flex; align-items: center; padding-block: 6px; min-height: 35px; font-size: 14px; }
.nfa__servicos, .nfa__servicos nav, .nfa__b2b { display: flex; align-items: center; flex-wrap: wrap; gap: 0 24px; }
.nfa__servicos { border-top: 1px solid var(--nu-hn-claro-16); justify-content: space-between; padding-block: 14px; font-size: 14px; }
.nfa__servicos :is(a, button) { display: inline-flex; align-items: center; min-height: 44px; }
.nfa__b2b { gap: 8px; }
.nfa__pe { font-size: 13px; color: var(--nu-on-dark-2); line-height: 1.5; }
.nfa__pe span { white-space: nowrap; }
.nfa__pe p + p { margin-top: 4px; }
@media (pointer: coarse) {
  .nfa__link, .nfa__rede, .nfa__contato a, .nfa__redes :deep(.aa__link) { min-height: 44px; }
}
@media (max-width: 1110px) {
  .nfa__mapa { grid-template-columns: 1fr; gap: 26px; }
  .nfa__marca { flex-direction: row; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
}
@media (max-width: 780px) {
  .nfa__news { grid-template-columns: minmax(0,1fr); gap: 18px; }
  .nfa__news-form { max-width: 500px; }
  .nfa__news-form :deep(.nnf__cta) { padding-inline: 14px; }
  .nfa__mapa { display: flex; flex-direction: column; gap: 20px; padding: 28px 0 0; }
  .nfa__marca { display: grid; grid-template-columns: 1fr auto; gap: 6px 14px; width: 100%; }
  .nfa__logo :deep(svg) { height: 29px; width: auto; }
  .nfa__redes { display: contents; }
  .nfa__rede { grid-area: 1 / 2; }
  .nfa__contato, .nfa__redes :deep(.aa) { grid-column: 1 / -1; }
  .nfa__grid { display: block; }
  .nfa__col { border-top: 1px solid var(--nu-hn-claro-16); }
  .nfa__col h2 { margin: 0; }
  .nfa__col h2 > span { display: none; }
  .nfa__col button { display: flex; justify-content: space-between; align-items: center; width: 100%; min-height: 52px; }
  .nfa__links { display: none; }
  .nfa__links--aberto { display: flex; padding-bottom: 12px; }
  .nfa__servicos nav { gap: 0 16px; }
  .nfa__servicos { font-size: 13px; }
}
/* com "Excluir a conta", as políticas e o link dos escritórios dividem as linhas: o quinto link não abre outra */
@media (max-width: 600px) {
  .nfa__servicos:has(a[href="/excluir-conta"]) { justify-content: flex-start; gap: 0 16px; }
  .nfa__servicos:has(a[href="/excluir-conta"]) nav { display: contents; }
}
@media (prefers-reduced-motion: no-preference) {
  .nfa__links--aberto { animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida); }
}
</style>
