/**
 * Auditoria #39: nas teses a régua de seções entra na hidratação (o estado do
 * useSectionRail muda só no cliente) e empurrava o <main> 45 px (CLS 0,04).
 * O layout reserva o lugar dela no HTML e no 1º render do cliente, só em
 * /tese/*; depois de montar, a reserva sai.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../app/layouts/default.vue', import.meta.url), 'utf8')

test('reserva só em /tese/<slug> e só até montar', () => {
  assert.match(src, /const hidratando = ref\(true\)\s*onMounted\(\(\) => \{ hidratando\.value = false \}\)/)
  const m = src.match(/const reservaRegua = computed\(\(\) => hidratando\.value && !erroDaPagina\.value && (\/.*\/)\.test\(route\.path\)\)/)
  assert.ok(m)
  const re = eval(m[1]!) as RegExp
  for (const p of ['/tese/bancos-brasileiros', '/tese/x/']) assert.ok(re.test(p), p)
  for (const p of ['/teses', '/tese', '/tese/a/b', '/asset/PETR4', '/']) assert.ok(!re.test(p), p)
})

test('a reserva fica no lugar da régua, com a altura dela (44 px + 1 px de linha), e não zera --nut-h', () => {
  assert.match(src, /<NuSectionRail v-if="railSections" \/>\s*<div v-else-if="reservaRegua" class="nu-regua-reserva" aria-hidden="true" \/>/)
  assert.match(src, /'nu-sem-regua': !mostrarMercado && !railSections && !reservaRegua/)
  assert.match(src, /\.nu-regua-reserva \{[^}]*height: 45px; box-sizing: border-box;[^}]*border-bottom: 1px solid var\(--nu-line-2\)/)
  const rail = readFileSync(new URL('../app/components/nu/NuSectionRail.vue', import.meta.url), 'utf8')
  assert.match(rail, /border-bottom: 1px solid var\(--nu-line-2\)/)
  assert.match(rail, /min-height: 44px/)
})

// revisão da leva 2b, A9: o layout de verdade renderizado no servidor (tests/montar-sfc.ts)
test('SSR do layout: reserva em /tese/<slug>; nenhuma na página de erro (tese que não existe)', async () => {
  const { defineComponent, h, ref, shallowRef, provide } = await import('vue')
  const { globais, renderizar, urlDe } = await import('./montar-sfc.ts')
  const estados = new Map<string, unknown>()
  const erro = ref<unknown>(null)
  globais({
    useState: (k: string, f?: () => unknown) => { if (!estados.has(k)) estados.set(k, ref(f ? f() : null)); return estados.get(k) },
    useRoute: () => ({ path: '/tese/bancos-brasileiros', query: {} }),
    useError: () => erro,
    useCadastroFolha: () => ({ aberta: ref(false) }),
    useQuizAssinatura: () => ({ aberto: ref(false), montado: ref(false) }),
    useEspiarAtivo: () => ({ ticker: ref(null), registrar: () => () => {} }),
    provide, shallowRef,
  })
  const Layout = (await import(urlDe('app/layouts/default.vue'))).default
  const Casca = defineComponent({ setup: (_p, { slots }) => () => h('div', slots.default?.()) })
  const componentes = Object.fromEntries(['NuHeader', 'ConsentBanner', 'AvisoWhatsApp', 'NuSectionRail', 'LazyNuMarketTicker', 'LazyNuRecadoFaixa',
    'NuFooter', 'LazyCadastroFolha', 'LazyNuRecado', 'NuConverse', 'ChatBarra', 'ChatAcesso', 'LazyEspiarAtivo', 'LazyAssinaturaQuiz'].map((n) => [n, Casca]))
  const html = () => renderizar(Layout, {}, componentes)
  assert.match(await html(), /nu-regua-reserva/)
  erro.value = { statusCode: 404 }
  const comErro = await html()
  assert.doesNotMatch(comErro, /nu-regua-reserva/)
  assert.match(comErro, /nu-sem-regua/)
})
