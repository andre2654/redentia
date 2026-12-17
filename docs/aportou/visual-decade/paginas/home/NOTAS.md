# Home (/) na identidade nova

Protótipo: `index/index.html` (servir com `node servir.mjs 3511` desta pasta e abrir
`http://localhost:3511/index/`). Partiu da home aprovada da skill (`assets/home/index.html`): céu, órbitas,
frase que acende, bandeira de faixas, celular de conversa, cena dos 2.000 e fecho são os mesmos, copiados.

Como é montada: `extrair.mjs` lê o HTML do servidor da home de aportou.com.br (salvo em
`fonte-ssr-2026-12-11.html`, conferido contra `origin/redentia-v2:app/components/home/*`, commit 1913e302)
e grava `dados.json`; `montar.mjs` junta `molde.html` + `pagina.js` + `dados.json` em `index/index.html` e
confere, a cada montagem, que title, description, os 30 títulos H1–H3 (na mesma ordem), os 4 blocos de
JSON-LD e os 50 links internos do conteúdo saíram iguais. Edite o molde ou o script, nunca o index.

## O que cada cena virou

1. **Abertura no céu** (a da home aprovada): "Toda a sua carteira, em um só lugar", bancos em órbita, cartão
   de vidro com o patrimônio de exemplo, a frase do convite do site e dois botões. Sem título de busca aqui
   (o título virou parágrafo, para não somar um H1).
2. **Frase que acende** no escuro, com os três aros (Junta, Acompanha, Avisa). Igual à aprovada.
3. **Virada para o claro**: a bandeira-rio e "Seu dinheiro, com clareza" (parágrafo, não H2).
4. **A carteira**: tela cheia com painel, o cartão do patrimônio sobre a bandeira de faixas.
5. **O aviso**: o celular com o aviso da Vale no WhatsApp; o botão leva ao WhatsApp real do site.
6. **A pergunta** (nova posição, antes da cena dos 2.000): o H2 do site "Quanto pagar por uma ação?" é o
   título da tela. O celular responde de verdade: ao lado, as quatro perguntas (a da Petrobras e as três
   sugestões da caixa de conversa do topo do site) trocam a conversa. Números da PETR4 e dos proventos: os da
   home do site em 11/12/2026; os da VALE3: da página /calculadora/preco-teto/VALE3 do mesmo dia; a conta de
   juros é exemplo e diz isso. Toda resposta com número diz que é conta, não recomendação.
7. **Os proventos** (nova): os dois outros H2 das portas do site, "Quem paga esta semana" e "Quem mais paga
   proventos", em dois cartões brancos sobre a bandeira. Na lista de quem mais paga, cada linha tem uma barra
   que cresce ao chegar e vira bandeira-rio sob o mouse.
8. **A cena dos 2.000**: a mesma; o último tempo agora é o H2 do site "A sua carteira é boa? A gente testa em
   2.000 cenários.", com o parágrafo, os três pontos e "Testar a minha carteira". Com menos movimento, a cena
   fica parada nesse último tempo (antes ficava no segundo), para o H2 e o botão aparecerem.
9. **O que é a Aportou** (o "Comece" da aprovada): o H1 do site em serifa grande, a linha de apoio, o
   parágrafo, a nota "Não é corretora…" e os três H3 (Carteira inteira, Open Finance, IA que responde), cada um
   com o seu vidro sobre um degradê do céu.
10. **Ferramentas**: lista de fios com os cinco grupos de links do site (título do grupo com seta, os quatro
    links ao lado) e o H3 "Preço teto das ações mais buscadas" com as seis ações. O título fica preso ao lado
    enquanto a lista rola.
11. **Perguntas**: as seis do site, em sanfona; aberta só a dos 2.000 cenários.
12. **"Mais sobre a Aportou e o mercado de hoje"**: a sanfona fechada do site, com tudo o que ela tinha
    (como funciona, o que a Aportou não é, a bolsa do dia, os rankings, as ferramentas abertas), em capítulos
    calmos de duas colunas. `#mais` no endereço abre a sanfona. Logo abaixo, a linha do pé do site (pregão e
    "não é corretora").
13. **Fecho** ao entardecer, com "Conectar minha carteira" e o logo grande. Sem rodapé.

## Rodadas de hoje (o que a home ganhou)

- Passar do mouse em tudo que se clica, pelas três ideias da skill: brilho que segue o mouse nos botões, fio da
  bandeira-rio no menu e nos links, véu do amanhecer e recuo nas listas, seta que esquenta, banco que ganha cor,
  fatia do mapa que fica e as outras recuam, bandeira do logo do fecho que esfria.
