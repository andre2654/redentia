/**
 * A folha de conta (C1Folha e C1FolhaVariantes, 07/12/2026): uma folha só, e
 * só mudam o selo, o título, as duas linhas e o botão. Regra do dono: a folha
 * diz o que a pessoa ganha AGORA e NUNCA fala de teste nem de preço; o rodapé
 * é "Grátis, sem cartão. Já tem conta? Entrar" em todas. O convite dentro da
 * página (C1NaPagina) segue a mesma regra, sem o "Grátis, sem cartão" (dono,
 * 10/12/2026), e nada abre sozinho.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RODAPE_DA_FOLHA, textoDoGesto, type CadastroGesto } from '../app/utils/cadastro.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const template = (src: string) => src.slice(src.indexOf('<template>'), src.lastIndexOf('</template>'))
const script = (src: string) => src.slice(src.indexOf('<script setup'), src.indexOf('</script>', src.indexOf('<script setup')))

/** teste, testar, trial, preço, R$ 19 (o preço da assinatura; R$ 199.863 de uma conta não é), assinatura: nada disso cabe na folha */
const VENDA = /\btest(?:e|es|ar|ando)?\b|\btrial\b|\bpre[çc]os?\b|R\$\s*19(?![\d.])|\b19,99\b|\bassin(?:e|ar|atura|ante)\b|\bpremium\b/i

const GESTOS: CadastroGesto[] = ['seguir', 'resumo', 'simulacao', 'aposentadoria', 'conta', 'carteira', 'pergunta', 'tese', 'geral']

/** os dados que cada gesto pode receber, com números de verdade, para os textos montados */
const DADOS = {
  ticker: 'PETR4',
  minutos: 3,
  calculadora: 'Juros compostos',
  inicial: 0,
  mensal: 1000,
  taxa: 10,
  anos: 10,
  aposentaAos: 60,
  total: 1_200_000,
  necessario: 900_000,
  rotulo: 'Meta de R$ 500 mil em 10 anos',
  valor: 'R$ 2.457/mês',
  pergunta: 'Por que a PETR4 está abaixo do teto?',
  ativos: 12,
}

test('nenhum texto da folha fala de teste, preço ou R$ 19, com ou sem os dados', () => {
  // a régua pega o que deve pegar
  for (const venda of ['3 dias grátis para testar', 'Teste a Aportou', 'R$ 19,99 por mês', 'por R$ 19', 'o preço da assinatura']) assert.match(venda, VENDA, venda)
  for (const g of GESTOS) {
    for (const dados of [{}, DADOS]) {
      const t = textoDoGesto(g, dados)
      const tudo = [t.selo, t.titulo, t.botao, t.rodape, ...t.linhas.flatMap((l) => [l.titulo, l.texto])]
      for (const frase of tudo) {
        // a pergunta da pessoa é dela: entra como veio (o exemplo fala de "teto", não de preço)
        assert.doesNotMatch(frase, VENDA, `${g}: ${frase}`)
      }
    }
  }
})

test('todos os gestos levam "Grátis, sem cartão" e mudam só selo, título, duas linhas e botão', () => {
  assert.equal(RODAPE_DA_FOLHA, 'Grátis, sem cartão.')
  for (const g of GESTOS) {
    const t = textoDoGesto(g, DADOS)
    assert.equal(t.rodape, 'Grátis, sem cartão.', g)
    assert.deepEqual(Object.keys(t).sort(), ['botao', 'linhas', 'rodape', 'selo', 'seloIcone', 'titulo'], g)
    assert.equal(t.linhas.length, 2, g)
    assert.ok(t.selo && t.titulo && t.botao, g)
  }
})

