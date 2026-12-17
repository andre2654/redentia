// Fale com a Aportou: uma conversa. O título e o jeito de falar de um lado, o formulário num cartão
// branco sobre a bandeira do outro; as dúvidas numa sanfona. Textos, rótulos, opções e mensagens de
// erro vêm da página e do ContactForm do site; o envio abre o app de e-mail, como lá.
import { pagina, ler, cabeca, esc, miolo, JSONLD } from './fonte.mjs'
import { menu, fecho, rodapeScripts } from './comum.mjs'
import { createRequire } from 'node:module'
const esbuild = createRequire('/Users/saraiva/Documents/GitHub/Redentia/Frontend/package.json')('esbuild')
const limpa = (h) => h.replace(/\s+/g, ' ').trim()

function formulario() {
  const src = ler('app/components/legal/contact/ContactForm.vue')
  const js = esbuild.transformSync(src.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1], { loader: 'ts', charset: 'utf8' }).code
  const subjectOptions = new Function(`${js.split('const state')[0].replace(/^const props[\s\S]*?\}\);/m, '')}\nreturn subjectOptions`)()
  const tpl = src.match(/<template>([\s\S]*)<\/template>/)[1]
  const rotulos = Object.fromEntries([...tpl.matchAll(/<label class="ctf__label" for="([^"]+)">([^<]+)<\/label>/g)].map((m) => [m[1], m[2].trim()]))
  const dicas = Object.fromEntries([...tpl.matchAll(/id="(ctf-[a-z]+)"[^>]*?placeholder="([^"]+)"/g)].map((m) => [m[1], m[2]]))
  const erros = Object.fromEntries([...js.matchAll(/errors\.(\w+) = "([^"]+)"/g)].map((m) => [m[1], m[2]]))
  const vazio = tpl.match(/<option value="" disabled>([^<]+)<\/option>/)[1]
  const aceite = limpa(miolo(tpl, '<span class="ctf__check-text">')).replace(/<NuxtLink to="([^"]+)" class="ctf__link">/g, '<a class="ad-link" href="$1">').replace(/<\/NuxtLink>/g, '</a>')
  const enviar = limpa(miolo(tpl, '<NuBotaoSeta type="submit"'))
  const feito = [limpa(miolo(tpl, '<div class="ctf__done-title">')), limpa(miolo(tpl, '<div class="ctf__done-sub">'))]
  const assunto = js.match(/const subject = `\[Contato \$\{MARCA\.nome\}\] \$\{opt\?\.label \?\? "Contato"\}`/) ? true : false
  return { subjectOptions, rotulos, dicas, erros, vazio, aceite, enviar, feito, assunto }
}

const CSS = `
/* ——— a abertura: quem fala de um lado, o formulário do outro ——— */
.ad-fale { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 8px; min-height: 100svh; padding-top: 76px; padding-bottom: 16px; }
.ad-fale-txt { display: flex; flex-direction: column; padding: clamp(28px, 6vh, 72px) clamp(0px, 3vw, 48px) 12px 0; border-top: 1px solid var(--fio); }
.ad-trilha { display: flex; align-items: center; gap: 10px; color: var(--cinza); }
.ad-trilha a { display: inline-flex; align-items: center; min-height: 28px; transition: color .25s; }
@media (hover: hover) and (pointer: fine) { .ad-trilha a:hover { color: var(--tinta); } }
.ad .ad-fale h1 { margin-top: 18px; font-size: clamp(46px, 6vw, 96px); line-height: .98; max-width: 9ch; text-wrap: balance; }
.ad .ad-fale-lede { margin-top: 22px; max-width: 40ch; font-size: clamp(18px, 1.5vw, 21px); line-height: 1.5; color: var(--texto); text-wrap: pretty; }
.ad .ad-fale h2 { margin-top: auto; padding-top: clamp(36px, 7vh, 72px); font-size: 15px; font-weight: 500; color: var(--cinza); }
.ad-canais { list-style: none; margin-top: 12px; border-top: 1px solid var(--fio); }
.ad-canal { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 14px; align-items: center; min-height: 72px; padding: 14px 0; border-bottom: 1px solid var(--fio); }
.ad-canal-ic { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--fio); color: var(--tinta); transition: background-color .3s, color .3s; }
.ad-canal small { display: block; font-size: 13px; color: var(--cinza); }
.ad-canal b, .ad-canal a.ad-canal-v { display: block; margin-top: 2px; font-size: 17px; font-weight: 500; overflow-wrap: anywhere; }
.ad-canal a.ad-canal-v { transition: color .25s; }
.ad-copia { height: 34px; padding: 0 12px; border-radius: 6px; font-size: 13px; color: var(--cinza); box-shadow: inset 0 0 0 1px var(--fio); transition: background-color .25s, color .25s; }
@media (hover: hover) and (pointer: fine) {
  .ad-canal:hover .ad-canal-ic { background: var(--tinta); color: #fff; box-shadow: none; }
  .ad-canal a.ad-canal-v:hover { color: var(--azul); }
  .ad-copia:hover { background: var(--tinta); color: #fff; box-shadow: none; }
}

/* o painel com a bandeira de faixas e o formulário num cartão branco */
.ad-fale .ad-painel { display: grid; place-items: center; padding: clamp(18px, 4vh, 48px) 16px; }
.ad-form { width: min(540px, 100%); padding: clamp(22px, 2.4vw, 34px); }
.ad .ad-form-t { font-family: var(--serifa); font-weight: 400; font-size: 24px; letter-spacing: -0.01em; }
.ad-campo { display: block; margin-top: 18px; }
.ad-campo > span { display: block; font-size: 13px; color: var(--cinza); }
.ad-campo input, .ad-campo select, .ad-campo textarea { display: block; width: 100%; margin-top: 4px; padding: 10px 0; border: 0; border-bottom: 1px solid rgba(14,13,11,.22); border-radius: 0; background: none; font: inherit; font-size: 17px; color: var(--tinta); transition: border-color .25s, box-shadow .25s; }
.ad-campo input, .ad-campo select { height: 44px; }
.ad-campo textarea { resize: vertical; min-height: 104px; line-height: 1.5; }
.ad-campo select { appearance: none; -webkit-appearance: none; cursor: pointer; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%236e6c69' stroke-width='1.6'/%3E%3C/svg%3E") right 4px center / 12px no-repeat; }
.ad-campo select.ad-vazio { color: var(--cinza); }
.ad-campo ::placeholder { color: #8b8883; }
.ad-campo input:focus, .ad-campo select:focus, .ad-campo textarea:focus { outline: 0; border-color: var(--azul); box-shadow: 0 1px 0 var(--azul); }
.ad-campo [aria-invalid="true"] { border-color: #b42318; }
@media (hover: hover) and (pointer: fine) { .ad-campo input:hover, .ad-campo select:hover, .ad-campo textarea:hover { border-color: var(--tinta); } }
.ad-duas { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 20px; }
.ad .ad-erro { margin-top: 6px; font-size: 13px; color: #b42318; }
.ad-aceite { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 6px; align-items: start; margin-top: 20px; font-size: 14px; line-height: 1.5; color: var(--texto); }
.ad-aceite input { appearance: none; -webkit-appearance: none; width: 40px; height: 40px; margin: -9px 0 0 -9px; border-radius: 6px; cursor: pointer; background: transparent; box-shadow: inset 0 0 0 9px #fff, inset 0 0 0 10.5px rgba(14,13,11,.3); transition: box-shadow .25s, background-color .25s; }
.ad-aceite input:checked { background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5' fill='none' stroke='%23fff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 14px no-repeat; box-shadow: inset 0 0 0 9px #fff, inset 0 0 0 20px var(--tinta); }
@media (hover: hover) and (pointer: fine) { .ad-aceite input:hover { box-shadow: inset 0 0 0 9px #fff, inset 0 0 0 10.5px var(--tinta); } .ad-aceite input:checked:hover { box-shadow: inset 0 0 0 9px #fff, inset 0 0 0 20px #2a2926; } }
.ad-aceite a { white-space: nowrap; }
.ad-aceite .ad-erro { grid-column: 2; margin-top: 0; }
.ad-form .ad-bt { width: 100%; height: 48px; margin-top: 22px; white-space: normal; text-align: center; line-height: 1.25; }
.ad-feito { display: grid; place-items: center; min-height: 360px; text-align: center; }
.ad-feito[hidden], .ad-form form[hidden] { display: none; }
.ad .ad-feito-t { font-family: var(--serifa); font-weight: 300; font-size: clamp(28px, 2.6vw, 38px); line-height: 1.1; letter-spacing: -0.02em; max-width: 16ch; }
.ad .ad-feito p + p { margin-top: 10px; color: var(--cinza); }
.ad-feito .ad-rio { margin: 0 auto 22px; width: 64px; }

/* ——— as dúvidas ——— */
.ad .ad-faq-t br { display: inline; }
@media (max-width: 1023px) { .ad .ad-faq-t br { display: none; } }

@media (max-width: 960px) {
  .ad-fale { grid-template-columns: minmax(0, 1fr); min-height: 0; }
  .ad-fale-txt { padding-right: 0; }
  .ad .ad-fale h2 { margin-top: 0; }
}
@media (max-width: 520px) { .ad-copia { height: 40px; } .ad-duas { grid-template-columns: minmax(0, 1fr); } .ad-trilha a { min-height: 40px; } .ad-fale .ad-painel { padding: 12px 8px; } }
`

const JS = (F, email) => `
(() => {
  const { $, $$ } = AD
  const OPCOES = ${JSON.stringify(F.subjectOptions)}, ERROS = ${JSON.stringify(F.erros)}, EMAIL = ${JSON.stringify(email)}
  const form = $('#ad-form'), campo = (n) => form.elements[n]
  // a máscara do telefone (a mesma do site)
  campo('phone').addEventListener('input', (e) => { const d = e.target.value.replace(/\\D/g, '').slice(0, 11); e.target.value = d.length <= 2 ? d : d.length <= 7 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) })
  campo('subject').addEventListener('change', (e) => e.target.classList.toggle('ad-vazio', !e.target.value))
  function erro(n, msg) { const el = $('[data-erro="' + n + '"]', form), c = campo(n); el.textContent = msg || ''; el.hidden = !msg; if (msg) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid') }
  function validar() {
    const v = { name: campo('name').value.trim().length < 2 ? ERROS.name : '', email: /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(campo('email').value.trim()) ? '' : ERROS.email, subject: campo('subject').value ? '' : ERROS.subject, message: campo('message').value.trim().length < 10 ? ERROS.message : '', acceptTerms: campo('acceptTerms').checked ? '' : ERROS.acceptTerms }
    Object.entries(v).forEach(([n, m]) => erro(n, m)); const primeiro = Object.keys(v).find((n) => v[n]); if (primeiro) campo(primeiro).focus(); return !primeiro
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault(); if (!validar()) return
    const opt = OPCOES.find((o) => o.value === campo('subject').value)
    const linhas = ['Nome: ' + campo('name').value, 'Email: ' + campo('email').value, campo('phone').value ? 'Telefone: ' + campo('phone').value : '', '', campo('message').value].filter((l) => l !== '')
    location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('[Contato Aportou] ' + (opt ? opt.label : 'Contato')) + '&body=' + encodeURIComponent(linhas.join('\\n'))
    form.hidden = true; $('#ad-feito').hidden = false
  })
  // copiar o e-mail
  $$('[data-copia]').forEach((b) => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.copia) } catch {} const t = b.textContent; b.textContent = 'Copiado'; setTimeout(() => (b.textContent = t), 1600) }))
})();`

export function contact() {
  const info = pagina('app/pages/institucional/contact.vue'), { faqs, channels, SUPPORT_EMAIL } = info.dados
  info.ld.splice(info.ld.length - 1, 0, { '@context': 'https://schema.org', ...JSONLD.faqJsonLd(faqs) })
  const tpl = info.template, F = formulario()
  const lede = limpa(miolo(tpl, '<p class="ctc__lede">'))
  const h2 = limpa(miolo(tpl, '<h2 class="ctc__h2">'))
  const hero = tpl.match(/<LegalHero eyebrow="([^"]+)" title="([^"]+)"/)
  const faqTit = limpa(miolo(tpl, '<template #titulo>')).replace(/<br class="cfq__br">/, '<br>')
  const faqDek = limpa(miolo(tpl, '<template #dek>'))
  const faqRot = tpl.match(/<NuSecaoFaq[^>]*rotulo="([^"]+)"/)[1]
  const IC = { mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>', clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>' }
  const campo = (id, nome, tipo, extra = '') => `<label class="ad-campo"><span>${esc(F.rotulos[id])}</span><input id="${id}" name="${nome}" type="${tipo}" placeholder="${esc(F.dicas[id])}" ${extra}><span class="ad-erro" data-erro="${nome}" hidden></span></label>`
  const html = `${cabeca(info, CSS)}
<body class="ad">
${menu('')}
<main>
<section class="ad-fale ad-borda" id="topo">
  <div class="ad-fale-txt">
    <nav class="ad-trilha ad-mono" aria-label="Trilha"><a href="/">Início</a><span aria-hidden="true">/</span><span>${esc(hero[1])}</span></nav>
    <h1 class="ad-serifa">${esc(hero[2])}</h1>
    <p class="ad-fale-lede">${esc(lede)}</p>
    <h2>${esc(h2)}</h2>
    <ul class="ad-canais">${channels.map((c) => `<li class="ad-canal"><span class="ad-canal-ic">${IC[c.icon]}</span><span><small>${esc(c.label)}</small>${c.href ? `<a class="ad-canal-v" href="${esc(c.href)}">${esc(c.value.split('@')[0])}@<wbr>${esc(c.value.split('@')[1])}</a>` : `<b>${esc(c.value)}</b>`}</span>${c.href ? `<button type="button" class="ad-copia" data-copia="${esc(c.value)}">Copiar</button>` : '<span></span>'}</li>`).join('')}</ul>
  </div>
  <div class="ad-painel">
    <canvas class="ad-faixas" aria-hidden="true"></canvas>
    <div class="ad-cartao ad-form">
      <form id="ad-form" novalidate>
        <p class="ad-form-t">Escreva para a gente</p>
        <div class="ad-duas">${campo('ctf-name', 'name', 'text', 'autocomplete="name"')}${campo('ctf-email', 'email', 'email', 'autocomplete="email"')}</div>
        <div class="ad-duas">${campo('ctf-phone', 'phone', 'tel', 'inputmode="numeric" autocomplete="tel"')}
        <label class="ad-campo"><span>${esc(F.rotulos['ctf-subject'])}</span><select id="ctf-subject" name="subject" class="ad-vazio"><option value="" disabled selected>${esc(F.vazio)}</option>${F.subjectOptions.map((o) => `<option value="${o.value}">${esc(o.label)}</option>`).join('')}</select><span class="ad-erro" data-erro="subject" hidden></span></label></div>
        <label class="ad-campo"><span>${esc(F.rotulos['ctf-message'])}</span><textarea id="ctf-message" name="message" rows="4" placeholder="${esc(F.dicas['ctf-message'])}"></textarea><span class="ad-erro" data-erro="message" hidden></span></label>
        <div class="ad-aceite"><input type="checkbox" id="ctf-aceite" name="acceptTerms"><label for="ctf-aceite"><span>${F.aceite}</span></label><span class="ad-erro" data-erro="acceptTerms" hidden></span></div>
        <button type="submit" class="ad-bt ad-bt--tinta">${esc(F.enviar)}</button>
      </form>
      <div class="ad-feito" id="ad-feito" role="status" hidden><div><span class="ad-rio" aria-hidden="true"></span><p class="ad-feito-t">${esc(F.feito[0])}</p><p>${esc(F.feito[1])}</p></div></div>
    </div>
  </div>
</section>
<section class="ad-cap ad-cap--painel ad-borda" id="duvidas">
  <div class="ad-cap-grade">
    <p class="ad-mono ad-cap-rotulo">${esc(faqRot)}</p>
    <div class="ad-col">
      <h2 class="ad-serifa ad-h2 ad-faq-t">${faqTit}</h2>
      <p class="ad-dek">${esc(faqDek)}</p>
      <div style="margin-top:28px">${faqs.map((f, i) => `<details class="ad-san" name="ad-faq"${i === 0 ? ' open' : ''}><summary><div>${esc(f.q)}</div></summary><div class="ad-san-corpo"><p>${esc(f.a)}</p></div></details>`).join('')}</div>
    </div>
  </div>
</section>
</main>
${fecho({ titulo: 'Durma sabendo como a sua carteira está', texto: 'Junte os seus bancos hoje. A Aportou acompanha a partir de amanhã cedo.', botao: { rotulo: 'Conectar minha carteira', href: '/assinar?quiz=1&amp;de=institucional' }, curto: true })}
${rodapeScripts(JS(F, SUPPORT_EMAIL))}`
  return { html, info, conta: { h1: 1, h2: 2, h3: 0 } }
}
