<script setup lang="ts">
// O mapa e as regras da newsletter são compartilhados em todas as páginas.
const assinaturaNoRodape = useRuntimeConfig().public.newsletterLigada === true

// O mapa continua no HTML de cada página.
//  - /calculadora/preco-teto e /calculadora/acoes fazem 73% dos cliques do site
//    (3.641 de 4.992 no trimestre) e não recebiam UM link direto: o footer
//    parava no hub /calculadoras, que sozinho faz 225 impressões.
//  - /busca recebia 6 links no site (4 no header, 2 aqui) e não é indexável.
//  - /setor, /glossario e /tesouro só eram descobertos pelo sitemap.
// ÂNCORAS DAS CALCULADORAS (23/09/2026): cada link diz o termo da página que
// recebe. "Dividendos" apontava pra dividend-yield, a página errada pro termo:
// a dona de "calculadora/simulador de dividendos" é a /calculadora/acoes
// (bloco DONO DO CLUSTER em pages/calculadora/acoes.vue).
const { isAuthenticated } = useAuthState()
// As páginas de preço teto não mudam até 25/01/2027, e o rodapé entra nisso: nelas os links de 23/12/2026 não
// aparecem. Depois da data, apague daqui até `semOsNovos` e o `.map` no fim das colunas.
const route = useRoute()
const PRECO_TETO = /^\/(?:calculadora|planilha)\/preco-teto(?:\/|$)/
const NOVOS = ['/hoje', '/estudos', '/dividendos/hoje', '/imposto-de-renda', '/excluir-conta']
const semOsNovos = (c: { title: string; links: { label: string; to: string }[] }) =>
  PRECO_TETO.test(route.path) ? { ...c, links: c.links.filter(l => !NOVOS.includes(l.to)) } : c
const COLUMNS = computed(() => [
  { title: 'Produto', links: [
    ...(isAuthenticated.value ? [{ label: 'Início', to: '/' }, { label: 'Carteira', to: '/carteira' }] : [{ label: 'Mercado', to: '/' }]),
    { label: 'Rankings', to: '/rankings' }, { label: 'Teses', to: '/teses' }, { label: 'Aportou MCP', to: '/mcp' }] },
  // Direto pras calculadoras, não só pro hub: são as URLs que sustentam o site.
  { title: 'Calculadoras', links: [{ label: 'Preço teto', to: '/calculadora/preco-teto' }, { label: 'Simulador de ações e dividendos', to: '/calculadora/acoes' }, { label: 'Dividend yield', to: '/calculadora/dividend-yield' }, { label: 'Juros compostos', to: '/calculadora/juros-compostos' }, { label: 'Imposto de renda', to: '/calculadora/imposto-renda' }] },
  { title: 'Conteúdo', links: [{ label: 'A bolsa hoje', to: '/hoje' }, { label: 'Notícias', to: '/noticias' }, { label: 'Guias', to: '/guias' }, { label: 'Glossário', to: '/glossario' }, { label: 'Tesouro Direto', to: '/tesouro' }, { label: 'Estudos', to: '/estudos' }] },
  { title: 'Bolsa', links: [{ label: 'Fundos imobiliários', to: '/fiis' }, { label: 'Rankings de FIIs', to: '/rankings/fiis' }, { label: 'Small caps', to: '/rankings/small-caps' }, { label: 'Ações que pagam dividendos', to: '/acoes-que-pagam-dividendos' }, { label: 'Quem paga hoje', to: '/dividendos/hoje' }, { label: 'Setores da B3', to: '/setor' }, { label: 'Imposto de renda por ação', to: '/imposto-de-renda' }] },
  { title: 'Empresa', links: [{ label: 'Sobre', to: '/institucional/about' }, { label: 'Como funciona', to: '/institucional/how-works' }, { label: 'Metodologia', to: '/metodologia' }, { label: 'Contato', to: '/institucional/contact' }] },
  { title: 'Legal', links: [{ label: 'Privacidade', to: '/institucional/privacy' }, { label: 'Cookies', to: '/institucional/cookies' }, { label: 'Termos de Uso', to: '/institucional/terms' }, { label: 'Excluir a conta', to: '/excluir-conta' }] },
].map(semOsNovos))
</script>

<template>
  <NuFooterAportou :colunas="COLUMNS" :assinatura="assinaturaNoRodape" />
</template>
