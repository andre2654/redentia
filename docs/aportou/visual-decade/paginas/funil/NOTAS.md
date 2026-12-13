# Funil e conta: assinar, login, conectar, conta

Protótipos na identidade da Aportou (skill `aportou-identidade`). Servidos por `node servir.mjs 3517` desta
pasta. Cada página é montada de `fonte.html` por `python3 montar.py`, que cola o logo, a bandeira e o ícone
do WhatsApp copiados da home de referência; edite `fonte.html`, não `index.html`.

- `comum/aportou.css` e `comum/aportou.js`: a base copiada por script da home (variáveis, botões, menu,
  céu na placa de vídeo, grão, bandeira de faixas, bandeira-rio, fecho). O relógio do desenho anda por
  `setTimeout` + `performance.now`, como pede a skill.
- `comum/funil.css` e `comum/funil.js`: as peças novas do funil (botão de contorno, campo, Google/Apple,
  as seis casas do código, interruptor, caixa do aceite, o quiz em tela cheia) e os bancos com logo real
  (os quatro que faltavam, BB, Bradesco, C6 e Santander, vieram de `public/instituicoes/` do site).
- Tudo é de exemplo: nenhuma chamada de rede. Código de 6 números: qualquer um entra, `000000` mostra o erro.

## Aberturas próprias (segunda rodada, 12/12)

