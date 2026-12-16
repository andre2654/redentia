import assert from 'node:assert/strict'
import { test } from 'node:test'
import { h, ref } from 'vue'
import { globais, renderizar } from './montar-sfc.ts'
import { linkDaPrimeiraCarteira } from '../app/utils/converse.ts'

const Hero = (await import('../app/components/home/HomeHeroVisitante.vue')).default
const HomeChamada = (await import('../app/components/home/HomeChamada.vue')).default
const pecas = {
  HomeChamada,
  HomeFilme: () => h('div'),
  NuBotaoSeta: (props: { to: string }, { slots }: any) => h('a', { href: props.to }, slots.default()),
}

for (const caso of ['ligado', 'site desligado', 'API desligada', 'API indisponível']) {
  test('HTML inicial da Home e reutilização do payload da hidratação — ' + caso, async () => {
    const payload = new Map<string, boolean>()
    let chamadas = 0
    globais({
      useRuntimeConfig: () => ({ public: { conferirWhatsapp: caso !== 'site desligado' } }),
      useConvites: () => ({ perfil: ref('visitante') }),
      useQuizAssinatura: () => ({}),
      useAsyncData: async (chave: string, buscar: () => Promise<boolean>) => {
        if (!payload.has(chave)) payload.set(chave, await buscar())
        return { data: ref(payload.get(chave)) }
      },
      $fetch: async (url: string) => {
        chamadas++
        assert.equal(url, '/api/whatsapp-home')
        if (caso === 'API indisponível') throw new Error('offline')
        return { conferir_whatsapp: caso === 'ligado' }
      },
    })
    const html = await renderizar(Hero, {}, pecas)
    if (caso === 'ligado') {
      assert.ok(html.includes(linkDaPrimeiraCarteira()))
      assert.match(html, /Conferir no WhatsApp/)
      assert.doesNotMatch(html, /Conectar carteira/)
    } else {
      assert.match(html, /Você conecta o banco uma vez\. A IA testa a carteira nos próximos cinco anos, vigia todo dia e só chama quando algo pede você\./)
      assert.match(html, /hch--escuro hch--calmo/)
      assert.match(html, /Conectar carteira/)
      assert.doesNotMatch(html, /wa\.me|hhv__previa|hch__apps/)
    }
    assert.equal(await renderizar(Hero, {}, pecas), html)
    assert.equal(chamadas, caso === 'site desligado' ? 0 : 1)
  })
}
