/**
 * O muro da /carteira (C1Muro, 07/12/2026) e o Início de quem tem conta e não
 * assina. VETO DO DONO (07/12/2026): quem não assina NÃO vê nem usa a carteira,
 * nem de exemplo. O muro é a oferta pura (sem leque, sem amostra, sem
 * ilustração de carteira) e sem preço: o preço só aparece no fim do quiz.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const MURO = 'app/components/assinatura/AssinaturaMuro.vue'

/** o template sem os comentários HTML */
function tela(sfc: string): string {
  return sfc.slice(sfc.indexOf('<template>'), sfc.lastIndexOf('</template>')).replace(/<!--[\s\S]*?-->/g, '')
}

test('o muro não importa carteira nem exemplo de carteira', () => {
  const src = ler(MURO)
  const t = tela(src)
  for (const peca of ['AssinaturaVitrine', 'AssinaturaExemplo', 'HomeLeque', 'CarteiraContent', 'CarteiraLequeCaminhos', 'CarteiraFuturo', 'AtivoGrafico'])
    assert.doesNotMatch(t, new RegExp(`<${peca}\\b`), peca)
  // nem por import explícito, nem pelos dados da carteira
  assert.doesNotMatch(src, /from ['"]~\/components\/(carteira|home)\//)
  assert.doesNotMatch(src, /useCarteira\(|useCarteiraResumo\(|useFuturo\(/)
  // nenhum gráfico desenhado à mão no muro: só os ícones de 24 px
  assert.doesNotMatch(t, /<(polyline|canvas)\b/)
})

test('o muro não mostra preço: ele vem no fim do quiz', () => {
  const src = ler(MURO)
  assert.doesNotMatch(src, /19,99/)
  assert.doesNotMatch(src, /R\$/)
  assert.doesNotMatch(tela(src), /por m[êe]s|cobran[çc]a de hoje/i)
})

test('o botão do muro abre o quiz com a origem muro; pendente vai ao portal', () => {
  const src = ler(MURO)
  assert.match(src, /abrir\(origem\('muro'\)\)/)
  assert.match(tela(src), />Conectar minha carteira</)
  // a frase sob o botão saiu e o selo dos bancos usa as logos de verdade (10/12/2026)
  assert.doesNotMatch(tela(src), /A carteira abre depois de conectar/)
  assert.doesNotMatch(tela(src), /Só para quem assina/)
  assert.match(src, /<ClienteInstLogo :inst="b"/)
  assert.match(src, /gerenciar\(\)/)
  // a ajuda do WhatsApp sai da fonte única
  assert.match(src, /import \{ linkDoWhatsapp \} from '~\/utils\/converse'/)
  assert.doesNotMatch(src, /wa\.me\//)
})

test('a /carteira mostra o muro no lugar do paywall, e o paywall saiu do site', () => {
  const pagina = ler('app/pages/carteira.vue')
  assert.match(pagina, /<AssinaturaMuro v-else-if="!assinatura\.assinante\.value" :pendente="assinatura\.situacao\.value === 'pendente'" \/>/)
  assert.doesNotMatch(pagina, /<AssinaturaPaywall\b/)
  // assinante segue vendo a carteira; a volta do checkout segue com a tela de boas-vindas
  assert.match(pagina, /<CarteiraContent\s+v-if="mostraCarteira && payload"/)
  assert.match(pagina, /<AssinaturaBoasVindas\b/)
  assert.equal(existsSync(new URL('../app/components/assinatura/AssinaturaPaywall.vue', import.meta.url)), false)
})

test('o Início de quem não assina: sem o leque "Daqui a 5 anos", e a chamada abre o quiz para quem tem conta', () => {
  // a HomeAgoraFrase e a HomeChamada saíram em 07/12/2026: o Início é o HomeContent, com o topo
  // azul (HomeAzul) e, no celular, o convite que desce para a página (HomeConviteCel)
  const inicio = ler('app/components/home/HomeContent.vue')
  const t = tela(inicio)
  assert.doesNotMatch(t, /<HomeLeque\b/)
  assert.doesNotMatch(t, /Daqui a 5 anos/)
  // a tela da carteira é só de quem assina; conta sem assinatura cai na tela aberta
  assert.match(inicio, /const daCarteira = computed\(\(\) => perfil\.value === 'assinante' && /)
  assert.match(t, /<template v-if="daCarteira">[\s\S]*<HomeCarteiraCartoes\b[\s\S]*<template v-else-if="aberta">/)

  for (const f of ['app/components/home/HomeAzul.vue', 'app/components/home/HomeConviteCel.vue']) {
    const chamada = ler(f)
    const tc = tela(chamada)
    assert.doesNotMatch(tc, /<HomeLeque\b|Daqui a 5 anos/, f)
    // quem tem conta e não assina: o quiz ali mesmo
    assert.match(chamada, /quiz\.abrir\(origem\('inicio-(?:topo|cel)'\)\)/, f)
    // o visitante segue no link do /assinar
    assert.match(tc, /perfil === 'visitante'"[^]*?to="\/assinar\?quiz=1&de=topo"[^>]*>Criar conta grátis</, f)
  }
  // no topo azul, o botão do teste é de quem tem conta; quem assina vai à carteira
  const azul = tela(ler('app/components/home/HomeAzul.vue'))
  assert.match(azul, /<button v-else-if="perfil === 'conta'"[^>]*@click="abrirOTeste"/)
})
