/**
 * Auditoria #31: o HTML público é guardado na borda (a chave não varia por
 * cookie) e servido a todo mundo. Antes, o SSR lia o cookie de consentimento
 * de quem pediu: o visitante novo podia receber a página de quem já tinha
 * aceitado (sem o aviso e com o <noscript> do GTM), e quem voltava via o
 * aviso piscar e empurrar a página.
 *
 * Agora: o SSR nunca lê a escolha (o aviso sai sempre no HTML, sem noscript
 * do GTM) e um script em linha no <head> esconde o aviso, antes da primeira
 * pintura, para quem já respondeu. Aqui: o script, rodado num documento
 * falso, concorda com `interpretarConsentimento` (cookie, depois
 * localStorage) em todos os valores; o SSR do aviso e do plugin do GTM é o
 * mesmo com e sem cookie. O primeiro quadro e o CLS no navegador estão no
 * registro da leva (dados/frontend-leva2e/i2-*).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import { globais, ladoDoNuxt, renderizar, urlDe } from './montar-sfc.ts'
import { ref, defineComponent, h } from 'vue'
import {
  CONSENT_COOKIE, CONSENT_STORAGE_KEY, ESTILO_AVISO_JA_RESPONDIDO,
  interpretarConsentimento, scriptDoAvisoJaRespondido, valorDoCookie,
} from '../app/utils/consent.ts'

function rodar(cookie: string, guardado: string | null | Error) {
  const attrs = new Map<string, string>([['data-ck', 'open'], ['lang', 'pt-BR']])
  const documentElement = {
    setAttribute: (k: string, v: string) => attrs.set(k, v),
    removeAttribute: (k: string) => attrs.delete(k),
  }
  const localStorage = { getItem: (k: string) => { if (guardado instanceof Error) throw guardado; return k === CONSENT_STORAGE_KEY ? guardado : null } }
  vm.runInNewContext(scriptDoAvisoJaRespondido(), { document: { cookie, documentElement }, localStorage })
  return { escondeu: attrs.has('data-ck-ja'), aberto: attrs.get('data-ck') === 'open' }
}

const VALORES = ['1.granted', '1.denied', '"1.granted"', '%221.denied%22', '0.granted', '2.denied', '1.talvez', 'granted', '', '"1.granted',
  '1.granted"', ' 1.granted ', '1%2Egranted', '1.GRANTED', '1.granted;x', '%E0%A4%A']

test('o script do <head> esconde o aviso exatamente quando a app acharia uma escolha (cookie, depois localStorage)', () => {
  let casos = 0
  for (const noCookie of [...VALORES, null]) for (const guardado of [...VALORES, null]) {
    const cookie = ['outra=1', noCookie == null ? '' : `${CONSENT_COOKIE}=${noCookie}`, 'nu:token=x'].filter(Boolean).join('; ')
    const esperado = interpretarConsentimento(valorDoCookie(cookie, CONSENT_COOKIE)) ?? interpretarConsentimento(guardado)
    const r = rodar(cookie, guardado)
    assert.equal(r.escondeu, esperado != null, `cookie=${noCookie} guardado=${guardado}`)
    assert.equal(r.aberto, esperado == null, 'data-ck sai junto')
    casos++
  }
  assert.ok(casos > 250)
})

test('sem localStorage (modo privado que lança): só o cookie decide, nunca erro', () => {
  assert.equal(rodar(`${CONSENT_COOKIE}=1.granted`, new Error('SecurityError')).escondeu, true)
  assert.equal(rodar('', new Error('SecurityError')).escondeu, false)
})

test('a regra do <head> esconde só o aviso (aside.ck) e só com a marca', () => {
  assert.equal(ESTILO_AVISO_JA_RESPONDIDO, 'html[data-ck-ja] aside.ck{display:none!important}')
  const banner = readFileSync(new URL('../app/components/consent/ConsentBanner.vue', import.meta.url), 'utf8')
  assert.match(banner, /<aside\s+v-if="aberto"\s+ref="el"\s+class="ck"/)
})

// SSR: o aviso e o plugin do GTM com e sem o cookie de quem pede
const Casca = defineComponent({ setup: (_p, { slots }) => () => h('span', slots.default?.()) })
async function ssr(cookie: string) {
  ladoDoNuxt('server')
  const estados = new Map<string, unknown>()
  const cabecas: unknown[] = []
  globais({
    useState: (k: string, f?: () => unknown) => { if (!estados.has(k)) estados.set(k, ref(f ? f() : null)); return estados.get(k) },
    useRequestHeaders: () => ({ cookie }),
    useHead: (x: unknown) => { cabecas.push(typeof x === 'function' ? (x as () => unknown)() : x) },
    useRodapeNaTela: () => ref(false),
    useRuntimeConfig: () => ({ public: { gtmId: 'GTM-M9KBJN7Q' } }),
    defineNuxtPlugin: (f: () => unknown) => f,
  })
  const { useConsent } = await import(urlDe('app/composables/useConsent.ts'))
  globais({ useConsent })
  const Banner = (await import(urlDe('app/components/consent/ConsentBanner.vue'))).default
  const html = await renderizar(Banner, {}, { MarcaCorte: Casca, NuxtLink: Casca })
  const plugin = (await import(urlDe('app/plugins/google-tag-manager.ts'))).default as () => void
  plugin()
  ladoDoNuxt(null)
  return { html, cabecas: JSON.stringify(cabecas) }
}

test('SSR igual com e sem cookie de consentimento: aviso no HTML, data-ck aberto, script do <head>, sem noscript do GTM', async () => {
  const sem = await ssr('')
  for (const cookie of [`${CONSENT_COOKIE}=1.granted`, `${CONSENT_COOKIE}=1.denied`, `${CONSENT_COOKIE}=1.granted; nu:token=abc`]) {
    const com = await ssr(cookie)
    assert.equal(com.html, sem.html, cookie)
    assert.equal(com.cabecas, sem.cabecas, cookie)
  }
  assert.match(sem.html, /<aside[^>]*class="ck/)
  assert.match(sem.html, /Análise e anúncios só com a sua escolha\./)
  assert.match(sem.cabecas, /"data-ck":"open"/)
  assert.match(sem.cabecas, /data-ck-ja/)
  assert.doesNotMatch(sem.cabecas, /noscript|googletagmanager\.com\/ns\.html/)
})
