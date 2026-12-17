// as peças de comportamento do funil e da conta: os bancos, os formatos, as seis casas do código e os
// logos de entrada. Tudo de exemplo: nenhuma chamada de rede, nenhum dado sai da página.
window.Funil = (() => {
  const { $, $$, reduz } = window.Aportou;
  const espera = (ms) => new Promise((r) => setTimeout(r, reduz ? Math.min(ms, 60) : ms));
  // os bancos do quiz, na ordem do esboço; "a XP", "a Rico", o resto "o"
  const BANCOS = [
    ['xp', 'XP', 'a'], ['itau', 'Itaú', 'o'], ['nubank', 'Nubank', 'o'], ['bradesco', 'Bradesco', 'o'], ['bb', 'BB', 'o'],
    ['santander', 'Santander', 'o'], ['inter', 'Inter', 'o'], ['btg', 'BTG', 'o'], ['c6', 'C6', 'o'], ['rico', 'Rico', 'a'],
  ].map(([slug, nome, art]) => ({ slug, nome, art }));
  const banco = (slug) => BANCOS.find((b) => b.slug === slug);
  const logo = (slug) => `../comum/logos/${slug}.svg`;
  const comArtigo = (slug) => { const b = banco(slug); return b ? `${b.art} ${b.nome}` : 'o seu banco'; };
  const lista = (nomes) => nomes.length <= 1 ? (nomes[0] || '') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
  const brl = (v) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // os formatos (os mesmos de utils/assinatura do site)
  function cpfValido(cpf) {
    const d = cpf.replace(/\D/g, ''); if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    const dv = (n) => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
    return dv(9) === +d[9] && dv(10) === +d[10];
  }
  function formatarCpf(v) { const d = v.replace(/\D/g, '').slice(0, 11); if (d.length <= 3) return d; if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`; if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`; return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`; }
  function formatarCelular(v) { let d = v.replace(/\D/g, ''); if (d.startsWith('55') && d.length > 11) d = d.slice(2); d = d.slice(0, 11); if (!d.length) return ''; if (d.length <= 2) return `(${d}`; if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`; return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`; }
  const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

  // o botão espera: o rótulo troca e três pontos pulam
  function ocupar(bt, rotulo) { bt.dataset.rotulo = bt.dataset.rotulo || bt.innerHTML; bt.classList.add('fn-ocupado'); bt.setAttribute('aria-busy', 'true'); bt.innerHTML = `${esc(rotulo)}<span class="fn-pontos" aria-hidden="true"><i></i><i></i><i></i></span>`; }
  function soltar(bt) { if (bt.dataset.rotulo) bt.innerHTML = bt.dataset.rotulo; delete bt.dataset.rotulo; bt.classList.remove('fn-ocupado'); bt.removeAttribute('aria-busy'); }

  // as seis casas: digitar avança, apagar volta, colar preenche; o sexto número chama `pronto`
  function casas(raiz, pronto) {
    raiz.innerHTML = Array.from({ length: 6 }, (_, i) => `<input inputmode="numeric" autocomplete="${i ? 'off' : 'one-time-code'}" maxlength="1" aria-label="Número ${i + 1} de 6">`).join('');
    const ins = $$('input', raiz);
    const valor = () => ins.map((i) => i.value).join('');
    const confere = () => { const v = valor(); if (v.length === 6 && /^\d{6}$/.test(v)) pronto(v); };
    ins.forEach((inp, k) => {
      inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(-1); raiz.classList.remove('fn-errado'); if (inp.value && ins[k + 1]) ins[k + 1].focus(); confere(); });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !inp.value && ins[k - 1]) { ins[k - 1].focus(); ins[k - 1].value = ''; } if (e.key === 'ArrowLeft' && ins[k - 1]) ins[k - 1].focus(); if (e.key === 'ArrowRight' && ins[k + 1]) ins[k + 1].focus(); });
      inp.addEventListener('paste', (e) => { const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (!t) return; e.preventDefault(); ins.forEach((x, i) => { x.value = t[i] || ''; }); (ins[Math.min(t.length, 5)]).focus(); confere(); });
    });
    return { focar: () => ins[0].focus({ preventScroll: true }), limpar: () => { ins.forEach((i) => { i.value = ''; }); ins[0].focus(); }, errado: () => { raiz.classList.remove('fn-errado'); void raiz.offsetWidth; raiz.classList.add('fn-errado'); }, conferindo: (s) => { raiz.classList.toggle('fn-conferindo', s); ins.forEach((i) => { i.readOnly = s; }); } };
  }

  const GOOGLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6H1.4a12 12 0 0 0 0 10.9l4-3.1Z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"/></svg>';
  const APPLE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M16.4 12.7c0-2.6 2.1-3.8 2.2-3.9a4.8 4.8 0 0 0-3.8-2c-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9a5 5 0 0 0-4.2 2.6c-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5a10.6 10.6 0 0 0 1.4-2.9 4.5 4.5 0 0 1-2.6-4.1ZM13.9 5.1a4.4 4.4 0 0 0 1-3.2 4.6 4.6 0 0 0-3 1.5 4.2 4.2 0 0 0-1 3.1c1.2.1 2.3-.5 3-1.4Z"/></svg>';
  const CADEADO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const BAND = '<svg viewBox="404 -12 74 60" aria-hidden="true"><path d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z"/></svg>';

  // um passeio de semente fixa: o mesmo código dá sempre a mesma linha (ilustração)
  function semente(s) { let x = 0; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }

  return { BANCOS, banco, logo, comArtigo, lista, brl, esc, espera, cpfValido, formatarCpf, formatarCelular, emailValido, ocupar, soltar, casas, GOOGLE, APPLE, CADEADO, BAND, semente };
})();
