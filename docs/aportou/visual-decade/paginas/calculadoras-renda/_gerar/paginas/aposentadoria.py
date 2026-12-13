import html as H

CSS = '''
/* a abertura: a conversa. A pergunta da página é a mensagem da pessoa, com as escolhas dentro dela; a Aportou
   responde com o número. É a noite azul da conversa do produto, sem moldura de celular */
.ap-palco { display: grid; place-items: center; padding: 88px clamp(14px, 4vw, 48px) 32px; background: radial-gradient(80% 70% at 50% 0%, #1c3cb0 0%, #0f2370 34%, #081030 66%, #04060f 100%); }
.ap-conversa { position: relative; z-index: 1; width: min(100%, 780px); display: flex; flex-direction: column; gap: clamp(14px, 2.6vh, 26px); }
.ad .ap-h1 { text-align: center; font-size: clamp(18px, min(1.9vw, 3vh), 28px); line-height: 1.15; letter-spacing: -0.01em; font-weight: 400; color: rgba(255,255,255,.7); }
.ap-eu { align-self: flex-end; max-width: min(100%, 600px); display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 16px 18px; border-radius: 20px 20px 6px 20px; background: #fff; color: var(--tinta); box-shadow: 0 30px 60px -30px rgba(0,0,0,.6); animation: ad-sobe .6s cubic-bezier(.2,.8,.2,1) both; }
.ad .ap-eu-t { font-size: clamp(16px, 1.4vw, 19px); line-height: 1.35; }
.ap-eu-t span { font-weight: 500; }
.ap-eu .ab-troca button { height: 40px; }
.ap-ela { display: flex; align-items: flex-end; gap: 12px; max-width: min(100%, 680px); }
.ap-avatar { flex: none; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: linear-gradient(160deg, #4a82f8, #1d4ed8); box-shadow: 0 8px 20px -8px rgba(74,130,248,.8); }
.ap-avatar svg { width: 20px; height: auto; }
.ap-balao { position: relative; padding: 18px 22px 16px; border-radius: 20px 20px 20px 6px; background: linear-gradient(160deg, rgba(255,255,255,.12), rgba(255,255,255,.06)); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); box-shadow: inset 0 0 0 1px rgba(255,255,255,.16); color: #fff; }
.ad .ap-diz { font-size: clamp(15px, 1.3vw, 18px); color: rgba(255,255,255,.78); }
.ad .ap-numero { display: flex; align-items: flex-start; gap: .06em; margin-top: 4px; font-size: clamp(52px, min(8.4vw, 12.5vh), 132px); line-height: .95; letter-spacing: -0.045em; white-space: nowrap; }
.ap-numero small { margin-top: .16em; font-size: .3em; letter-spacing: -0.01em; color: rgba(255,255,255,.7); }
.ad .ap-linha { margin-top: 10px; max-width: 54ch; font-size: clamp(14px, 1.2vw, 17px); line-height: 1.5; color: rgba(255,255,255,.84); }
.ap-linha b, #ap-veredito { font-weight: 500; color: #fff; }
.ap-linha > span { display: block; }
.ad .ap-pe { margin-top: 12px; line-height: 1.5; color: rgba(255,255,255,.62); }
.ap-pensa { position: absolute; left: 22px; top: 22px; display: flex; gap: 5px; opacity: 0; transition: opacity .2s; }
.ap-pensa i { width: 7px; height: 7px; border-radius: 50%; background: rgba(255,255,255,.8); animation: ap-pisca 1s infinite; }
.ap-pensa i:nth-child(2) { animation-delay: .15s; } .ap-pensa i:nth-child(3) { animation-delay: .3s; }
@keyframes ap-pisca { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }
.ap-resposta { transition: opacity .35s, filter .35s; }
.ap-ela[data-pensa] .ap-pensa { opacity: 1; }
.ap-ela[data-pensa] .ap-resposta { opacity: 0; filter: blur(6px); }
@media (min-width: 861px) and (max-height: 700px) { .ap-palco { padding-top: 76px; } .ad .ap-pe { display: none; } .ap-conversa { gap: 12px; } }
@media (max-width: 860px) {
  .ap-palco { place-items: start stretch; padding: 92px 12px 16px; }
  .ad .ap-h1 { font-size: 17px; }
  .ap-eu { max-width: 100%; }
  .ap-eu .ab-troca { width: 100%; }
  .ap-avatar { display: none; }
  .ap-balao { padding: 16px 16px 14px; }
  .ad .ap-numero { font-size: clamp(44px, 14vw, 90px); }
  .ad .ap-pe { font-size: 10px; }
}
@media (max-width: 860px) and (max-height: 520px) { .ap-palco { padding-top: 72px; } .ap-eu .ab-troca { width: auto; } }
.ad .ap-ese { margin-top: 22px; }
.ad .ap-ese > p { color: var(--cinza); }
.ad .ap-ese .ad-cn { margin-top: 10px; }
.ad .ap-premissas { margin-top: 6px; padding-top: 16px; border-top: 1px dashed var(--fio); }
.ad .ap-premissas > p { margin-bottom: 12px; color: var(--cinza); }
@media (max-width: 860px) { .ad .ap-ese .ad-cn > div:nth-child(n+3) { border-bottom: 0; } }
'''

