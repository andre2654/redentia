/**
 * Revisão da leva 2c, B4: acima de 850 px o palco do filme mede min(45,6vw, 550px) (medido no
 * navegador de 851 a 1.440 px: 388,1 px a 851, 456 a 1.000, 547,2 a 1.200, 550 daí em diante).
 * O `sizes` declara min(46vw, 550px): nunca menos do que o desenhado, e não mais 550 px fixos
 * (a 1.000 px, 1x, baixava o de 732 quando o de 480 basta).
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../app/components/home/HomeNovaFilme.vue', import.meta.url), 'utf8')
const sizes = /<source type="image\/webp"[^>]*sizes="([^"]+)"/.exec(src)![1]!
const srcset = [...src.matchAll(/whatsapp-(\d+)\.webp (\d+)w/g)].map((m) => Number(m[2]))

/** o que o navegador faz: largura declarada × densidade, e o menor arquivo que cobre */
function declarado(vw: number) {
  const [, acima] = sizes.split(/,\s*(?=min\(\d)/)
  if (vw <= 850) return Math.min(vw - 24, 500)
  const m = /min\((\d+(?:\.\d+)?)vw, (\d+)px\)/.exec(acima!)!
  return Math.min((Number(m[1]) * vw) / 100, Number(m[2]))
}
const escolhe = (vw: number, dpr: number) => srcset.find((w) => w >= declarado(vw) * dpr) ?? Math.max(...srcset)
const palco = (vw: number) => Math.min(0.456 * vw, 550) // medido (dados/frontend-leva2d/b4-sizes.txt)

test('acima de 850 px o sizes nunca declara menos que o palco medido', () => {
  for (let vw = 851; vw <= 1600; vw += 7) assert.ok(declarado(vw) >= palco(vw) - 0.01, `vw=${vw}`)
})

test('o arquivo escolhido nas larguras medidas (o mesmo que o navegador baixou)', () => {
  assert.deepEqual([851, 1000, 1100, 1150, 1440].map((vw) => escolhe(vw, 1)), [480, 480, 732, 732, 732])
  assert.deepEqual([851, 1000, 1100, 1150, 1440].map((vw) => escolhe(vw, 2)), [960, 960, 960, 960, 960])
})