O dono pediu que o céu com o horizonte saísse da abertura das páginas ("assim acaba perdendo
criatividade"). Nesta família ele ficou só no fecho da /assinar. Cada página abre com uma cena diferente:

| Página | Abertura | Por que nasce do assunto |
|---|---|---|
| assinar | **Fios em papel.** O H1 gigante em tinta à esquerda e, à direita, seis bancos (XP, Itaú, Nubank, BTG, Inter, Bradesco), cada um soltando um feixe de seis fios finos de tinta que descem e se juntam na bandeira-rio. Luzes azuis e pêssego correm do banco até a bandeira, que bate quando uma chega. Passar o mouse num banco acende o feixe dele no degradê e recua os outros ("Começar por aqui"); tocar abre o quiz com ele marcado. No celular, os bancos ficam em fila em cima e os fios descem até a bandeira, logo acima do botão. | A página é o começo da conversão, e a promessa é "os seus bancos numa tela". O desenho é essa promessa (o dinheiro espalhado vira uma carteira), e a escolha principal, por qual banco começar, está na primeira dobra. Nenhuma palavra sobre pagamento. |
| login | **A conversa.** A coluna do formulário ficou igual; ao lado, num painel de papel com a bandeira de faixas clara (como as peças da home), o celular da conversa toca sozinho a conversa de exemplo da home (o aviso da Vale em 12%, "Por quê?", a resposta). Em cima, "Do outro lado, a sua carteira e a conversa"; embaixo, "Sem senha: um código de 6 números" e "Conversa de exemplo". No celular, uma faixa de papel em cima com o celular subindo de dentro dela (cabeçalho e a primeira fala); deitado, duas colunas. | Quem entra quer chegar ao que já tem: a carteira e a conversa. A abertura mostra o que espera do outro lado da porta, sem repetir o pedido da /assinar. |
| conectar | **A ponte** (mantida), agora numa noite lisa: saiu a bandeira de faixas do fundo. | É uma ação só, aberta da conversa: a Aportou de um lado, o banco do outro e a luz atravessando. As faixas ficaram só na /conta, para as duas não repetirem a mesma cena. |
| conta | **A noite em faixas** (mantida): o nome grande, as barras grossas da bandeira tremulando e a régua das contas conectadas no pé. | É a tela logada: segue o topo da carteira, com as contas como dado principal. Não tinha céu. |

Validação desta rodada (seis tamanhos, `validar.mjs`): **assinar 0, login 0, conectar 0, conta 0 achados**.
Na primeira passada o login teve 4 achados de "texto sobre texto": no celular o painel corta o celular e
as falas de baixo ficavam escondidas atrás do formulário. Agora, abaixo de 900 px, a faixa mostra só o
cabeçalho e a primeira fala. Fotos da primeira dobra olhadas em 390, 768, 1180, 1440, 1920 e 844×390. O
clique num banco da abertura foi conferido por script (abre o quiz com o banco marcado, no computador e no
celular), sem erro de console.

Decisões novas que são do dono:
- Na /assinar os bancos aparecem duas vezes: seis na abertura (os fios) e dez na seção da noite ("Seu banco
  conecta?", a órbita). Mantive a órbita porque o brief pedia para não mexer no resto; dá para enxugar a
  seção da noite numa lista curta se a repetição incomodar.
- No /login a frase do painel mudou de "Investir fica mais claro" para "Do outro lado, a sua carteira e a
  conversa". Não é texto de busca (a página é noindex).
- Os fios da /assinar são ilustração: o mesmo número de fios por banco, sem medir saldo.

## O que cada página virou

### assinar (`assinar/`)
A pergunta da página é "a minha carteira é boa?"; a resposta é um convite de três perguntas.
1. Fios em papel (segunda rodada; antes era o céu): o H1 da página atual, com o ponto final no degradê da
   bandeira-rio; a linha de apoio; "Conectar minha carteira" e "Três perguntas, um minuto. Já tem conta? Entrar";
   ao lado, os seis bancos em feixes de fios que se juntam na bandeira (`assinar/fios.js`).
2. Noite: "Seu banco conecta?" com os dez bancos do quiz em órbita em volta da bandeira-rio; apontar um banco
   para a órbita, recua os outros e dá cor a ele; tocar abre o quiz já com ele marcado. Ajuda pelo WhatsApp.
3. Papel: "Perguntas", sanfona de fios, o aviso regulatório e os links Termos e Privacidade.
4. Fecho: céu ao entardecer, "Três perguntas. Depois, a sua carteira inteira numa tela", o botão e o logo grande.

O quiz (`assinar/quiz.js`, tela cheia em papel, abre por qualquer botão ou por `?quiz=1&de=…`):
bancos (vários, "Continuar com N bancos") → o que ver primeiro (avança sozinho) → quando chamar → **a conta,
antes do resultado** (Google, Apple ou e-mail com código; lembra com cadeado o que vem logo depois) →
o resultado num quadro de noite (retrato de exemplo do que a pessoa escolheu: proventos em 12 barras,
carteira × bolsa, o leque dos 2.000, ou tudo somado na régua dos bancos marcados; o aviso de exemplo no
jeito de chamar escolhido; "Agora é só conectar os seus bancos" e **Continuar**) → dados (CPF com dígito
conferido, celular, aceite do WhatsApp obrigatório; **Continuar**) → "Tudo pronto. Agora, conecte a XP" com
**Conectar minha carteira**, que leva a `../conectar/?banco=…`. Voltar, Sair, Esc, Enter e Tab preso funcionam.
`?de=cenarios` põe os 2.000 cenários no topo da pergunta 2. `?cancelado=1` mostra a nota de quem voltou.

### login (`login/`)
Uma coluna de papel e, ao lado, o celular da conversa num painel de papel (segunda rodada; antes era o céu).
Entrar e criar conta no mesmo fluxo: Google, Apple ou e-mail → "Digite o código" (seis casas, reenviar com
contagem, trocar o e-mail) → "Pronto, você entrou". `?redirect=/assinar` troca o título para "Primeiro, a
sua conta" e devolve ao quiz.

### conectar (`conectar/`)
Uma ação só, aberta do WhatsApp (noite lisa, sem a bandeira de faixas desde a segunda rodada). A ideia é a ponte: a bandeirinha num ladrilho azul, um fio pontilhado com
uma luz que atravessa, e o banco do outro lado. Conectado, o fio acende no degradê da bandeira-rio, o banco
ganha cor e uma onda sai dele. Fluxo: carregando (esqueleto) → pronto → o widget do Open Finance por cima
(busca que filtra, autorizar no app do banco, cancelar volta ao começo sem bronca) → "Guardando a conexão"
→ sucesso com "Voltar ao WhatsApp" (verde). Estados por endereço: `?estado=carregando|pronto|reconectar|abrindo|sucesso|vencido|sem-assinatura|indisponivel`,
`?banco=xp|nubank|…`, `?modo=reconectar`.

### conta (`conta/`)
Tela logada. Topo na noite da carteira, com a bandeira de faixas grossas: o nome grande em serifa, e-mail,
"Sair" e, no pé, a régua das contas conectadas (traço com a parte de cada banco; a Rico pede reconexão em
cor quente e leva a `../conectar/?modo=reconectar`; o "+" tracejado conecta mais um banco). Embaixo, índice
de fios (a bandeira-rio marca a seção no meio da tela; no celular vira faixa presa no alto) e seis seções:
Perfil (salvar só quando algo muda), Avisos (resumo diário e os quatro avisos da carteira, com interruptores),
Assinatura, Open Finance (desconectar pede confirmação e some da lista e da régua), Aportou MCP (gerar chave
mostra a chave uma vez, revelar, copiar, permissões) e Segurança (como você entra, onde a conta está aberta,
encerrar sessões). Mesmos bancos e valores da carteira de referência.

## O que foi verificado
- Validador da skill, seis tamanhos, primeira rodada (11/12): **assinar 0, login 0, conectar 0, conta 0 achados**
  (a segunda rodada, com as aberturas novas, está no alto deste arquivo).
  Os relatórios e as fotos ficam em `<página>/validacao/relatorio.html`.
- Fluxos andados por script com Playwright, sem erro de console: o quiz inteiro (com e-mail inválido, código
  errado, CPF inválido e aceite em branco), o login até o código e a entrada, a conexão até o sucesso e os
  estados por endereço, e na conta salvar, desconectar e gerar chave.
- Fotos olhadas em 390, 768, 1180, 1440, 1920 e 844×390 (deitado).
- Não testado em trackpad real, Safari nem celular físico.

## Conflitos com o texto de busca e decisões que são do dono
1. **/assinar, perguntas.** A página atual tem "Quanto custa?" e "Como cancelo?", com preço, dias grátis e
   cobrança. A regra deste funil (nada de preço, grátis, cobrança no caminho) venceu: as duas saíram e entraram
   "A Aportou mexe no meu dinheiro?" e "E se o meu banco não conectar?", com frases que já existem no site
   (quiz, /conectar). Não há JSON-LD nessa sanfona. Confirmar.
2. **/assinar, a oferta.** O cartão com "3 dias grátis, depois R$ 19,99 por mês" saiu. No site real, entre os
   dados e a primeira conexão fica o Checkout da Stripe, que mostra preço e pede cartão; o protótipo pula
   direto para "Conectar minha carteira". Decidir onde o valor aparece (só no Checkout?).
3. **/assinar, H1.** Mantido como está ("Saiba se a sua carteira é boa."), com ponto final, contra a regra de
   título sem ponto; o ponto virou o ponto de luz.
4. **/login, descrição.** O meta description fala em "celular (código por WhatsApp)"; ficou como está, mas a
   tela só tem Google, Apple e e-mail, como pedido. O site atual também entra por celular: tirar de lá também?
   A página atual dizia "Não pede senha nem cartão" e "A conta é grátis…"; ficou só "Não pede senha".
5. **Quiz, dados.** "Um teste grátis por CPF" virou "O banco confere pelo CPF que a carteira é sua". Conferir
   se é a razão que o dono quer dar. A conta, que dizia "É grátis.", agora diz só "Ela guarda os bancos que você marcou".
6. **/conta, Assinatura.** O subtítulo "Quando é a próxima cobrança e onde trocar o cartão" e a nota sobre a
   Stripe saíram; ficou o estado ("Ativa desde 14 de novembro") e "Gerenciar assinatura". Quem assina precisa
   ver data e valor da próxima cobrança em algum lugar: decidir se é aqui ou só no portal.
7. **/conta, Segurança.** A página atual tem "Alterar senha", mas a entrada é sem senha. Virou "Como você entra"
   (Google, Apple, e-mail com código) e "Onde a conta está aberta". Confirmar com o backend o que existe.
8. **Aviso regulatório.** Está no pé das perguntas da /assinar e no pé do resultado do quiz; nas outras
   páginas, não. Decidir onde mora.
9. **Widget do Open Finance.** O protótipo desenha uma ilustração dele (com "por quanto tempo: 12 meses",
   número de exemplo). No site o widget é do agregador e não é nosso.
10. **Conversa na lateral.** A /conta não tem a conversa da carteira. A skill pede densidade pela conversa nas
    telas logadas; aqui preferi não pôr. Decisão do dono.

## O que ficou abaixo do resto
- A cena da /conta é a mais calma e a menos "uau": é uma tela de configurações; o topo carrega a identidade,
  o resto é lista de fios.
- A bandeira de faixas no topo da /conta e no /conectar fica discreta (lê-se como barras ao fundo), menos
  viva que na carteira de referência.
- O retrato "risco" do resultado desenha 90 caminhos em SVG, não os 2.000 da cena da home.
