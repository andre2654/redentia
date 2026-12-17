import html as H

CSS = '''
/* a abertura: papel e número. O quanto guardar por mês, enorme em tinta, e ao lado a meta como um copo que enche:
   embaixo o que sai do bolso, em cima o que os juros fazem, um risco por ano, e o fio de luz da meta no alto */
.qi-palco { display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 34%); align-items: center; gap: 32px; padding: 96px clamp(24px, 5vw, 80px) 40px; }
.ad .qi-h1 { max-width: 24ch; font-size: clamp(20px, min(2vw, 3.2vh), 30px); line-height: 1.15; letter-spacing: -0.01em; font-weight: 400; color: var(--cinza); }
.ad .qi-numero { display: flex; align-items: flex-start; gap: .06em; margin-top: clamp(6px, 1.6vh, 22px); font-size: clamp(72px, min(11vw, 22vh), 200px); line-height: .9; letter-spacing: -0.045em; white-space: nowrap; }
.qi-numero small { margin-top: .16em; font-size: .28em; letter-spacing: -0.01em; color: var(--cinza); }
.ad .qi-numero small.qi-suf { align-self: flex-end; margin: 0 0 .12em .06em; font-size: .22em; }
.qi-numero small[hidden] { display: none; }
.ad .qi-linha { display: flex; flex-wrap: wrap; margin-top: clamp(8px, 1.6vh, 20px); font-size: clamp(14px, min(1.3vw, 2.1vh), 19px); color: var(--cinza); }
.qi-linha b { font-weight: 500; color: var(--tinta); }
.ad .qi-linha span + span::before { content: '·'; margin: 0 12px; color: var(--claro); }
.qi-escolha { display: grid; grid-template-columns: auto auto; align-items: center; justify-content: start; justify-items: start; gap: 10px 14px; margin-top: clamp(20px, 4.4vh, 48px); }
.ad .qi-meta { position: relative; height: min(66vh, 620px); min-height: 360px; margin: 0; display: grid; grid-template-columns: clamp(110px, 9vw, 150px) minmax(0, 1fr); grid-template-rows: 1fr auto; column-gap: 18px; }
.qi-copo { position: relative; grid-row: 1; border-radius: 12px; background: rgba(14,13,11,.05); box-shadow: inset 0 0 0 1px rgba(14,13,11,.06); }
.qi-copo > i { position: absolute; left: 0; right: 0; transition: height .9s cubic-bezier(.2,.8,.2,1), bottom .9s cubic-bezier(.2,.8,.2,1), opacity .3s; }
.qi-b { bottom: 0; border-radius: 0 0 12px 12px; background: var(--tinta); }
.qi-j { border-radius: 10px 10px 0 0; background: linear-gradient(0deg, #2f63e8, #8fb0fb 60%, #ffd2a8); }
.qi-anos { position: absolute; inset: 0; pointer-events: none; }
.qi-anos i { position: absolute; left: 0; right: 0; height: 1px; background: rgba(255,255,255,.55); transition: bottom .9s cubic-bezier(.2,.8,.2,1); }
.qi-fio { position: absolute; left: -10px; right: -18px; height: 0; border-top: 1.5px solid transparent; border-image: linear-gradient(90deg, #4a82f8, #ffd2a8) 1; transition: bottom .9s cubic-bezier(.2,.8,.2,1); }
.qi-fio::after { content: ''; position: absolute; right: -4px; top: -5px; width: 8px; height: 8px; border-radius: 50%; background: #ffd2a8; box-shadow: 0 0 14px 3px rgba(255,210,168,.8); }
.ad .qi-fio span { position: absolute; right: 0; bottom: 6px; white-space: nowrap; font-size: 13px; font-weight: 500; transform: translateX(calc(100% + 10px)) translateY(50%); }
.qi-rot { position: absolute; left: calc(100% + 18px); transform: translateY(-50%); display: flex; flex-direction: column; transition: top .9s cubic-bezier(.2,.8,.2,1), opacity .3s; }
.qi-rot b { font-family: var(--serifa); font-weight: 300; font-size: clamp(22px, 2vw, 30px); letter-spacing: -0.02em; line-height: 1.05; }
.qi-rot span { font-size: 13px; color: var(--cinza); }
.ad .qi-leg { grid-column: 1 / -1; margin-top: 14px; max-width: 46ch; line-height: 1.5; }
@media (hover: hover) and (pointer: fine) {
  .qi-meta:has(.qi-rot--j:hover) .qi-b, .qi-meta:has(.qi-j:hover) .qi-b, .qi-meta:has(.qi-j:hover) .qi-rot--b, .qi-meta:has(.qi-rot--j:hover) .qi-rot--b { opacity: .35; }
  .qi-meta:has(.qi-rot--b:hover) .qi-j, .qi-meta:has(.qi-b:hover) .qi-j, .qi-meta:has(.qi-b:hover) .qi-rot--j, .qi-meta:has(.qi-rot--b:hover) .qi-rot--j { opacity: .35; }
}
@media (min-width: 861px) and (max-height: 700px) { .ad .qi-meta { height: 64vh; min-height: 330px; } .ad .qi-leg { display: none; } }
@media (max-width: 1100px) { .qi-palco { grid-template-columns: minmax(0, 1fr) minmax(250px, 36%); } }
@media (max-width: 860px) {
  .qi-palco { display: flex; flex-direction: column; align-items: stretch; gap: 0; padding: 92px 14px 16px; }
  .ad .qi-h1 { font-size: 17px; }
  .ad .qi-numero { margin-top: 12px; font-size: clamp(64px, 20vw, 130px); }
  .ad .qi-linha { flex-direction: column; gap: 2px; font-size: 14px; }
  .ad .qi-linha span + span::before { content: none; }
  .qi-escolha { grid-template-columns: minmax(0, 1fr); justify-items: stretch; margin-top: 22px; }
  .ad .qi-meta { height: 260px; min-height: 0; margin-top: 30px; grid-template-columns: 96px minmax(0, 1fr); }
  .ad .qi-leg { font-size: 10px; }
}
@media (max-width: 860px) and (max-height: 520px) { .qi-palco { padding-top: 72px; } .qi-escolha { grid-template-columns: auto auto auto auto; } .ad .qi-numero { font-size: clamp(56px, 20vh, 100px); } .ad .qi-linha { flex-direction: row; gap: 0 14px; } }
.ad .qi-ese { margin-top: 22px; }
.ad .qi-ese > p { color: var(--cinza); }
.ad .qi-ese .ad-cn { margin-top: 10px; }
'''

