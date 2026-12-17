/**
 * /busca: a tecla pinta primeiro e a lista muda no quadro seguinte (auditoria 17/12/2026, N11).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ref } from 'vue'
import { useConsultaAdiada, type AgendaDeQuadros } from '../app/composables/useConsultaAdiada.ts'

/** Agenda manual: o teste decide quando roda o quadro e a tarefa seguinte. */
function agendaManual() {
  const quadros = new Map<number, () => void>()
  const tarefas: Array<() => void> = []
  let id = 0
  const agenda: AgendaDeQuadros = {
    quadro: (fn) => { quadros.set(++id, fn); return id },
    cancelar: (i) => { quadros.delete(i) },
    depois: (fn) => { tarefas.push(fn) },
  }
  return {
    agenda,
    quadro: () => { const fs = [...quadros.values()]; quadros.clear(); fs.forEach(f => f()) },
    tarefas: () => { const ts = tarefas.splice(0); ts.forEach(t => t()) },
  }
}

test('a consulta só muda depois do quadro seguinte e de ceder a vez', () => {
  const m = agendaManual()
  const q = ref('')
  const { consulta } = useConsultaAdiada(q, m.agenda)
  q.value = 'i'
  assert.equal(consulta.value, '', 'a tecla não recalcula a lista na hora')
  m.quadro()
  assert.equal(consulta.value, '')
  m.tarefas()
  assert.equal(consulta.value, 'i')
})

test('teclas em sequência colapsam numa só atualização, com o texto mais novo', () => {
  const m = agendaManual()
  const q = ref('')
  const { consulta } = useConsultaAdiada(q, m.agenda)
  q.value = 'i'
  m.quadro()        // quadro da 1ª tecla já rodou, a tarefa dela ainda não
  q.value = 'it'    // nova tecla agenda outro quadro
  m.tarefas()       // a tarefa velha cede a vez
  assert.equal(consulta.value, '')
  q.value = 'ita'
  q.value = 'itau'
  m.quadro(); m.tarefas()
  assert.equal(consulta.value, 'itau')
})

test('emDia (Enter) traz a consulta na hora e cancela o quadro pendente', () => {
  const m = agendaManual()
  const q = ref('')
  const { consulta, emDia } = useConsultaAdiada(q, m.agenda)
  q.value = 'petr'
  emDia()
  assert.equal(consulta.value, 'petr')
  m.quadro(); m.tarefas()
  assert.equal(consulta.value, 'petr')
})

test('sem agenda (servidor) a consulta é o valor inicial', () => {
  const q = ref('vale')
  const { consulta } = useConsultaAdiada(q, null)
  assert.equal(consulta.value, 'vale')
})

test('a /busca usa a consulta adiada para a lista e a consulta em dia no Enter', () => {
  const src = readFileSync(new URL('../app/pages/busca.vue', import.meta.url), 'utf8')
  assert.match(src, /useConsultaAdiada\(q\)/)
  assert.match(src, /const texto = computed\(\(\) => consulta\.value\.trim\(\)\)/)
  assert.match(src, /e\.key === 'Enter'\) \{\s*e\.preventDefault\(\)\s*if \(e\.repeat\) return\s*consultaEmDia\(\)/)
})
