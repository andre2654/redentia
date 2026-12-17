import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatoConviteValido } from '../app/utils/newsletter-lugares.ts'

test('a newsletter continua no rodapé e não disputa espaço com o resultado de preço teto', () => {
  const fonte = (arq: string) => readFileSync(new URL('../app/components/' + arq + '.vue', import.meta.url), 'utf8')
  assert.match(fonte('nu/NuFooter'), /const assinaturaNoRodape = useRuntimeConfig\(\).public.newsletterLigada === true/)
  assert.doesNotMatch(fonte('calc/CalcCapturaTeto'), /useNewsletter|NuNewsletterForm/)
})

test('o formato do evento só aceita os dois blocos', () => {
  assert.equal(formatoConviteValido('bloco_mobile'), 'bloco_mobile')
  assert.equal(formatoConviteValido('bloco_desktop'), 'bloco_desktop')
  assert.equal(formatoConviteValido('modal'), null)
  assert.equal(formatoConviteValido(null), null)
})
