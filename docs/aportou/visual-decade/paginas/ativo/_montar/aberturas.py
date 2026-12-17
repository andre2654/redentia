"""As aberturas da família (segunda rodada, 12/12): cada página abre com uma cena tirada do próprio assunto,
sem o céu com o horizonte (que ficou só no fecho). Cinco cenas, nenhuma repetida:

    ativo-petr4             papel e número    o preço gigante em tinta e a linha do preço ao lado
    dividendos-petr4        a linha do tempo  na noite, cada data com é uma luz e o arco leva ao dia do pagamento
    quanto-rende-petr4      a conversa        a pergunta da página vira balão; a resposta é o número
    imposto-de-renda-petr4  a matriz          2026 dia a dia; os dias de pagamento acendem do tamanho do que pagaram
    quanto-rende-tesouro    a noite em faixas as barras grossas da bandeira viram a conta até o vencimento

O texto de busca (H1, trilha, a frase só para leitor de tela, o H2 escondido do ativo) entra como veio.
"""
from montar import attr, esc, trilha

BAND = 'M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z'


def _botoes(troca):
    return ''.join(f'<button type="button" data-escolha="{attr(v)}" aria-pressed="{"true" if on else "false"}">{esc(t)}</button>' for v, t, on in troca)


def _linha(itens):
    return ''.join(f'<span>{x}</span>' for x in itens)


def _numero(valor):
    return f'<p class="ab-num ad-serifa" id="av-numero" aria-live="polite"><small>R$</small><span id="av-valor">{valor}</span></p>'


def papel_numero(h1, trilha_itens, valor, linha, troca, rotulo_troca, ilus, h2_escondido):
    """Ativo: papel claro, o preço gigante em tinta à esquerda, a linha do preço viva à direita."""
    return f'''<section class="ab ab-papel ab-ativo" id="topo">
  <div class="ab-q">
    <div class="ab-txt">
      {trilha(trilha_itens)}
      <h1 class="ab-h1 ad-serifa">{esc(h1)}</h1>
      {_numero(valor)}
      <p class="ab-linha" id="av-linha" aria-live="polite">{_linha(linha)}</p>
      <h2 class="ad-so-leitor" id="av-h2-serra">{esc(h2_escondido)}</h2>
      <div class="ab-troca" role="group" aria-label="{attr(rotulo_troca)}">{_botoes(troca)}</div>
    </div>
    <div class="ab-graf" id="av-graf"><canvas aria-hidden="true"></canvas></div>
    <p class="ab-ilus ad-mono">{esc(ilus)}</p>
  </div>
</section>
'''


def linha_do_tempo(h1, trilha_itens, valor, linha, troca, rotulo_troca, ilus, rotulo_graf):
    """Dividendos: na noite, a régua do tempo; cada data com é uma luz do tamanho do que pagou e um arco leva ao pagamento."""
    return f'''<section class="ab ab-noite ab-div" id="topo">
  <div class="ab-q"><span class="ad-grao"></span>
    <div class="ab-txt">
      {trilha(trilha_itens)}
      <h1 class="ab-h1 ad-serifa">{esc(h1)}</h1>
      {_numero(valor)}
      <p class="ab-linha" id="av-linha" aria-live="polite">{_linha(linha)}</p>
      <div class="ab-troca ab-troca--noite" role="group" aria-label="{attr(rotulo_troca)}">{_botoes(troca)}</div>
    </div>
    <div class="ab-graf" id="av-graf" role="img" aria-label="{attr(rotulo_graf)}"><canvas aria-hidden="true"></canvas></div>
    <p class="ab-ilus ad-mono">{esc(ilus)}</p>
  </div>
</section>
'''


def conversa(h1, trilha_itens, frase, pergunta, abre, valor, linha, troca, rotulo_troca, nota):
    """Quanto rende: a pergunta da página como balão; a Aportou responde com o número e as luzes dos proventos."""
    return f'''<section class="ab ab-papel ab-qr" id="topo">
  <div class="ab-q">
    <div class="ab-conv">
      {trilha(trilha_itens)}
      <h1 class="ab-h1 ad-serifa">{esc(h1)}</h1>
      <p class="ad-so-leitor" id="av-frase">{frase}</p>
      <div class="ab-eu"><p class="ab-balao" id="ab-pergunta">{esc(pergunta)}</p></div>
      <div class="ab-ela">
        <span class="ab-avatar" aria-hidden="true"><svg viewBox="404 -12 74 60"><path d="{BAND}"/></svg></span>
        <div class="ab-ela-txt" id="ab-resposta">
          <p class="ab-pontos" aria-hidden="true"><i></i><i></i><i></i></p>
          <p class="ab-abre ad-serifa">{esc(abre)}</p>
          {_numero(valor)}
          <p class="ab-linha" id="av-linha" aria-live="polite">{_linha(linha)}</p>
          <ol class="ab-gotas" id="ab-gotas" aria-label="Cada provento dos últimos 12 meses, para o valor escolhido"></ol>
          <p class="ab-nota">{esc(nota)}</p>
        </div>
      </div>
      <div class="ab-sug" role="group" aria-label="{attr(rotulo_troca)}"><span class="ab-sug-r">E se fossem</span>{_botoes(troca)}</div>
    </div>
  </div>
</section>
'''


def matriz(h1, trilha_itens, valor, linha, troca, rotulo_troca, pergunta, ilus):
    """IR: o ano de 2026 dia a dia, uma linha por mês; os dias em que PETR4 pagou acendem do tamanho do que pagaram."""
    return f'''<section class="ab ab-papel ab-ir" id="topo">
  <div class="ab-q">
    <div class="ab-txt">
      {trilha(trilha_itens)}
      <h1 class="ab-h1 ad-serifa">{esc(h1)}</h1>
      {_numero(valor)}
      <p class="ab-linha" id="av-linha" aria-live="polite">{_linha(linha)}</p>
      <div class="ab-escolha"><p class="ab-perg">{esc(pergunta)}</p><div class="ab-troca" role="group" aria-label="{attr(rotulo_troca)}">{_botoes(troca)}</div></div>
    </div>
    <div class="ab-cal" id="av-graf"></div>
    <p class="ab-ilus ad-mono">{esc(ilus)}</p>
  </div>
</section>
'''


def noite_faixas(h1, trilha_itens, frase, valor, linha, troca, rotulo_troca, ilus, rotulo_graf):
    """Tesouro: na noite da conversa, as barras grossas da bandeira são a conta até o vencimento; a ponta quente de cada barra é o IR."""
    return f'''<section class="ab ab-noite ab-td" id="topo">
  <div class="ab-q">
    <canvas class="ab-barras" id="av-barras" role="img" aria-label="{attr(rotulo_graf)}"></canvas><span class="ad-grao"></span>
    <div class="ab-dica" id="ab-dica" aria-hidden="true"><b></b><span class="ad-mono"></span></div>
    <div class="ab-txt">
      {trilha(trilha_itens)}
      <h1 class="ab-h1 ad-serifa">{esc(h1)}</h1>
      <p class="ad-so-leitor" id="av-frase">{frase}</p>
      {_numero(valor)}
      <p class="ab-linha" id="av-linha" aria-live="polite">{_linha(linha)}</p>
      <div class="ab-troca ab-troca--noite" role="group" aria-label="{attr(rotulo_troca)}">{_botoes(troca)}</div>
    </div>
    <p class="ab-eixo ad-mono" id="ab-eixo" aria-hidden="true"></p>
    <p class="ab-ilus ad-mono">{esc(ilus)}</p>
  </div>
</section>
'''
