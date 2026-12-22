/**
 * O widget do agregador da conexão (16/11/2026): a Malvo para as novas, a
 * Pluggy para as antigas; o connect-token diz qual, e o registro leva junto.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SCRIPT_DA_MALVO, agregadorDe } from '../app/utils/widget-open-finance.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('o agregador: malvo só quando o backend diz; o resto é Pluggy', () => {
  assert.equal(agregadorDe('malvo'), 'malvo')
  assert.equal(agregadorDe('pluggy'), 'pluggy')
  assert.equal(agregadorDe(undefined), 'pluggy')
  assert.equal(SCRIPT_DA_MALVO, 'https://malvo.io/widget.js')
})

test('os dois caminhos do site abrem pelo widget do agregador e registram com o provider', () => {
  for (const f of ['app/composables/usePluggyWidget.ts', 'app/composables/usePluggyConnect.ts']) {
    const s = ler(f)
    assert.match(s, /abrirWidgetOpenFinance\(/, f)
    assert.doesNotMatch(s, /new PluggyConnect\(/, f)
  }
  assert.match(ler('app/composables/usePluggyWidget.ts'), /registerConnection\(item\.id, provider\)/)
  assert.match(ler('app/composables/usePluggyConnect.ts'), /pluggyRegisterConnection\(base, authHeaders\(\), item\.id, provider\)/)
})

test('o agregador recusou abrir: a frase é do backend, não a da internet da pessoa', async () => {
  const { mensagemDaFalhaAoAbrir, codigoDoErro, FRASE_SEM_CONEXAO } = await import('../app/utils/widget-open-finance.ts')
  const recusa = { data: { code: 'open_finance_indisponivel', message: 'A conexão com os bancos está com problema do nosso lado.' } }
  assert.equal(codigoDoErro(recusa), 'open_finance_indisponivel')
  assert.equal(mensagemDaFalhaAoAbrir(recusa), 'A conexão com os bancos está com problema do nosso lado.')
  assert.match(mensagemDaFalhaAoAbrir({ data: { code: 'open_finance_indisponivel' } }), /do nosso lado/)
  assert.equal(mensagemDaFalhaAoAbrir(new Error('fetch failed')), FRASE_SEM_CONEXAO)
  assert.equal(codigoDoErro(null), null)
  // a tela da carteira busca a falha guardada para oferecer o WhatsApp
  assert.match(ler('app/composables/usePluggyConnect.ts'), /=== 'open_finance_indisponivel'\) void conferirFalha\(\)/)
})

test('/conta: a falha de uma ação vira frase, nunca a mensagem da máquina', async () => {
  const { fraseDaFalha } = await import('../app/utils/widget-open-finance.ts')
  const reserva = 'Não conseguimos pedir a atualização ao banco agora.'
  // o 500 do "Atualizar" como o $fetch o entregava à tela, de 07/12 a 21/12/2026
  const cru = Object.assign(new Error('[POST] "/api/backend/pluggy/connections/7/sync": 500 Internal Server Error'), { data: { message: 'Server Error' } })
  for (const err of [cru, new Error('fetch failed'), null, { data: { code: 'open_finance_indisponivel', message: ' ' } }]) {
    assert.equal(fraseDaFalha(err, reserva), reserva)
  }
  // a recusa que o backend escreveu para a pessoa
  assert.equal(fraseDaFalha({ data: { code: 'item_not_found', message: 'Essa conexão expirou.' } }, reserva), 'Essa conexão expirou.')
  const tela = ler('app/components/conta/ContaOpenFinance.vue')
  assert.doesNotMatch(tela, /as \{ message\?: string \}/)
  assert.equal(tela.match(/notify\('error', fraseDaFalha\(err, /g)?.length, 4)
  assert.match(tela, /result\.status === 'needs_reconnect'/)
})
