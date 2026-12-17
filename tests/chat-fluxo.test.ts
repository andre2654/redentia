import { test } from 'node:test'
import assert from 'node:assert/strict'
import { leituraUnica, textoPorQuadro } from '../app/utils/chat-fluxo.ts'

test('uma pintura por rajada de texto e flush imediato na interrupção ou peça', () => {
  const escritas: string[] = []
  const fila = new Map<number, () => void>()
  let id = 0
  const texto = textoPorQuadro(t => escritas.push(t), f => { fila.set(++id, f); return id }, i => { fila.delete(i) })
  texto.receber('Olá, ')
  texto.receber('André')
  texto.receber('!')
  assert.equal(fila.size, 1)
  assert.deepEqual(escritas, [])
  fila.get(1)!()
  texto.receber('R$ ')
  texto.receber('1,00')
  texto.publicar()
  texto.publicar()
  assert.equal(fila.size, 0)
  assert.deepEqual(escritas, ['Olá, André!', 'R$ 1,00'])
})

test('histórico divide só a leitura em curso e descarta uma resposta de outro login', async () => {
  const lista = leituraUnica<string>()
  let pedidos = 0
  let soltar!: (v: string) => void
  let primeiro!: AbortSignal
  const ler = (signal: AbortSignal) => {
    pedidos++
    primeiro = signal
    return new Promise<string>(resolve => { soltar = resolve })
  }
  const a = lista.ler(ler)
  assert.equal(a, lista.ler(ler))
  assert.equal(pedidos, 1)
  lista.cancelar()
  assert.equal(primeiro.aborted, true)
  const b = lista.ler(async () => 'segunda')
  soltar('primeira')
  assert.equal(await a, undefined)
  assert.equal(await b, 'segunda')
  assert.equal(await lista.ler(async () => 'atualizada'), 'atualizada')
})

test('erro de rede não contamina a próxima leitura', async () => {
  const lista = leituraUnica<string>()
  await assert.rejects(lista.ler(async () => { throw new Error('rede') }), /rede/)
  assert.equal(await lista.ler(async () => 'ok'), 'ok')
})
