import { describe, expect, it } from 'vitest'
import { Marked } from 'marked'
import { extensaoMarkedSegura, hrefSeguro } from '../../app/utils/markedSeguro'

const md = new Marked({ gfm: true, breaks: true }).use(extensaoMarkedSegura)
const render = (s: string) => md.parse(s, { async: false }) as string

describe('markedSeguro', () => {
  it('escapa HTML cru em bloco e inline', () => {
    expect(render('<img src=x onerror=alert(1)>')).not.toContain('<img')
    expect(render('<img src=x onerror=alert(1)>')).toContain('&lt;img')
    expect(render('texto <script>alert(1)</script> fim')).not.toContain('<script')
    expect(render('<div onclick="x()">oi</div>')).not.toContain('<div')
    expect(render('a <svg onload=alert(1)> b')).not.toMatch(/<svg/i)
  })

  it('tira links e imagens com esquema perigoso', () => {
    expect(render('[clique](javascript:alert(1))')).not.toMatch(/href=/)
    expect(render('[clique](javascript:alert(1))')).toContain('clique')
    expect(render('[x](JaVaScRiPt:alert(1))')).not.toMatch(/href=/)
    expect(render('[x](data:text/html;base64,PHNjcmlwdD4=)')).not.toMatch(/href=/)
    expect(render('[x](jav&#x61;script:alert(1))')).not.toMatch(/href=/)
    expect(render('[x](javascript&#58;alert(1))')).not.toMatch(/href=/)
    expect(render('<javascript:alert(1)>')).not.toMatch(/href="javascript/i)
    expect(render('![a](javascript:alert(1))')).not.toMatch(/<img/)
    expect(render('[x](https://a.com/"onmouseover="alert(1))')).not.toContain('"onmouseover')
  })

  it('mantém o markdown normal do chat', () => {
    expect(render('**PETR4** subiu')).toContain('<strong>PETR4</strong>')
    expect(render('[B3](https://www.b3.com.br/a?b=1&c=2)')).toContain('href="https://www.b3.com.br/a?b=1&')
    expect(render('[ativo](/asset/PETR4)')).toContain('href="/asset/PETR4"')
    expect(render('| a | b |\n|---|---|\n| 1 | 2 |')).toContain('<table>')
    expect(render('`<b>`')).toContain('<code>&lt;b&gt;</code>')
    expect(render('![g](https://x.com/a.png)')).toContain('<img src="https://x.com/a.png"')
  })
})

describe('hrefSeguro', () => {
  it('aceita http(s), mailto, tel e relativos', () => {
    for (const h of ['https://a.com', 'http://a.com', 'mailto:a@b.com', 'tel:+5531', '/x', '#y', '?q=1', 'a/b:c'])
      expect(hrefSeguro(h), h).toBe(true)
  })
  it('recusa outros esquemas, vazio e entidades fora de esquema permitido', () => {
    for (const h of ['javascript:x', ' java\tscript:x', 'vbscript:x', 'data:x', '', null, 'jav&#x61;script:x', 'javascript&#58;x'])
      expect(hrefSeguro(h as string), String(h)).toBe(false)
  })
})