test('só gestos com backend hoje: sem "guardar o ranking" nem o aviso solto da data com', () => {
  for (const g of GESTOS) {
    const t = textoDoGesto(g, DADOS)
    assert.doesNotMatch(t.botao, /ranking|avisar antes/i, g)
    assert.doesNotMatch(t.titulo, /guarde o ranking/i, g)
  }
  const folha = ler('app/composables/useCadastroFolha.ts')
  assert.match(folha, /export type GestoDaPagina = 'guardar' \| 'resumo' \| 'carteira' \| 'geral'/)
  // o resumo liga de verdade: o tópico do resumo diário no canal em que a conta nasceu
  assert.match(folha, /briefing\.save\(\{ whatsapp: f\.canal === 'whatsapp', email: f\.canal !== 'whatsapp' \}\)/)
})

test('a folha: selo, título, duas linhas, Google e Apple em cima, o e-mail embaixo e o rodapé', () => {
  const src = ler('app/components/cadastro/CadastroFolha.vue')
  const tpl = template(src)
  const ordem = ['class="ncf__selo"', 'id="ncf-titulo"', 'class="ncf__linhas"', '<LoginSocial', 'id="ncf-contato"', 'texto.botao', '{{ texto.rodape }}', 'Já tem conta? <NuxtLink :to="linkLogin" @click="fechar">Entrar</NuxtLink>']
  const pos = ordem.map((t) => tpl.indexOf(t))
  pos.forEach((p, i) => assert.ok(p !== -1, ordem[i]))
  for (let i = 1; i < pos.length; i++) assert.ok(pos[i - 1]! < pos[i]!, `${ordem[i - 1]} antes de ${ordem[i]}`)
  assert.match(tpl, /divisor="ou com o seu e-mail"/)
  // nada de venda no que a folha escreve por conta própria (código e pronto)
  assert.doesNotMatch(tpl.replace(/\{\{[^}]*\}\}/g, ''), VENDA)
  assert.doesNotMatch(script(src).match(/const (fimDoCodigo|pronto) = computed\([\s\S]*?\n\}\)\)?/g)?.join('\n') ?? '', VENDA)
  // a lógica de antes: o cadastro inline, o foco preso, o Esc e o fechar
  assert.match(src, /const cad = useCadastroInline\(\)/)
  assert.match(src, /useModalA11y\(cardRef, aberto\)/)
  assert.match(tpl, /@keydown\.esc="fechar"/)
  assert.match(tpl, /aria-label="Fechar"/)
  assert.match(tpl, /role="dialog" aria-modal="true" aria-labelledby="ncf-titulo"/)
  // computador: o cartão de 400px; celular: a folha do pé com a alça de 38×5
  assert.match(src, /width: min\(400px, 100%\)/)
  assert.match(src, /\.ncf__alca \{ display: block; width: 38px; height: 5px;/)
})

test('o convite na página: a frase, o campo do e-mail com a ação e "Ou entre com Google ou Apple."', () => {
  const src = ler('app/components/cadastro/CadastroNaPagina.vue')
  const tpl = template(src)
  assert.match(tpl, /<p class="cnp__chamada">\{\{ chamada \}\}<\/p>/)
  assert.match(tpl, /type="email"/)
  assert.match(tpl, /Ou entre com <button[^>]*>Google<\/button> ou <button[^>]*>Apple<\/button>\./)
  assert.match(tpl, /Ao criar a conta, você aceita a <NuxtLink[^>]*to="\/institucional\/privacy">Privacidade<\/NuxtLink>\./)
  // convite não fala de pagamento: nem venda, nem "grátis", nem "cartão"
  assert.doesNotMatch(tpl.replace(/\{\{[^}]*\}\}/g, ''), VENDA)
  assert.doesNotMatch(tpl, /gr[áa]tis|cart[ãa]o|RODAPE_DA_FOLHA/i)
  // nada cobre a página nem abre sozinho: sem Teleport, sem diálogo, sem relógio
  assert.doesNotMatch(src, /<Teleport|role="dialog"|setTimeout|onMounted/)
  // o código chega na própria peça; só o Google e a Apple abrem a folha, no toque
  assert.match(src, /LoginCodigo/)
  assert.match(src, /async function social\(\) \{[\s\S]*folha\.abrir\(props\.contexto, props\.acao, props\.voltar\)/)
})
