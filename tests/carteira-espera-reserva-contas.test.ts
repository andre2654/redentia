/**
 * Fecho da leva 2a, item 3: na espera da visão, a linha das contas (que só
 * entra com a visão) empurrava a página ao chegar (CLS 0,035 → 0,014 a 1440;
 * 0,109 → 0,041 a 390). O lugar fica reservado com a mesma linha, invisível e
 * inerte; com a visão pronta, nada muda (a reserva só existe na espera).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../app/components/carteira/visao/CarteiraVisao.vue', import.meta.url), 'utf8')

test('a reserva é a mesma linha das contas (mesmos bancos), só na espera, invisível, fora da árvore de acessibilidade e inerte', () => {
  const contas = src.slice(src.indexOf('<template #contas>'), src.indexOf('</template>', src.indexOf('<template #contas>')))
  assert.match(contas, /<CarteiraContas v-if="!espera"[^>]*:bancos="payload\.bancos"/)
  assert.match(contas, /<CarteiraOrigens v-else class="cvi__reserva" :bancos="payload\.bancos" :pendentes="0" aria-hidden="true" inert \/>/)
  assert.match(src, /\.cvi__reserva \{ visibility: hidden; \}/)
})

test('a linha das contas (CarteiraContas) é a CarteiraOrigens: a reserva tem a mesma altura', () => {
  const c = readFileSync(new URL('../app/components/carteira/CarteiraContas.vue', import.meta.url), 'utf8')
  assert.match(c, /<template>\s*<CarteiraOrigens :bancos="bancos" :pendentes="pendentes" @abrir="abrir" \/>/)
})
