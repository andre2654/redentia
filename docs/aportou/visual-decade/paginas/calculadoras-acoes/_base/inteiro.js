// um valor em reais ou em porcentagem não se parte em duas linhas: cada um ganha um invólucro sem quebra
// (só no DOM; o texto do HTML continua o mesmo para o Google)
(() => {
  const fonte = String.raw`R\$\s?\d[\d.]*(?:,\d+)?(?:\s?(?:mil|milhões|milhão|bilhões))?|\d[\d.]*(?:,\d+)?\s?%`, re = new RegExp(fonte, 'g'), tem = new RegExp(fonte)
  const raiz = document.querySelector('main') || document.body
  const andar = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('script,style,button,input,select,[aria-live],.ad-nb,.ad-selo,.ad-pt-hoje,canvas,svg') || !tem.test(n.textContent) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) })
  const nos = []; while (andar.nextNode()) nos.push(andar.currentNode)
  for (const n of nos) {
    const t = n.textContent, f = document.createDocumentFragment(); let i = 0; re.lastIndex = 0
    for (const m of t.matchAll(re)) { if (m.index > i) f.append(t.slice(i, m.index)); const s = document.createElement('span'); s.className = 'ad-nb'; s.textContent = m[0]; f.append(s); i = m.index + m[0].length }
    if (i < t.length) f.append(t.slice(i)); n.replaceWith(f)
  }
  // um link curto também não se parte: a caixa dele não invade a linha do vizinho
  for (const a of raiz.querySelectorAll('p a, li a, .ad-prosa strong')) if (a.textContent.trim().length <= (a.tagName === 'STRONG' ? 44 : 34) && !a.querySelector('div,h3,b')) a.classList.add('ad-nb')
})()
