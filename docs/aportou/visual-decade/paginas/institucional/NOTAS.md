# Institucionais e MCP: notas

Oito protótipos, um por pasta, servidos daqui com `node _gerar/servir.mjs 3519` (a raiz do servidor é
esta pasta, então `/planilhas/preco-teto.xlsx` resolve como no site).

- `_base/`: o estilo (`ad.css`) e o script (`ad.js`) comuns, copiados da home de referência: céu na
  placa de vídeo, bandeira de faixas (com tom claro e escala para a noite), bandeira-rio, luz dos
  botões, fecho, linha do aviso e o aviso de cookies. Logos de banco (os 10 do site, em cinza) e os
  ícones do Claude e do ChatGPT, lidos do `public/` do site.
- `_gerar/`: o gerador. `node _gerar/gerar.mjs` lê as páginas atuais com `git show origin/redentia-v2:…`
  (sem checkout), roda o `<script setup>` de cada uma com o esbuild do Frontend e escreve os oito
  `index.html`. Título, descrição, canônico, JSON-LD (Organization, BreadcrumbList e, onde havia, FAQPage,
  SoftwareApplication e WebPage), H1/H2/H3, texto legal, perguntas e links saem do arquivo, não foram
  redigitados. O gerador confere title e contagem de títulos contra a origem a cada execução (todas "ok").
  Para mudar uma página, edite o `.mjs` dela e rode o gerador de novo; não edite o `index.html`.

## Segunda rodada (12/12): aberturas próprias, sem o céu no topo

O céu com o horizonte saiu da abertura de todas as páginas; ficou só nos fechos. Nenhuma abertura se repete:

| Página | Abertura | Por que nasce do assunto |
|---|---|---|
| about | **A palavra como janela.** Papel; a frase da marca enorme em tinta, e a palavra "claro." vira janela por onde corre a bandeira-rio. Embaixo, os dez bancos do site em cinza ("Os seus bancos, em um só lugar"); o mouse acende um e recua os outros. | A página é a marca falando de si: a resposta é a frase dela, e a palavra que promete (claro) é o que acende. |
| how-works | **Um fio só** (página inteira repensada, não é mais um dia no céu). Em papel, uma linha de tinta atravessa a tela e a rolagem muda o que ela é: 1) os quatro atalhos abertos pendurados nela (links reais); 2) os bancos descendo em fios até virar uma linha só; 3) a linha explode nos 2.000 futuros, com o número gigante; 4) o leque recolhe de volta numa semana calma, com um aviso pulsando na quinta. A régua no pé mostra os quatro passos desde a primeira dobra e leva a cada um. O dia termina no fecho ao entardecer, com a frase da marca e "Conectar carteira". Com pouco movimento ou tela deitada baixa, os passos ficam em fila, cada um com a sua peça. | "Como funciona" é uma sequência: o fio é a carteira passando pelos quatro passos, e a régua responde a pergunta em um segundo. A força (cena presa, espanto dos 2.000) ficou; o céu saiu. |
| contact | **Papel e formulário sobre a bandeira de faixas** (como estava; nunca abriu no céu). | A pergunta da página é "como falo com vocês": o formulário e o e-mail estão na primeira dobra. |
| mcp | **A noite em faixas com a conversa** (como estava). | O MCP é a Aportou dentro do Claude: a abertura é a própria conversa respondendo. |
| planilha-preco-teto | **A folha.** O papel vira planilha: a grade de células corre até as bordas, com as letras das colunas; no meio, a folha branca do arquivo com os três tetos do exemplo (Bazin, Graham, projetivo) em serifa, a coluna "Você preenche" com o cursor piscando e os dois downloads. | O resultado da página é o arquivo; o topo é o arquivo. (A calculadora de preço teto é que fica no céu; a planilha não.) |
| privacy | **Texto puro: a frase que responde.** H1 e, em grande, a frase do próprio texto: "Esta política descreve as formas como coletamos, armazenamos e protegemos…", com os três verbos sublinhados pela bandeira-rio (repetida com aria-hidden; o texto segue inteiro abaixo). | A dúvida de quem abre é "o que fazem com os meus dados"; o documento já responde numa frase. |
| terms | **Texto puro: os capítulos em algarismos.** I a XIV enormes, em serifa; cada um leva ao capítulo e, apontado, diz o nome dele (os outros recuam). | Os termos são organizados por algarismos romanos no próprio texto; o mapa do documento é a abertura. |
| cookies | **Texto puro: a escolha.** Dois lados, Recusar e Aceitar, com o que muda em cada um (frases e nomes das ferramentas tirados da seção "Cookies de Terceiros") e os botões que gravam o mesmo aceite do aviso do site; o lado escolhido fica marcado. | A página existe para a pessoa escolher; a escolha principal fica na primeira dobra. Substitui o antigo botão "Preferências de cookies" do topo (ele continua no pé). |