TOPO = '''<section class="ad-pt" id="topo">
  <div class="ab-palco ab-palco--noite ap-palco"><span class="ad-grao"></span>
    <div class="ap-conversa">
      {trilha}
      <h1 class="ad-serifa ap-h1">{h1}</h1>
      <div class="ap-eu">
        <p class="ap-eu-t">Tenho <span id="ap-idade">35</span> anos e guardo <span id="ap-guardo">R$ 2.000</span> por mês. Quero viver com</p>
        <div class="ab-troca" role="group" aria-label="A renda por mês"><button type="button" data-g="renda" data-v="3000" aria-pressed="false">R$ 3 mil</button><button type="button" data-g="renda" data-v="5000" aria-pressed="true">R$ 5 mil</button><button type="button" data-g="renda" data-v="10000" aria-pressed="false">R$ 10 mil</button></div>
        <p class="ap-eu-t">por mês, a partir dos</p>
        <div class="ab-troca" role="group" aria-label="A idade de parar"><button type="button" data-g="idade" data-v="55" aria-pressed="false">55</button><button type="button" data-g="idade" data-v="60" aria-pressed="true">60</button><button type="button" data-g="idade" data-v="65" aria-pressed="false">65</button></div>
        <p class="ap-eu-t">Quanto preciso ter?</p>
      </div>
      <div class="ap-ela" id="ap-ela">
        <span class="ap-avatar" aria-hidden="true"><svg viewBox="404 -12 72 60"><path fill="#fff" d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z"/></svg></span>
        <div class="ap-balao">
          <span class="ap-pensa" aria-hidden="true"><i></i><i></i><i></i></span>
          <div class="ap-resposta" aria-live="polite">
            <p class="ap-diz">Você precisa ter</p>
            <p class="ad-serifa ap-numero"><small>R$</small><span id="pt-valor">2.713.765</span></p>
            <p class="ap-linha"><span id="pt-l1">Para tirar R$ 13.569 por mês aos 60</span><span id="pt-l2">Guardando R$ 2.000, você terá <b>R$ 3.256.514</b></span><span id="ap-veredito">Sobram R$ 542.749</span></p>
            <p class="ad-mono ap-pe" id="ap-pe">É uma conta, com 10% ao ano e inflação de 4%, não uma recomendação</p>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="ad-pt-base">
    <canvas class="ad-faixas" aria-hidden="true"></canvas>
    <section id="aposentadoria" class="ad-pt-cartao" aria-labelledby="ap-t">
      <h2 class="ad-serifa ad-pt-cartao-t" id="ap-t">{calc_h2}</h2>
      <p class="ad-pt-cartao-d">{apoio}</p>
      <dl class="ad-cn" style="--cols: 4">
        <div><dt>Você precisa ter</dt><dd class="ad-cn-forte" id="c-prec">R$ 2.713.765</dd></div>
        <div><dt id="c-terah">Aos 60 anos, você terá</dt><dd id="c-tera">R$ 3.256.514</dd></div>
        <div><dt id="c-sobrat">Acima do que precisa</dt><dd id="c-sobra">R$ 542.749</dd></div>
        <div><dt>Você investe até lá</dt><dd id="c-inv">R$ 650.000</dd></div>
      </dl>
      <p class="ad-pt-explica" id="c-explica"></p>
      <details class="ad-pt-meus" id="meus"><summary>Usar os meus números</summary>
        <div class="ad-campos" style="--cols: 4">
          <label><span class="ad-campo-r">Tenho (anos)</span><input type="text" id="f-age" inputmode="numeric" autocomplete="off" value="35"></label>
          <label><span class="ad-campo-r">Quero parar aos</span><input type="text" id="f-retire" inputmode="numeric" autocomplete="off" value="60"></label>
          <label><span class="ad-campo-r">Viver com (R$ por mês)</span><input type="text" id="f-income" inputmode="decimal" autocomplete="off" value="5.000"><span class="ad-campo-dica">Em reais de hoje; a conta corrige pela inflação.</span></label>
          <label><span class="ad-campo-r">Hoje guardo (R$ por mês)</span><input type="text" id="f-monthly" inputmode="decimal" autocomplete="off" value="2.000"></label>
        </div>
        <div class="ap-premissas"><p class="ad-mono">As premissas, já preenchidas</p>
        <div class="ad-campos" style="--cols: 3">
          <label><span class="ad-campo-r">Patrimônio de hoje (R$)</span><input type="text" id="f-wealth" inputmode="decimal" autocomplete="off" value="50.000"></label>
          <label><span class="ad-campo-r">Retorno até parar (% a.a.)</span><input type="text" id="f-rate" inputmode="decimal" autocomplete="off" value="10"></label>
          <label><span class="ad-campo-r">Retorno depois, a taxa de saque (% a.a.)</span><input type="text" id="f-withdrawal" inputmode="decimal" autocomplete="off" value="6"></label>
          <label><span class="ad-campo-r">Inflação (% a.a.)</span><input type="text" id="f-inflation" inputmode="decimal" autocomplete="off" value="4"></label>
          <label><span class="ad-campo-r">INSS (R$ por mês)</span><input type="text" id="f-inss" inputmode="decimal" autocomplete="off" value="0"></label>
          <label><span class="ad-campo-r">Vida até (anos)</span><input type="text" id="f-life" inputmode="numeric" autocomplete="off" value="85"></label>
        </div></div>
      </details>
      <div class="ap-ese" id="ese"><p class="ad-mono">E se…</p>
        <dl class="ad-cn" style="--cols: 4">
          <div><dt id="e1-t">Parar aos 63</dt><dd id="e1">R$ 4,47 mi</dd><small>o que você terá</small></div>
          <div><dt id="e2-t">Guardar R$ 2.400 por mês</dt><dd id="e2">R$ 3,79 mi</dd><small>o que você terá</small></div>
          <div><dt id="e3-t">Viver com R$ 4.000 por mês</dt><dd id="e3">R$ 800 mil</dd><small>o que precisa ter</small></div>
          <div><dt>Sacar 4% ao ano</dt><dd id="e4">R$ 10.855</dd><small>por mês</small></div>
        </dl>
      </div>
      <div class="ad-pt-pe"><p>É uma projeção, não uma promessa. Revise a conta todo ano e ajuste quando a vida mudar.</p><button type="button" id="c-link">Copiar o link desta conta</button></div>
    </section>
  </div>
</section>
'''

