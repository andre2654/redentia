/**
 * A /carteira vazia depois de conectar o banco (05/12/2026): "pronto" só
 * quando o sync gravou as posições (last_synced_at), a leitura retoma depois
 * de recarregar a página e a leitura que terminou sem investimento vira uma
 * frase honesta, não o esqueleto eterno.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { estadoDaLeitura, ultimaConexao, type ConexaoLida } from '../app/utils/leituraDaConexao.ts'

const conexao = (c: Partial<ConexaoLida> & { id: number }): ConexaoLida => ({
  status: 'UPDATED',
  institution_name: 'Nubank',
  last_synced_at: null,
  positions_count: 0,
  ...c,
})

test('sem conexão: o convite', () => {
  assert.deepEqual(estadoDaLeitura([]), { fase: 'nenhuma', banco: null })
  assert.deepEqual(estadoDaLeitura(null), { fase: 'nenhuma', banco: null })
})

test('UPDATED sem last_synced_at ainda é leitura (o sync grava o status antes das posições)', () => {
  assert.deepEqual(estadoDaLeitura([conexao({ id: 1 })]), { fase: 'lendo', banco: 'Nubank' })
  assert.equal(estadoDaLeitura([conexao({ id: 1, status: 'UPDATING' })]).fase, 'lendo')
  assert.equal(estadoDaLeitura([conexao({ id: 1, status: 'CREATING' })]).fase, 'lendo')
})

test('leitura terminada: diz se vieram investimentos', () => {
  const com = estadoDaLeitura([conexao({ id: 1, last_synced_at: '2026-12-05T10:00:00Z', positions_count: 7 })])
  assert.deepEqual(com, { fase: 'pronta', banco: 'Nubank', comInvestimentos: true })
  const sem = estadoDaLeitura([conexao({ id: 1, status: 'UPDATED', last_synced_at: '2026-12-05T10:00:00Z', positions_count: 0 })])
  assert.deepEqual(sem, { fase: 'pronta', banco: 'Nubank', comInvestimentos: false })
})

test('zero sem leitura atual não prova ausência de investimentos', () => {
  for (const positions_count of [0, null]) {
    const leitura = estadoDaLeitura([conexao({ id: 1, status: 'OUTDATED', last_synced_at: '2026-12-05T10:00:00Z', positions_count })])
    assert.deepEqual(leitura, { fase: 'incompleta', banco: 'Nubank' })
  }
})

test('banco recusou ou pediu confirmação: erro', () => {
  for (const status of ['LOGIN_ERROR', 'WAITING_USER_INPUT', 'ERROR', 'ITEM_NOT_FOUND']) {
    assert.equal(estadoDaLeitura([conexao({ id: 1, status, last_synced_at: '2026-12-01T10:00:00Z' })]).fase, 'erro', status)
  }
})

test('vale a conexão mais nova, não a primeira da lista', () => {
  const lista = [
    conexao({ id: 3, institution_name: 'Inter', status: 'UPDATING' }),
    conexao({ id: 9, institution_name: 'XP Investimentos', status: 'LOGIN_ERROR' }),
    conexao({ id: 5, institution_name: 'Itaú', last_synced_at: '2026-12-01T10:00:00Z' }),
  ]
  assert.equal(ultimaConexao(lista)?.id, 9)
  assert.deepEqual(estadoDaLeitura(lista), { fase: 'erro', banco: 'XP Investimentos' })
})

test('sem nome da instituição: banco null', () => {
  assert.equal(estadoDaLeitura([conexao({ id: 1, institution_name: '  ' })]).banco, null)
})

test('a CarteiraVazia usa a regra (sem status solto) e retoma a leitura ao abrir', () => {
  const src = readFileSync(new URL('../app/components/carteira/CarteiraVazia.vue', import.meta.url), 'utf8')
  assert.match(src, /estadoDaLeitura\(/)
  assert.doesNotMatch(src, /PRONTO\.includes/)
  assert.match(src, /onMounted\(\(\) => \{\s*document.addEventListener\('visibilitychange', retomar\)\s*verDeNovo\(\)/)
  assert.match(src, /if \(document.hidden\) \{ suspensa = true; return \}/)
  assert.match(src, /removeEventListener\('visibilitychange', retomar\)/)
  assert.match(src, /semInvestimentos/)
})