TOPO = '''<section class="ad-pt" id="topo">
  <div class="ab-palco ab-palco--papel qi-palco">
    <div class="qi-texto">
      {trilha}
      <h1 class="ad-serifa qi-h1">{h1}</h1>
      <p class="ad-serifa qi-numero" aria-live="polite"><small>R$</small><span id="pt-valor">1.780</span><small class="qi-suf" id="pt-suf">/mês</small></p>
      <p class="qi-linha"><span id="pt-l1">Você precisa guardar isso por mês</span><span id="pt-l2"><b>47%</b> da meta vem dos juros</span></p>
      <div class="qi-escolha">
        <p class="ab-pergunta">Para juntar</p>
        <div class="ab-troca" role="group" aria-label="A meta"><button type="button" data-g="meta" data-v="100000" aria-pressed="false">R$ 100 mil</button><button type="button" data-g="meta" data-v="500000" aria-pressed="true">R$ 500 mil</button><button type="button" data-g="meta" data-v="1000000" aria-pressed="false">R$ 1 milhão</button></div>
        <p class="ab-pergunta">em</p>
        <div class="ab-troca" role="group" aria-label="O prazo"><button type="button" data-g="anos" data-v="5" aria-pressed="false">5 anos</button><button type="button" data-g="anos" data-v="10" aria-pressed="true">10 anos</button><button type="button" data-g="anos" data-v="20" aria-pressed="false">20 anos</button></div>
      </div>
    </div>
    <figure class="qi-meta" id="qi-meta" role="img" aria-label="O caminho até a meta">
      <div class="qi-copo" id="qi-copo">
        <i class="qi-j" id="qi-j"></i><i class="qi-b" id="qi-b"></i>
        <div class="qi-anos" id="qi-anos"></div>
        <div class="qi-fio" id="qi-fio"><span id="qi-fio-t">Meta R$ 500 mil</span></div>
          <p class="qi-rot qi-rot--j" id="qi-rot-j"><b>R$ 286 mil</b><span>os juros fazem</span></p>
        <p class="qi-rot qi-rot--b" id="qi-rot-b"><b>R$ 264 mil</b><span>do seu bolso</span></p>
      </div>
      <figcaption class="ad-mono ab-legenda qi-leg">Cada risco é um ano: os juros aceleram perto da meta. Taxa de 10% ao ano, o exemplo da calculadora</figcaption>
    </figure>
  </div>

  <div class="ad-pt-base">
    <canvas class="ad-faixas" aria-hidden="true"></canvas>
    <section id="aporte" class="ad-pt-cartao" aria-labelledby="qi-t">
      <h2 class="ad-serifa ad-pt-cartao-t" id="qi-t">{calc_h2}</h2>
      <p class="ad-pt-cartao-d">{apoio}</p>
      <dl class="ad-cn" style="--cols: 4">
        <div><dt>Guardar por mês</dt><dd class="ad-cn-forte" id="c-pmt">R$ 1.780</dd></div>
        <div><dt>Do seu bolso</dt><dd id="c-bolso">R$ 263.614</dd></div>
        <div><dt>Os juros fazem</dt><dd id="c-juros">R$ 236.386</dd></div>
        <div><dt>A meta</dt><dd id="c-meta">R$ 500.000</dd><small id="c-meta-d">em 10 anos, a 10% a.a.</small></div>
      </dl>
      <div class="ad-reparte" aria-hidden="true"><i id="r-bolso" style="width: 53%"></i><i id="r-juros" style="width: 47%"></i></div>
      <p class="ad-reparte-leg"><span id="r-bolso-t">Do seu bolso, 53%</span><span id="r-juros-t">Juros, 47%</span></p>
      <p class="ad-pt-explica" id="c-explica"></p>
      <details class="ad-pt-meus" id="meus"><summary>Usar os meus números</summary>
        <div class="ad-campos" style="--cols: 4">
          <label><span class="ad-campo-r">Quero juntar (R$)</span><input type="text" id="f-goal" inputmode="decimal" autocomplete="off" value="500.000"></label>
          <label><span class="ad-campo-r">Em quantos anos</span><input type="text" id="f-years" inputmode="numeric" autocomplete="off" value="10"><span class="ad-campo-dica">De 1 a 50 anos.</span></label>
          <label><span class="ad-campo-r">Hoje já tenho (R$)</span><input type="text" id="f-wealth" inputmode="decimal" autocomplete="off" value="50.000"></label>
          <label><span class="ad-campo-r">Rendendo (% ao ano)</span><input type="text" id="f-rate" inputmode="decimal" autocomplete="off" value="10"><span class="ad-campo-dica">A taxa é a que você informa: é uma hipótese, não uma previsão.</span></label>
        </div>
      </details>
      <div class="qi-ese" id="ese"><p class="ad-mono">E se…</p>
        <dl class="ad-cn" style="--cols: 3">
          <div><dt id="e1-t">Guardar 20% a mais</dt><dd id="e1">R$ 580.000</dd><small>chega a isso no prazo</small></div>
          <div><dt id="e2-t">Guardar 20% a menos</dt><dd id="e2">R$ 420.000</dd><small>chega a isso no prazo</small></div>
          <div><dt id="e3-t">Ter 2 anos a mais</dt><dd id="e3">R$ 1.300</dd><small>por mês, para a mesma meta</small></div>
        </dl>
      </div>
      <div class="ad-pt-pe"><p>Juros compostos todo mês, com a taxa anual dividida por 12, como a calculadora do site. É uma projeção, não uma promessa. Revise a conta todo ano e ajuste quando a vida mudar.</p><button type="button" id="c-link">Copiar o link desta conta</button></div>
    </section>
  </div>
</section>
'''