Validação da segunda rodada (12/12, validar.mjs, seis tamanhos, fotos da primeira dobra olhadas em todos):
about 6 · how-works 7 · contact 0 · privacy 6 · terms 12 · cookies 0 · mcp 12 · planilha-preco-teto 0. Todos os
achados são "palavra de pagamento" em texto de busca ou legal, os mesmos já registrados abaixo; nenhum de outro tipo.
Corrigido no caminho: rótulos do fio sobrepostos no celular, régua sem efeito no passo atual, contraste dos rótulos
mono na escolha de cookies, algarismos dos termos pequenos no tablet. Notas: no celular deitado (844×390) a abertura
do Sobre, a folha da planilha e a escolha de cookies começam logo abaixo da dobra (o título e o pedido principal ficam
nela). O texto "Recusar" da escolha de cookies é uma paráfrase curta da seção "Cookies de Terceiros", não uma citação.

## O que cada página virou (primeira rodada; as aberturas acima substituem as daqui)

**about** (Sobre a Aportou)
- Abertura: céu ao amanhecer, o H1 pequeno em serifa e a frase da marca ("Investir fica mais claro.")
  gigante, entrando palavra por palavra; os logos dos bancos em órbita, em cinza; "Uma empresa Redentia" no pé.
- Frase que acende: o primeiro parágrafo do texto, no escuro, aceso palavra por palavra com a rolagem.
- Coluna de leitura: os outros quatro parágrafos, na ordem; missão e compromisso em serifa, a casa (Redentia) no pé.
- "O que a Aportou não é.": as três negações em lista de fios (o mouse recua as outras) e o cartão
  "Seus dados" sobre a bandeira de faixas, com os quatro itens entrando ao chegar.
- Mais: Como funciona, Metodologia, Contato em lista de fios. Fecho ao entardecer.

**how-works** (Como funciona)
- A página é um dia: uma cena presa de seis telas em que a rolagem leva o céu do amanhecer ao
  entardecer. Cada um dos quatro passos (H2 + texto, iguais aos do site) chega com a sua peça viva na
  água: os quatro atalhos abertos (links reais), os bancos se ligando um a um, o leque dos 2.000 se
  desenhando de um ponto, a semana calma com um aviso na quinta. O dia termina na frase da marca, no
  botão "Conectar carteira" e no logo grande. Quatro traços no topo mostram o passo e levam a ele.
- Com movimento reduzido ou tela deitada baixa (até 520 px de altura), a cena vira uma fila sobre a noite.

**contact** (Fale com a Aportou)
- Abertura: H1 grande, a frase de sempre e os canais (e-mail com "Copiar", horário) de um lado; o
  formulário num cartão branco sobre a bandeira de faixas do outro. Rótulos, opções, mensagens de erro e
  o botão são os do ContactForm; a validação é a mesma e o envio abre o app de e-mail, como no site.
- Dúvidas: as três perguntas em sanfona (FAQPage no JSON-LD). Fecho curto.

**privacy, terms, cookies** (leitura limpa)
- Topo em papel: trilha, H1 grande em serifa, data quando há (cookies), número de seções e minutos de leitura.
- Documento: índice preso à esquerda com a bandeira-rio marcando a seção em leitura e um fio que enche
  conforme se lê; coluna de 68 caracteres, títulos em serifa numerados (nos termos, os algarismos romanos
  do próprio texto ficam sozinhos), listas numeradas com fio. Até 1100 px o índice vira uma sanfona no topo.
- Cookies: o botão "Preferências de cookies" (o ConsentPreferencias) abre o aviso de cookies do site.
- Nenhuma palavra do texto legal mudou: sai da árvore LegalDocData. Só o CNPJ ganhou um "não quebre".
- Fecho curto: "Ficou alguma dúvida? A gente responde", com o horário da página de contato.

**mcp** (Aportou MCP)
- Abertura na noite da conversa (o azul-escuro da carteira) com a bandeira de faixas em branco e barras
  grossas; à direita, uma conversa no Claude acontecendo: a pergunta é digitada, a ferramenta
  "aportou · get_portfolio" pulsa, a resposta chega e termina dizendo que é uma conta, não uma recomendação.
- Três passos em painéis e o endpoint num bloco escuro com "Copiar".
- Como conectar: o passo a passo do site (Claude ou ChatGPT, cinco telas, textos do McpConexaoModal)
  abre por cima da página; sem chave nova, o passo da chave leva a Configurações, como no site.
- Bancos e corretoras: as instituições em duas órbitas em volta do ladrilho azul da Aportou.
- Comparativo em fios, com a coluna da Aportou acesa pela bandeira-rio; no celular, o bloco por pergunta do site.
- Perguntas em sanfona; fecho ao entardecer com o título que já era H2 no site.

