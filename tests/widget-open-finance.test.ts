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
