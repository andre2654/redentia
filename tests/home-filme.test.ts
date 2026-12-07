/**
 * O filme de lançamento (13/11/2026; o dono: "vamos trocar a hero para quando
 * não tem usuário logado para mostrar o nosso vídeo em full"). Desde 07/12/2026
 * ele é o cartão da faixa do Início (HomeFilmeCartao): o herói em tela cheia
 * (HomeFilme, HomeHeroVisitante) saiu na limpeza da moldura nova, e com ele as
 * medidas da dobra, a capa 9:16, as laterais e a conversa com a barra do chat.
 * O que este teste segura é o contrato que continua: só toca sozinho quando
 * pode, não baixa vídeo de quem pediu economia ou menos movimento, o som é
 * escolha de quem vê, e sempre dá para parar.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const raiz = new URL('../', import.meta.url)
const ler = (p: string) => readFileSync(new URL(p, raiz), 'utf8')
const filme = ler('app/components/home/HomeFilmeCartao.vue')
const molde = filme.slice(filme.indexOf('<template>'), filme.lastIndexOf('</template>'))
const estilo = filme.slice(filme.indexOf('<style scoped>'))

test('o vídeo nasce parado, sem som e sem pedir nada: quem decide tocar é a página, depois de montar', () => {
  const tag = molde.match(/<video\b[\s\S]*?>/)![0]
  // sem `autoplay` no HTML: o navegador tocaria antes de a página saber se a pessoa pediu menos movimento
  assert.doesNotMatch(tag, /\bautoplay\b/)
  assert.match(tag, /\bmuted\b/)
  assert.match(tag, /\bplaysinline\b/)
  assert.match(tag, /preload="none"/)
  // o teclado para nos botões, não no vídeo
  assert.match(tag, /tabindex="-1"/)
})

test('só toca sozinho quando pode: sem movimento reduzido e sem economia de dados', () => {
  assert.match(filme, /if \(window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\) return false/)
  assert.match(filme, /return !rede\?\.saveData/)
  // quem não pode fica com a capa: o vídeo do cartão nem entra na página (nenhum vídeo é pedido)
  assert.match(filme, /tocaSozinho\.value = podeTocarSozinho\(\)\n\s+if \(!tocaSozinho\.value \|\| !cartao\.value\) return/)
  assert.match(molde, /<video\s+v-if="tocaSozinho"/)
  // o navegador recusou tocar: a capa fica
  assert.match(filme, /void v\.play\(\)\.catch\(\(\) => \{ tocaSozinho\.value = false \}\)/)
})

test('os arquivos: HEVC primeiro, H.264 de reserva, e a capa está no repositório', () => {
  const fontes = [...molde.matchAll(/<source :src="`\$\{BASE\}([^`]*)`" type="([^"]+)">/g)].map((m) => m[1])
  assert.deepEqual(fontes, ['.hevc.mp4', '.mp4', '.hevc.mp4', '.mp4'])
  assert.match(filme, /const BASE = '\/video\/aportou-lancamento-16x9'/)
  assert.ok(existsSync(new URL('public/video/aportou-lancamento-16x9.webp', raiz)))
})

test('o som é escolha de quem vê, e o filme sempre pode ser parado', () => {
  // o cartão abre o filme grande do começo, com som
  assert.match(filme, /v\.currentTime = 0\n  v\.muted = false\n  void v\.play\(\)/)
  // os botões dizem o que fazem e o estado do som
  assert.match(molde, /:aria-label="tocando \? 'Pausar' : 'Tocar'" @click="alternarPausa"/)
  assert.match(molde, /:aria-label="comSom \? 'Tirar o som' : 'Ligar o som'" :aria-pressed="!comSom" @click="alternarSom"/)
  // para sozinho fora da tela
  assert.match(filme, /if \(e\?\.isIntersecting\) void v\.play\(\)[^\n]*\n\s+else v\.pause\(\)/)
})

test('o filme só usa token: sem cor em hex, sem peso em número, sem curva nem tempo à mão; e respeita movimento reduzido', () => {
  // (o tamanho de letra em px deixou de ser regra: a moldura nova escreve font-size em px em todas as peças)
  const css = estilo.replace(/\/\*[\s\S]*?\*\//g, '')
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/, 'cor em hex')
  assert.doesNotMatch(css, /font-weight:\s*\d/, 'peso em número')
  assert.doesNotMatch(css, /cubic-bezier|\b\d+(\.\d+)?m?s\s+(ease|linear)/, 'curva ou tempo à mão')
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{/)
})
