/**
 * Auditoria #17: qual peça preguiçosa cada gesto de intenção anuncia.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pecasDaIntencao, type ElementoDaIntencao } from '../app/utils/intencao.ts'

// um elemento falso: lista de ancestrais (do alvo para cima), cada um com tag, atributos e classes
type No = { tag: string; attrs?: Record<string, string>; classes?: string[]; texto?: string }
function el(cadeia: No[]): ElementoDaIntencao {
  const casa = (n: No, sel: string) => sel.split(',').map(s => s.trim()).some((s) => {
    if (s.startsWith('.')) return (n.classes ?? []).includes(s.slice(1))
    const m = /^([a-z]*)(?:\[([a-z-]+)(?:="([^"]+)")?\])?$/.exec(s)
    if (!m) return false
    const [, tag, attr, val] = m
    if (tag && tag !== n.tag) return false
    if (attr && !(attr in (n.attrs ?? {}))) return false
    if (attr && val && n.attrs![attr] !== val) return false
    return true
  })
  const de = (i: number): ElementoDaIntencao => ({
    closest: (sel) => { for (let k = i; k < cadeia.length; k++) if (casa(cadeia[k]!, sel)) return de(k); return null },
    getAttribute: (a) => cadeia[i]!.attrs?.[a] ?? null,
    textContent: cadeia[i]!.texto ?? null,
  })
  return de(0)
}

test('link de ativo não adianta o espiar (medido: sem ganho); só marcado com data-intencao', () => {
  assert.deepEqual(pecasDaIntencao(el([{ tag: 'span' }, { tag: 'a', attrs: { href: '/asset/PETR4' } }]), { logado: true }), [])
  assert.deepEqual(pecasDaIntencao(el([{ tag: 'a', attrs: { href: '/asset/PETR4', 'data-intencao': 'espiar' } }]), { logado: true }), ['espiar'])
})

test('?quiz=1 e o "Conectar" da faixa → quiz', () => {
  assert.deepEqual(pecasDaIntencao(el([{ tag: 'a', attrs: { href: '/assinar?quiz=1&de=topo' }, texto: 'Criar conta grátis' }]), { logado: true }), ['quiz'])
  assert.deepEqual(pecasDaIntencao(el([{ tag: 'button', classes: ['nut__conectar'] }]), { logado: true }), ['quiz'])
})

test('barra do chat → painel; para quem não entrou, também o cadastro (a pergunta abre a folha)', () => {
  const barra = el([{ tag: 'textarea' }, { tag: 'div', classes: ['cba'] }])
  assert.deepEqual(pecasDaIntencao(barra, { logado: true }), ['chat'])
  assert.deepEqual(pecasDaIntencao(barra, { logado: false }).sort(), ['cadastro', 'chat'])
})

test('gatilhos do cadastro só para quem não entrou: Seguir, Salvar, Criar conta; outros botões não', () => {
  for (const texto of ['Seguir', ' Salvar simulação', 'Criar conta grátis']) {
    assert.deepEqual(pecasDaIntencao(el([{ tag: 'span' }, { tag: 'button', texto }]), { logado: false }), ['cadastro'], texto)
    assert.deepEqual(pecasDaIntencao(el([{ tag: 'button', texto }]), { logado: true }), [], texto)
  }
  assert.deepEqual(pecasDaIntencao(el([{ tag: 'button', texto: 'Ver todas' }]), { logado: false }), [])
  assert.deepEqual(pecasDaIntencao(el([{ tag: 'div', attrs: { 'data-intencao': 'cadastro quiz' } }]), { logado: true }).sort(), ['cadastro', 'quiz'])
  assert.deepEqual(pecasDaIntencao(null, { logado: false }), [])
})
