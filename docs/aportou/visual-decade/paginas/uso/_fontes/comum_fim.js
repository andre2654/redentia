  // ——— cada parte toca ao chegar ———
  const visto = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; visto.unobserve(e.target); e.target.classList.add('us-chegou'); e.target.dispatchEvent(new Event('us-chegou')); }), { threshold: 0.2 });
  $$('[data-chega]').forEach((s) => visto.observe(s));
  $$('[data-serra]').forEach(serrinha);

  // ——— o relógio da página: avança pelo relógio, não pelo quadro, para não parar em segundo plano ———
  const t0 = performance.now();
  function quadroAQuadro(agora) { const s = (agora - t0) / 1000; pintarFaixas(s); for (const c of ceus) if (c.vivo) c.pinta(s); aoQuadro.forEach((f) => f(s)); if (!reduz) requestAnimationFrame(quadroAQuadro); }
  requestAnimationFrame(quadroAQuadro);
  function medir() { medirFaixas(); pintarFaixas((performance.now() - t0) / 1000); ceus.forEach((c) => { c.mede(); c.pinta((performance.now() - t0) / 1000); }); aoMedir.forEach((f) => f()); }
  addEventListener('resize', medir); (document.fonts ? document.fonts.ready : Promise.resolve()).then(medir); medir();