- Responsividade: título, frase e fala dos 2.000 medidos por `min(vw, vh)`; tela deitada esconde a linha de
  apoio do topo e o parágrafo do fecho; os celulares escondem a mensagem que não cabe, como num mensageiro.
- O laço de desenho anda pelo relógio (`setTimeout` + `performance.now()`), não só por `requestAnimationFrame`.
- Contraste: as palavras ainda apagadas da frase que acende subiram de 20% para 40% de branco.

## Decisões que são do dono

- **Texto de busca que fere a regra de pagamento** (deixado como está, como manda a skill):
  - o parágrafo do H1, "...são grátis e não pedem conta." (aparece aberto; é o único achado que sobra no
    validador, um por tamanho de tela);
  - a resposta "Quanto custa a Aportou?" (preço, "grátis", "cartão", "cobrança"): fica no HTML e no FAQPage,
    mas a pergunta começa fechada;
  - o H2 "De graça, sem conta." e a descrição da página ("...guias grátis.");
  - os botões "Criar conta grátis" do site viraram "Criar conta".
- **A ordem dos títulos é a do site, e nela o H1 vem depois de quatro H2.** Mantive. Se o dono quiser, o H1 pode
  subir para a abertura no céu (a frase grande do topo), o que é melhor para busca, mas muda a ordem.
- **O verde do botão do WhatsApp** ficou um tom mais fundo (`#12803f` em vez de `#1faa59`) para o texto branco
  passar de 4,5:1. O ícone e o botão de enviar do celular continuam no verde da marca.
- **O cabeçalho e o rodapé do site** (menu completo, busca, newsletter com o H2 "O mercado da semana, num e-mail
  só.", links institucionais) são do layout, não da página, e ficaram fora, como na home aprovada.
- **"Ao vivo"** da bolsa e dos rankings virou "Dado do site em 11/12/2026, 13h41": o protótipo não é ao vivo.
- **O aviso regulatório** está na linha do pé ("A Aportou não é corretora e não recomenda compra ou venda") e
  na nota do H1; no site, confirmar se basta.
- O botão do fecho aponta para `/assinar?quiz=1&de=fecho` (origem nova na medição).
- A home do site muda para quem entrou (cartões da carteira). Este protótipo é só a do visitante, que é a que o
  Google vê.

## Verificado

- `node montar.mjs`: title, description, canonical e og iguais aos do site; 30 títulos (1 H1, 11 H2, 18 H3) na
  mesma ordem e com o mesmo texto; os 4 JSON-LD (Organization, WebSite, BreadcrumbList, FAQPage) byte a byte;
  os 50 endereços do conteúdo da home presentes.
- Validador da skill, seis tamanhos, página como abre (`index/validacao/relatorio.html`): 7 achados. 6 são o
  "grátis" do parágrafo do H1 (texto de busca, um por tamanho; ver acima). 1 foi o link "Perguntas" do menu
  sem efeito ao passar o mouse em 1920, que não se repetiu: o mesmo link passou em 1440 e, em 1920, na rodada
  com a sanfona aberta e numa rodada só de 1920 (ver abaixo). A máquina estava com dezenas de validadores de
  outras páginas rodando juntos.
- Validador com a sanfona "mais" aberta (`#mais`, `index/validacao-mais-aberto/relatorio.html`): 6 achados,
  os mesmos 6 "grátis". 93 botões e links testados ao passar o mouse em 1440 e 1920, todos com efeito.
- Fotos olhadas uma a uma nos seis tamanhos. O que elas pegaram e foi corrigido: número partido ("R$ / 39,84")
  na bolha; mensagem do celular cortada sob o cabeçalho em tela baixa; rótulo "ilustração" da cena dos 2.000
  em cima do menu e do número gigante no celular deitado; botão do fecho em cima do logo no celular deitado;
  banco em órbita passando por cima do título; margens que o zerador `.ad ul` engolia.
- Usado com o navegador sem janela: as quatro perguntas trocam a conversa no meio de outra sem deixar
  mensagem pela metade; passar o mouse nas listas acende a linha e recua as outras; com menos movimento, a cena
  dos 2.000 mostra o H2 e o botão.
- Não testado em trackpad real, Safari nem celular físico.

## O que ficou abaixo do resto

- A sanfona "mais" é correta e calma, mas é a parte menos viva: são cinco capítulos de texto e listas, sem
  peça. Ela guarda texto de busca que repete o que a página já mostra (como funciona, a bolsa do dia, os
  rankings); vale o dono decidir se tudo isso precisa continuar na home.
- Os cartões de proventos ficam pequenos no painel em tela grande (1920): calmos, mas com muito vazio em volta.
- Os números do protótipo são fotografias de 11/12/2026; no site vêm do dia.