VIVA = '''<figure class="ad-viva" aria-live="polite">
  <figcaption><span class="ad-mono">A conta com a renda de cima</span><span>Patrimônio = renda × 12 ÷ taxa de saque</span></figcaption>
  <div class="ad-viva-linha"><span>Renda por mês, em reais de hoje</span><b id="v-r">R$ 5.000</b></div>
  <div class="ad-viva-linha"><span>Por ano (× 12)</span><b id="v-a">R$ 60.000</b></div>
  <div class="ad-viva-linha"><span>Sacando 6% ao ano (÷ 0,06)</span><b id="v-6">R$ 1.000.000</b></div>
  <div class="ad-viva-linha ad-viva-linha--total"><span>Pela regra dos 4% (÷ 0,04)</span><b id="v-4">R$ 1.500.000</b></div>
  <p class="ad-mono ad-viva-pe">Sem INSS e sem a inflação até lá, como a tabela abaixo</p>
</figure>'''


def gerar(d, G):
    B = d['blocos']
    topo = TOPO.format(trilha=G['trilha'](d), h1=d['h1'], calc_h2=H.escape(d['calc']['h2']), apoio=H.escape(d['apoio']))
    banda = G['banda'](B[0]['h2'], 'Com uma conta na Aportou, você guarda as suas contas, conecta a carteira e vê tudo com os seus números de verdade, testado em 2.000 cenários.', 'Conectar minha carteira', '/assinar?quiz=1&amp;de=aposentadoria', ('Ver mais calculadoras', '/calculadoras'))
    caps = [
        ('cap-renda', 'Viver de renda', 'Quanto ter para cada renda, pela regra dos 4%', False, G['visivel']({**B[1], 'html': B[1]['html'].replace('</p>', '</p>' + VIVA, 1)}, mais=False)),
        ('cap-cenarios', 'Por cenário', 'As contas prontas mais buscadas', True, G['visivel'](B[2], mais=False)),
        ('cap-entender', 'Entender', 'O planejamento, a regra dos 4% e o FIRE', False, G['sanfona'](B[3], True) + ''.join(G['sanfona'](b) for b in B[4:11])),
        ('cap-planejar', 'Planejar', 'Cenários reais, o passo a passo e a previdência', True, ''.join(G['sanfona'](b, i == 0) for i, b in enumerate(B[11:14]))),
        ('cap-duvidas', 'Tirar dúvidas', f'As {len(B[14]["itens"])} perguntas e as dicas', False, G['faq'](B[14], 8) + '<div class="ad-respiro"></div>' + G['sanfona'](B[15])),
        ('cap-alem', 'Ir além', 'Rankings e outras calculadoras', True, G['visivel'](B[16], mais=False) + G['visivel'](B[17]) + G['fonte'](B[19])),
    ]
    corpo = topo + banda + G['biblioteca'](caps) + '</main>\n' + G['fecho'](B[18]['h2'], H.escape(B[18]['texto']), 'Criar conta', '/assinar?quiz=1&amp;de=aposentadoria', ('Ver mais calculadoras', '/calculadoras'))
    js = open(__file__.replace('.py', '.js'), encoding='utf-8').read()
    G['montar']('aposentadoria', d, CSS, corpo, js, [('Calculadora', '#aposentadoria'), ('Viver de renda', '#cap-renda'), ('Perguntas', '#cap-duvidas')])