VIVA = '''<figure class="ad-viva" aria-live="polite">
  <figcaption><span class="ad-mono">A fórmula com a conta de cima</span><span>PMT = [VF − VP × (1 + i)ⁿ] ÷ [((1 + i)ⁿ − 1) ÷ i]</span></figcaption>
  <div class="ad-viva-linha"><span>VF, a meta</span><b id="v-vf">R$ 500.000</b></div>
  <div class="ad-viva-linha"><span>VP, o que você já tem</span><b id="v-vp">R$ 50.000</b></div>
  <div class="ad-viva-linha"><span>i, a taxa do mês (10% ÷ 12)</span><b id="v-i">0,8333%</b></div>
  <div class="ad-viva-linha"><span>n, os meses</span><b id="v-n">120</b></div>
  <div class="ad-viva-linha"><span>VP × (1 + i)ⁿ, o que já tem vira</span><b id="v-a">R$ 135.352</b></div>
  <div class="ad-viva-linha ad-viva-linha--total"><span>PMT, por mês</span><b id="v-m">R$ 1.780</b></div>
  <p class="ad-mono ad-viva-pe">Com os números da conta de cima</p>
</figure>'''


def gerar(d, G):
    B = d['blocos']
    topo = TOPO.format(trilha=G['trilha'](d), h1=d['h1'], calc_h2=H.escape(d['calc']['h2']), apoio=H.escape(d['apoio']))
    banda = G['banda'](B[0]['h2'], 'Com uma conta na Aportou, você guarda as suas contas, conecta a carteira e vê tudo com os seus números de verdade, testado em 2.000 cenários.', 'Conectar minha carteira', '/assinar?quiz=1&amp;de=quanto-investir', ('Ver mais calculadoras', '/calculadoras'))
    caps = [
        ('cap-metas', 'Por meta', 'As metas mais buscadas, já preenchidas', False, G['visivel'](B[1], mais=False)),
        ('cap-entender', 'Entender', 'A fórmula, a reserva, onde investir e a tabela por prazo', True,
         G['sanfona'](B[2], True) + VIVA + ''.join(G['sanfona'](b) for b in B[3:11])),
        ('cap-planejar', 'Planejar', 'Cada tipo de meta, a parte da renda e a idade', False, ''.join(G['sanfona'](b, i == 0) for i, b in enumerate(B[11:15]))),
        ('cap-duvidas', 'Tirar dúvidas', f'As {len(B[15]["itens"])} perguntas e as dicas', True, G['faq'](B[15], 8) + '<div class="ad-respiro"></div>' + G['sanfona'](B[16])),
        ('cap-alem', 'Ir além', 'Rankings e outras calculadoras', False, G['visivel'](B[17], mais=False) + G['visivel'](B[18]) + G['veja'](B[19]) + G['fonte'](B[21])),
    ]
    corpo = topo + banda + G['biblioteca'](caps) + '</main>\n' + G['fecho'](B[20]['h2'], H.escape(B[20]['texto']), 'Criar conta', '/assinar?quiz=1&amp;de=quanto-investir', ('Ver mais calculadoras', '/calculadoras'))
    js = open(__file__.replace('.py', '.js'), encoding='utf-8').read()
    G['montar']('quanto-investir', d, CSS, corpo, js, [('Calculadora', '#aporte'), ('Como calcular', '#cap-entender'), ('Perguntas', '#cap-duvidas')])