**planilha-preco-teto**
- Abertura no céu das calculadoras: trilha, H1, linha de apoio e, sobre a água, a própria planilha em
  vidro escuro, com os dois downloads no cabeçalho. As linhas e o exemplo hipotético saem do CSV publicado
  (as fórmulas dele calculadas aqui); a coluna "Você preenche" fica vazia, com o cursor piscando. Os três
  atalhos do site ficam no pé da planilha.
- Biblioteca: "Baixar a planilha." com os dois arquivos em fios; as três contas em sanfona com o cartão
  da fórmula (serifa) e os termos; as seis perguntas com os links; "Veja também" e "Atualizado em".

## Comum a todas
- Menu em pílula, fecho ao entardecer com o logo grande e, logo abaixo dele, a linha do aviso regulatório
  com o mesmo texto do rodapé do site ("Uma empresa Redentia. A Aportou não é corretora nem consultoria
  de valores mobiliários…"), os links legais, "Preferências de cookies" e o CNPJ. É onde o aviso mora hoje.
- Tudo que se clica tem efeito ao passar o mouse (luz nos botões, fio azul→sol nos links do menu, recuo
  nas listas), dentro de `hover: hover`.

## Validação (última rodada; detalhes em `<pagina>/validacao/relatorio.html`)
| Página | Achados | O que são |
|---|---|---|
| about | 6 | palavra de pagamento (texto da página), 1 frase × 6 tamanhos |
| how-works | 7 | palavra de pagamento (texto dos passos) |
| contact | 0 | |
| privacy | 6 | palavra de pagamento ("cobrança", texto legal) |
| terms | 12 | palavra de pagamento ("gratuitos", texto legal) |
| cookies | 0 | |
| mcp | 12 | palavra de pagamento ("grátis" no apoio do topo e no subtítulo do fecho) |
| planilha-preco-teto | 0 | |

Nenhum outro tipo de achado na última rodada (contraste, texto sobre texto, toque, hover, console: zero).
Na frase que acende do Sobre, as palavras ainda apagadas teriam contraste baixo; elas ficam acesas até a
seção chegar ao meio da tela e só então apagam e acendem com a rolagem.

Achados que ficam de propósito, todos "palavra de pagamento" em texto que a regra manda não mexer:
- about: o 2º parágrafo ("…são grátis… R$ 19,99 por mês… o cartão é pedido… primeira cobrança…") é texto da página.
- how-works: os passos "Ferramentas abertas" ("são grátis") e "Conecte a carteira" (preço, "grátis", cartão, cobrança) são os H2/textos da página.
- mcp: a linha de apoio do topo ("Grátis, somente leitura…") e o subtítulo do fecho ("Gere a chave grátis…").
  As respostas "Quanto custa?" e "limite" ("gratuita") ficam fechadas na sanfona e não contam.
- privacy: "Faturamento e cobrança;" (texto legal). terms: "gratuitos" duas vezes (texto legal).

## Verificado
- Title, H1, H2, H3 e JSON-LD conferidos por script contra a origem; links internos da origem todos presentes.
- Fotos de cada tamanho olhadas (computador, notebook baixo, tablet, celular em pé e deitado).
- Formulário: validação, máscara do telefone, mensagens; passo a passo do MCP: escolha, voltar, continuar,
  concluir, copiar, Esc; sanfonas; downloads da planilha (arquivos reais do site).
- Não testado em Safari, trackpad real nem celular físico.

## O que ficou abaixo do resto
- Contato e legais são calmos de propósito; o fecho curto deles é o único momento de céu.
- No celular, as órbitas de bancos do MCP ficam apertadas.
- O título do formulário ("Escreva para a gente") e as linhas dos fechos são textos novos curtos.

## Decisões do dono
1. Preço, "grátis", cartão e cobrança no texto de Sobre e Como funciona (e "grátis" no MCP) ferem a regra
   de não falar de pagamento no caminho da conversão, mas são texto de busca; ficaram. Trocar?
2. Horário de atendimento: a página de contato diz "Segunda a sexta, das 9h às 18h"; o rodapé do site diz
   "Dias úteis, das 8h às 18h". Qual vale?
3. O aviso regulatório ficou numa linha discreta sob o fecho (o rodapé de colunas do site não foi
   redesenhado aqui). Basta, ou o rodapé completo volta?
4. O aviso de cookies só aparece ao clicar em "Preferências de cookies" (no site ele aparece para quem
   ainda não escolheu); no protótipo ficou assim para não cobrir as fotos.
5. A planilha publicada usa DPA de 1,2 no projetivo (dá R$ 20,00), e o texto da página usa 3,30 (R$ 55,00).
   A abertura mostra o que está no arquivo.
6. Na /mcp o title do site sai "…no Claude e no Cursor · Aportou" (sufixo duplicado da marca); mantido igual.
