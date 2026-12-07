/**
 * A home nova (31/10/2026): as frases do Agora no site e o relógio da B3.
 * Cada caso trava uma regra de produto: frase só com número de verdade, o
 * tempo do verbo certo (ao vivo, fechou hoje, último pregão), o feriado da B3
 * contando como bolsa fechada, a chamada única levando ao /assinar e os apps
 * com link de loja só quando estão na loja (desde 02/11/2026, o do iPhone).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fraseDaBolsa, fraseDaCarteira } from '../app/utils/homeAgora.ts'
import { momentoDaBolsa } from '../app/utils/pregaoB3.ts'
import { APPS_REDENTIA, emBreveDosApps, fraseDosApps, seloDoApp } from '../app/utils/appsRedentia.ts'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('o relógio da B3: aberta das 10h às 17h em dia de pregão, fechada no fim de semana e no feriado', () => {
  // horários em Brasília (UTC−3, sem horário de verão em 2026)
  assert.deepEqual(momentoDaBolsa(new Date('2026-10-30T14:20:00-03:00')), { estado: 'aberta', rotulo: 'Bolsa aberta', numerosDeHoje: true })
  assert.deepEqual(momentoDaBolsa(new Date('2026-10-30T09:30:00-03:00')), { estado: 'antes', rotulo: 'A bolsa abre às 10h', numerosDeHoje: false })
  assert.deepEqual(momentoDaBolsa(new Date('2026-10-30T18:05:00-03:00')), { estado: 'fechada', rotulo: 'Bolsa fechada', numerosDeHoje: true })
  // sábado e Finados (segunda, 02/11, feriado da B3)
  assert.equal(momentoDaBolsa(new Date('2026-10-31T11:00:00-03:00')).numerosDeHoje, false)
  assert.equal(momentoDaBolsa(new Date('2026-11-02T11:00:00-03:00')).estado, 'fechada')
  // o servidor roda em UTC: 23h de Brasília já é o dia seguinte lá, e a conta segue em São Paulo
  assert.equal(momentoDaBolsa(new Date('2026-10-31T02:00:00Z')).rotulo, 'Bolsa fechada') // 30/10 23h BRT
  assert.equal(momentoDaBolsa(new Date('2026-11-03T13:30:00Z')).estado, 'aberta') // 03/11 10h30 BRT
})

test('a frase da bolsa sai do Ibovespa de verdade; sem número, sem frase', () => {
  assert.equal(fraseDaBolsa(1.22), 'Bolsa em alta.')
  assert.equal(fraseDaBolsa(-0.75), 'Bolsa em queda.')
  assert.equal(fraseDaBolsa(0.1), 'Bolsa estável.')
  assert.equal(fraseDaBolsa(null), null)
  assert.equal(fraseDaBolsa(Number.NaN), null)
})

test('a carteira contra a bolsa: cada uma com o seu verbo, no tempo certo', () => {
  const aoVivo = { estado: 'aberta' as const, numerosDeHoje: true }
  const fechouHoje = { estado: 'fechada' as const, numerosDeHoje: true }
  const fimDeSemana = { estado: 'fechada' as const, numerosDeHoje: false }
  assert.equal(fraseDaCarteira(0.91, -0.4, aoVivo), 'Sua carteira sobe 0,91% hoje e a bolsa cai 0,40%.')
  assert.equal(fraseDaCarteira(-0.77, -1.06, fechouHoje), 'Sua carteira caiu 0,77% hoje e a bolsa caiu 1,06%.')
  assert.equal(fraseDaCarteira(0.58, -0.75, fimDeSemana), 'No último pregão, sua carteira subiu 0,58% e a bolsa caiu 0,75%.')
  assert.equal(fraseDaCarteira(0, 1.2, aoVivo), 'Sua carteira fica estável hoje e a bolsa sobe 1,20%.')
  assert.equal(fraseDaCarteira(0.5, null, aoVivo), 'Sua carteira sobe 0,50% hoje.')
  assert.equal(fraseDaCarteira(null, 1, aoVivo), null)
})

test('a chamada única abre o quiz do /assinar e não fala de preço', () => {
  // a HomeChamada saiu na limpeza de 07/12/2026: a chamada do Início é a do topo azul (HomeAzul)
  // e, no celular, o convite que desce para a página (HomeConviteCel), as duas com de=topo
  for (const f of ['app/components/home/HomeAzul.vue', 'app/components/home/HomeConviteCel.vue']) {
    const chamada = ler(f)
    // abre o quiz direto (01/11/2026): sem o segundo toque na página do plano
    assert.match(chamada, /to="\/assinar\?quiz=1&de=topo"[^>]*>Criar conta grátis</, f)
    // a entrada não fala de preço (decisão do dono, 01/11/2026): ele vem no fim do quiz
    assert.doesNotMatch(chamada.slice(chamada.indexOf('<template>')), /19,99|dias grátis/, f)
    // o link da loja não mora na chamada
    assert.doesNotMatch(chamada, /apps\.apple\.com/, f)
  }
})

test('os apps: só o que está na App Store vira link; o resto diz "em breve" (02/11/2026)', () => {
  // conferido na API do iTunes em 02/11/2026: só o iPhone publicado
  assert.equal(APPS_REDENTIA.iphone.loja, 'https://apps.apple.com/br/app/id6823992050')
  assert.equal(APPS_REDENTIA.mac.loja, null)
  assert.equal(APPS_REDENTIA.watch.loja, null)
  assert.equal(fraseDosApps(), 'No site e no iPhone. Em breve no Mac e no Apple\u00a0Watch.')
  assert.equal(emBreveDosApps(), 'Em breve no Mac e no Apple\u00a0Watch')
  assert.deepEqual(seloDoApp('iphone'), { rotulo: 'Baixar na App Store', url: 'https://apps.apple.com/br/app/id6823992050' })
  assert.deepEqual(seloDoApp('mac'), { rotulo: 'Em breve no Mac', url: null })
  // quando a Apple aprovar, é uma linha: a frase e o selo acompanham sozinhos
  const todos = { ...APPS_REDENTIA, mac: { nome: 'Mac', loja: 'https://apps.apple.com/br/app/id1' }, watch: { nome: 'Apple\u00a0Watch', loja: 'https://apps.apple.com/br/app/id6823992050' } }
  assert.equal(fraseDosApps(todos), 'No site, no iPhone, no Mac e no Apple\u00a0Watch.')
  assert.equal(emBreveDosApps(todos), null)
  assert.equal(seloDoApp('mac', todos).url, 'https://apps.apple.com/br/app/id1')
  // a URL da loja só existe na fonte única: o herói e a chamada não a escrevem à mão
  // (o herói e a chamada antigos saíram em 07/12/2026: valem o topo azul, o convite e o Sobre)
  for (const f of ['app/components/home/HomeAzul.vue', 'app/components/home/HomeConviteCel.vue', 'app/components/home/HomeSobre.vue', 'app/composables/useMercado.ts'])
    assert.doesNotMatch(ler(f), /apps\.apple\.com|Disponível na App Store/i, f)
  // o herói do visitante não fala de app nem de loja (11/11/2026, pedido do dono). O herói com o
  // filme (HomeHeroVisitante) saiu em 07/12/2026: o topo do visitante é o azul e o Sobre com o H1.
  for (const f of ['app/components/home/HomeAzul.vue', 'app/components/home/HomeSobre.vue']) {
    const sfc = ler(f)
    const tela = sfc.slice(sfc.indexOf('<template>'), sfc.lastIndexOf('</template>'))
    assert.doesNotMatch(tela, /iPhone|Apple|App Store|\bMac\b|Watch|fraseDosApps|seloDoApp/, f)
  }
})

test('a home tem um H1 por variante e as três seções que o dono tirou não voltam', () => {
  // o H1 do visitante saiu do herói (HomeHeroVisitante, apagado em 07/12/2026) para o HomeSobre
  const visitante = ler('app/components/home/HomeSobre.vue')
  assert.equal((visitante.match(/<h1\b/g) ?? []).length, 1)
  // o número vai num <span> (cobalto): a frase é conferida sem as tags
  assert.match(visitante.replace(/<[^>]+>/g, ''), /Simulamos a sua carteira em 2\.000 cenários para ver se ela é boa\./)
  const conteudo = ler('app/components/home/HomeContent.vue')
  for (const saiu of ['MercadoHeroPergunta', 'MercadoCarteiraConectada', 'NuTeseStrip'])
    assert.doesNotMatch(conteudo, new RegExp(`<${saiu}\\b`), saiu)
  assert.match(ler('app/pages/index.vue'), /<HomeContent \/>/)
})

test('a home fala Aportou: nenhum texto visível diz Redentia e nenhuma peça escreve cor em hex (11/11/2026)', () => {
  // o contrato da marca (docs/aportou/contrato.md): o produto do investidor se chama Aportou, e
  // componente só usa var(--nu-*). O HomeLosango é o desenho da marca antiga (segue no dev e na
  // /carteira antiga, fora da home) e não entra na conta.
  // HomeAgoraFrase, HomeChamada, HomeFecho, HomeFilme e HomeHeroVisitante saíram em 07/12/2026;
  // entram as peças do Início novo
  const pecas = ['HomeAbertoCartoes', 'HomeAzul', 'HomeBolsa', 'HomeBolsaMercados', 'HomeCarteiraCartoes', 'HomeComoFunciona', 'HomeContent', 'HomeConviteCel', 'HomeFilmeCartao', 'HomeLeque', 'HomeMais', 'HomeOQueNaoE', 'HomeRankings', 'HomeSobre', 'HomeTermo']
  for (const p of pecas) {
    const sfc = ler(`app/components/home/${p}.vue`)
    const tela = sfc.slice(sfc.indexOf('<template>'), sfc.lastIndexOf('</template>')).replace(/<!--[\s\S]*?-->/g, '')
    assert.doesNotMatch(tela, /Redentia/, `${p}: texto de tela`)
    const estilo = sfc.slice(sfc.lastIndexOf('<style')).replace(/\/\*[\s\S]*?\*\//g, '')
    assert.doesNotMatch(estilo, /#[0-9a-f]{3,8}\b/i, `${p}: cor em hex`)
  }
  // as perguntas da home e a linha do fechamento (useMercado) e a assinatura da leitura (bolsaDoDia)
  const mercado = ler('app/composables/useMercado.ts')
  assert.doesNotMatch(mercado.slice(mercado.indexOf('export const MERCADO_FAQS')), /Redentia/)
  assert.match(mercado, /q: 'Quanto custa a Aportou\?'/)
  assert.match(mercado, /a IA da Aportou escreve o fechamento/)
  assert.match(ler('app/utils/bolsaDoDia.ts'), /`IA da Aportou · /)
  // o head da página não escreve a marca à mão: o nome vem de MARCA
  const pagina = ler('app/pages/index.vue')
  // o WebSite da home sai do helper do JSON-LD (#145), que escreve o nome por MARCA
  assert.match(pagina, /websiteInicio\(siteOrigin, entidade\)/)
  assert.match(ler('app/utils/json-ld.ts'), /name: MARCA\.nome/)
  assert.doesNotMatch(pagina.slice(pagina.indexOf('usePageSeo(')), /Redentia|'Aportou'/)
  // o cartão "Seus dados" só afirma o que o site sustenta: a exclusão de conta ficou de fora
  const naoE = ler('app/components/home/HomeOQueNaoE.vue')
  assert.doesNotMatch(naoE.slice(naoE.indexOf('<template>')), /apaga a conta/)
})
