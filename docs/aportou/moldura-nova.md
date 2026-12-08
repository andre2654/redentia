# A moldura nova do site (07/12/2026)

O dono aprovou o redesenho do site inteiro no canvas `site-inteiro` e mandou levar a tudo. Este arquivo é o contrato para quem refaz uma página dentro da moldura. Os esboços ficam em `_design-aportou/site-inteiro/` (um `*.dc.html` e uma foto em `png/` por tela).

## 1. O que a moldura já faz (não refaça na página)

`app/layouts/default.vue` monta, para toda página:

| Peça | Onde | O que é |
|---|---|---|
| `MolduraLateral` | computador (≥ 1024px) | creme, 264px, presa à tela: marca, "Buscar ⌘K" (⌘K/Ctrl+K leva à `/busca`; na `/busca` o campo fica aceso, com borda e anel azuis, Y1Busca), menu curto e o bloco de quem vê |
| `MolduraTopoCel` | celular (< 1024px) | 56px, rola com a página: marca, lupa, inicial (com sessão) ou "Criar conta"; na `/busca` os dois dão lugar a "Cancelar", que volta (Y1Busca_cel) |
| `MolduraBarraCel` | celular | presa no pé, 64px + área segura: Início, Carteira (sem sessão: Calculadoras), Explorar, WhatsApp |
| `MolduraExplorar` | celular | folha do Explorar: menu curto que não está na barra + os grupos Ferramentas e Informações do header antigo |
| `ChatCanto` | canto inferior direito, só no cliente | o lançador da conversa fora do Início e da Carteira (ver 4) |
| `NuFooter` | dentro da coluna de conteúdo | o rodapé de sempre (os links que o Google segue) |

Continuam montados: `ConsentBanner` (no alto da coluna), `NuSectionRail` (quem usa `useSectionRail`), `NuRecadoFaixa`, `CadastroFolha`, `NuRecado`, `NuConverse`, `ChatPainel`, `ChatSeletor`, `ChatCanto` (dentro de `<ClientOnly>`), `EspiarAtivo`, `AssinaturaQuiz`.

Saíram do layout: `NuHeader`, `NuMarketTicker` e `ChatBarra`. Os arquivos ficaram no repositório (testes antigos ainda os leem); podem sair numa limpeza (a lista do que não tem mais uso em runtime está no relatório de 07/12/2026).

O bloco de quem vê, na lateral:

- **quem assina**: cartão do Patrimônio (valor, barra por classe, variação do dia, olho, QR + "WhatsApp · Abrir aqui"), Conversas (as 3 mais recentes do `GET /sessions` do chat; cada uma leva a `/conversa?sessao=<id>` e o "+" a `/conversa`), Contas (bolinhas do `GET /pluggy/connections`) e o menu da pessoa (Minha carteira, Configurações, Sair);
- **visitante**: o convite "Veja sua carteira" (Criar conta grátis → `/assinar?quiz=1&de=topo`), QR + "Abrir o WhatsApp", a linha "No seu ChatGPT ou Claude" (→ `/mcp`) e "Entrar";
- **conta sem assinatura**: o mesmo convite, com "Conectar meus bancos" (→ `/carteira`, que é o muro com a oferta) e o menu da pessoa. Nada de carteira, nem de exemplo (veto do dono);
- **entrou e a assinatura não chegou** (`perfil === 'carregando'`): esqueleto do cartão.

Quem é quem: `useMoldura().perfil` (`'visitante' | 'carregando' | 'conta' | 'assinante'`). A regra mora em `utils/moldura.ts` (`perfilDaMoldura`). O snapshot da assinatura nunca entra no HTML do servidor (a borda cacheia as páginas): até ele chegar, quem entrou é `'carregando'`. **Use esse perfil para decidir o que mostrar de carteira**, nunca `isAuthenticated` sozinho.

## 2. A coluna de conteúdo

- `<main>` fica dentro de `.nmo__coluna`, que ocupa o que sobra ao lado da lateral (1176px numa tela de 1440).
- A margem lateral é `--nu-coluna`, redefinida na coluna: `max(clamp(20px, 4vw, 48px), calc((100% - 1080px) / 2))`. Ou seja: **conteúdo de 1080px no máximo, 48px de respiro no computador, 20px no celular**. Toda seção antiga que já usava `padding-inline: var(--nu-coluna)` entrou na régua nova sem mudar.
- Respiro entre seções: o de sempre (`clamp(72px, 8vw, 128px)` nas seções grandes; os quadros usam 64 a 76px entre blocos).
- No celular a coluna tem `padding-bottom: 64px + safe-area` por causa da barra de baixo. Não ponha nada `position: fixed; bottom: 0` sem somar isso.
- Pontos de quebra: **1024px** troca lateral por topo + barra (`@media (max-width: 1023px)`). Dentro dos componentes novos não há outro corte.
- `--nuh-h`, `--nuh-h-normal` e `--nut-h` valem **0px** (tokens.css): não existe barra presa no topo. O que gruda (`position: sticky; top: var(--nuh-h)`) encosta no alto da tela. Em página nova, use `top: 0` direto.
- O `ChatPainel` fica solto por cima da página, preso à direita com 12px de folga (X1ChatPainel): **a página não encolhe mais** ao lado dele. Não reserve espaço para ele.

## 3. O bloco azul

```vue
<script setup lang="ts">
definePageMeta({ azul: true })   // no celular o topo fino vai por cima do azul, em branco
</script>

<template>
  <NuAzul rotulo="Maiores dividend yields">
    <template #linha-topo><NuxtLink to="/rankings">Rankings</NuxtLink> › Dividend yield</template>  <!-- opcional; sem ele, a linha do pregão -->
    <template #acoes>
      <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
      <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
    </template>
    <template #chamada>Maiores dividend yields da B3 em 12 meses</template>
    <template #numero><NuAzulNumero tag="h1" valor="43,7" sufixo="%" rotulo="…" /></template>
    <template #lado>…texto e botões ao lado do número…</template>
    <template #linha><NuAzulLinha … /></template>
  </NuAzul>
</template>
<!-- a caixa encaixada (<NuConversa encaixada />) só no Início e na Carteira; nas outras, :encaixe="false" -->
```

`NuAzul` (`components/nu/NuAzul.vue`)

| Prop | Padrão | |
|---|---|---|
| `rotulo` | obrigatório | aria-label da seção |
| `linha` | linha do pregão | texto da linha de cima ("Sexta, 4 de dezembro. Pregão fechado."); `false` tira |
| `encaixe` | `true` | reserva 64px no pé (44 no celular) para a `NuConversa encaixada` subir |
| `compacto` | `false` | pé um pouco maior, para telas sem a linha do dia |
| `topoNoCelular` | `false` | no celular a linha de cima some (os botões dela moram no topo fino); `true` mantém o texto |
| `acoesNoCelular` | `false` | mantém a linha de cima **e** o `#acoes` no celular, com botões de 36px (K1Carteira_cel: título e botões na mesma linha) |

O `.naz__dentro` é um contêiner (`container-type: inline-size`): dentro do azul, meça pela coluna com `cqi` (1080px de coluna = 100cqi no computador), nunca por `vw` (entre 1024 e ~1300px a lateral come 264px e o `vw` estoura).

Slots: `linha-topo`, `acoes`, `chamada`, `numero`, `lado`, default (abaixo do número, dentro da coluna) e `linha` (de borda a borda). Botões no `#acoes`: classes `.naz-botao` (fantasma) e `.naz-botao--branco`. A margem interna é `--naz-g` (48px no computador, 20 no celular). O azul vai de borda a borda da coluna: **não ponha o NuAzul dentro de um contêiner com padding**.

`NuAzulNumero`: `valor` (já formatado: "437,17", "−0,24%"), `moeda`, `sinal` (`+`/`−`), `seta` (`▲`/`▼`), `sufixo`, `tom` (`alta`/`queda`/`neutro`), `tag` (`h1`/`p`/`span`, padrão `p`; **a página decide quem é o H1**), `rotulo`, `maximo` (px na coluna cheia, padrão 156) e `minimo` (px no celular, padrão 72). Tamanho `clamp(minimo, maximo/10,8 cqi, maximo)`: 156px na coluna de 1080, e encolhe com a coluna (não com a tela). O K1 usa `:maximo="124" :minimo="50"`.

`NuAzulLinha`: `serie: {t, v}[]`, `referencia` (a tracejada), `marcas: {t, rotulo, valor?, dir?, ticker?, logo?, lado?}[]` (etiqueta branca com a logo do ativo, presa ao ponto mais perto de `t`), `inicio`, `fim` (legendas do pé), `rotulo` (o resumo para leitor de tela), `progresso` (fração da largura; .96 = dia inteiro), `aoVivo` (ponto que pulsa), `carregando` (esqueleto). Altura `--nal-h`: 137px no computador, 96 no celular. `linhaDoIbov(bolsa.intradia)` (utils/moldura.ts) já converte o pregão minuto a minuto da `useBolsaDoDia()`.

Animações: as dos quadros, em `base.css`, como classes globais com o mesmo tempo e curva: `.nu-t4-in`, `.nu-t4-num`, `.nu-t4-draw`, `.nu-t4-fade`, `.nu-t4-pop`, `.nu-t4-pulse`, `.nu-t4-glow`, `.nu-t4-tick` (os tracinhos que sobem do pé, a régua do R1Rankings), `.nu-cv-spin`, `.nu-cv-caret`, `.nu-cv-swap`, `.nu-cv-send`. O atraso vem de quem usa (`style="animation-delay: .45s"`). Todas param com `prefers-reduced-motion`. Tudo sai no HTML do servidor: nada de `v-revelar` nem IntersectionObserver dentro do azul.

## 4. A conversa: a caixa no Início e na Carteira, o lançador no canto no resto (08/12/2026)

O dono (08/12): "prefiro que nessas telas que não são a carteira nem o início o chat fique sempre no canto inferior direito e tenha uma animação para quando eu abrir o chat maior ou para quando clicar num ativo". A regra:

- **Início (`/`) e Carteira (`/carteira`, e a `/dev/carteira-k1`)**: `<NuConversa encaixada />` logo depois do `NuAzul` (caixa de duas linhas, 820px no máximo, centrada, subindo 56px sobre o azul; 36px no celular). Só eles usam o `encaixe` do `NuAzul`.
- **Todas as outras páginas**: nenhuma caixa em linha. A conversa é o lançador do canto (`ChatCanto`, montado no layout). A variante `linha` da `NuConversa` e a conversa de reserva da moldura saíram. Os topos azuis dessas páginas usam `:encaixe="false"`.
- **Sem lançador**: `/conversa` (a tela cheia), `/busca`, `/login`, `/assinar`, `/conta`, `/avisos`, os textos legais, e enquanto o quiz, a folha de conta ou o gate da assinatura estão abertos. A regra de rota: `temLancadorDaConversa(path)` (utils/moldura.ts).

**O que a página oferece à conversa** ela registra no cliente, nunca no HTML (a borda cacheia):

```ts
useChatDaPagina(() => ({
  contexto: { rotulo: 'Os rankings', icone: 'rankings', chat: { id, tipo, rotulo, texto, rota } }, // vai anexado ao abrir pelo lançador
  sugestoes: ['O que é o Aportou Score?'],   // até 3, no vazio do painel (sem registro: as da rota)
  rascunho: pergunta.value,                   // opcional: entra no campo sem enviar, só com o campo vazio
}))
```

`CalcPaginaAzul` já registra (a conta, as sugestões e a pergunta escrita a partir do resultado), assim como `DividendosTopo` (prop `perguntas`), os rankings, a agenda, o ativo, a preço teto, a tese e o guia. O lançador só abre o painel: o envio passa pelos portões de sempre (`useChatPainel().perguntar`, no painel).

**O lançador** (`components/chat/ChatCanto.vue`): no repouso, a pílula branca "Pergunte à Aportou" com a sombra de folha e a marca na ponta direita, a 16px do canto (as mesmas margens do cartão do ativo e da gaveta da carteira); o anel que gira e o brilho da caixa de conversa acendem no hover e no foco. No celular (< 1024px), só a bolinha de 52px, 16px acima da barra de baixo. Ele sobe acima de qualquer elemento marcado com `data-preso-no-pe` (o "Receber o resumo diário" da agenda do mês no celular): quem prende um botão no pé marca o elemento.

**A coreografia** (só `transform` e `opacity`):

- *Abrir*: uma forma branca sai do retângulo da pílula e vira o retângulo do painel em 340ms (`cubic-bezier(.32, .72, 0, 1)`, da família da `--nu-ease-saida`), ancorada no canto. A forma são duas barras que esticam e quatro cantos redondos que só andam: os cantos ficam redondos o caminho todo, sem elipse esticada. A pílula some em 120ms por cima dela; o conteúdo do painel entra por opacidade a partir de 180ms (`.cpn-morfo`). O foco vai ao campo (no computador; no celular o teclado não sobe sozinho).
- *Fechar* (X ou Esc): o conteúdo some em 110ms e a forma volta do painel à pílula em 280ms (`--nu-ease-cor`); a pílula acende no fim e o foco volta a ela.
- *Clicar num ativo* (o lançador no repouso): a janelinha (`EspiarAtivo`) cresce do canto (escala .94 → 1 a partir do canto inferior direito, 360ms, `--nu-ease-saida`) e, no mesmo tempo e curva, a pílula encolhe até a bolinha (o meio encolhe, a tampa esquerda anda até a direita, o texto sai) e sobe por trás do cartão até ficar 12px acima dele. Se o cartão não deixa lugar em cima, a bolinha fica à esquerda dele. Fechou o cartão, ela desce e volta a ser pílula. No celular a janelinha é a folha do pé: a bolinha sai enquanto ela está aberta.
- *"Perguntar sobre X"*: o retângulo do cartão é a origem da forma (`useChatPainel().origem`): o cartão some num fade de 140ms por cima dela e a forma cresce até o painel, com o ativo anexado. Um elemento vira o outro; nada pisca.
- *Com o painel aberto, clicar num ativo*: no computador o clique na página anexa o pedaço (o cursor mágico do `ChatSeletor`, como antes); um ativo citado dentro da conversa (ou num aparelho de toque) abre a janelinha à esquerda do painel (`direitaDoCartao`), com a mesma entrada do canto.
- *Movimento reduzido*: sem forma; o painel e o cartão aparecem e somem num fade curto.
- A gaveta do ativo na Carteira (`K1Gaveta`) mora no mesmo canto, mas a Carteira não tem lançador.

`NuConversa` (`components/nu/NuConversa.vue`), para o Início, a Carteira e a /conversa

| Prop | Padrão | |
|---|---|---|
| `encaixada` | `false` | sobe sobre o pé do NuAzul |
| `largura` | `820` | largura máxima da caixa (px) |
| `contexto` | da rota | `{ rotulo, icone?, ticker?, chat? }`: o chip do seletor. `chat` (um `ContextoDoChat`) vai junto da pergunta enquanto ele estiver escolhido |
| `placeholder` | "Pergunte sobre o seu dinheiro" (assina) / "Pergunte à Aportou" | |
| `exemplos` | `[]` | frases que trocam no campo vazio (até 3) |
| `sugestoes` | da rota | `{ texto, ticker?, icone? }[]`; `false` tira. Até 3, embaixo; no celular, fileira que rola na encaixada e pilha na solta |
| `whatsapp` | `true` | "Continuar no WhatsApp" leva o que foi digitado (`linkDoWhatsapp`) |
| `valor` | `''` | o texto do campo (`v-model:valor`) |

Comportamento: enviar chama `useChatPainel().perguntar()` com os portões de sempre (sem conta → folha de conta com a pergunta guardada; conta sem assinatura → quiz, no ChatPainel; quem assina → o painel abre e manda). O botão fica apagado sem texto, aceso com texto e vira **parar** (`useNuChat().stop()`) enquanto a resposta chega. "Minha carteira" só aparece no seletor para quem assina, e é o padrão no Início e na `/carteira`. O "+" abre o painel para anexar um pedaço da página (o cursor mágico do `ChatSeletor`). O "Continuar no WhatsApp" segue dentro do painel (`ChatComposer`).

## 5. Tokens novos (tokens.css, bloco "A moldura nova")

Cores que as telas repetiam (07/12): `--nu-linha-marcada` (#F3EBDF, a linha escolhida de uma lista e o fio entre linhas), `--nu-cartao-fio` (#EFE5D7, o fio de dentro dos cartões brancos), `--nu-ciano` (#62C8FF, o ciano das bolinhas da Aportou com `--nu-blue`), `--nu-busca-anel` (o anel do "Buscar" aceso). Antes de escrever um hex, procure: o creme do cartão é `--nu-card`, o do hover/painel `--nu-row-hover`, a faixa `--nu-band`, o fio sobre creme `--nu-cream-line`, o azul claro `--nu-blue-soft`.

Lateral: `--nu-lateral`, `--nu-lateral-w`, `--nu-lateral-fio`, `--nu-lateral-texto`, `--nu-lateral-kbd`. Cartões: `--nu-cartao-anel`, `--nu-cartao-sombra`, `--nu-r-cartao-m` (24), `--nu-r-lateral` (16). Azul: `--nu-azul-fundo`, `--nu-azul-brilho`, `--nu-azul-apoio`, `--nu-azul-alta`, `--nu-azul-queda`, `--nu-azul-botao`, `--nu-azul-botao-hover`, `--nu-azul-botao-fio`, `--nu-azul-tracejada`, `--nu-azul-sombra-numero`, `--nu-azul-sombra-etiqueta`, `--nu-azul-sombra-chamada`, `--nu-azul-ponto-brilho`, `--nu-azul-aviso`. Conversa: `--nu-conversa-fundo`, `--nu-conversa-contorno`, `--nu-conversa-anel`, `--nu-conversa-brilho`, `--nu-conversa-sombra`, `--nu-conversa-sombra-linha`, `--nu-conversa-foco`, `--nu-conversa-fio`, `--nu-conversa-chip`, `--nu-r-conversa`, `--nu-enviar-apagado`, `--nu-enviar-apagado-tinta`, `--nu-enviar-aceso`, `--nu-enviar-sombra`, `--nu-parar-sombra`, `--nu-whatsapp-fundo`, `--nu-whatsapp-tinta`. Os cartões de conteúdo dos quadros (Pede a sua atenção, Proventos) são brancos, raio `--nu-r-cartao-m`, sombra `--nu-cartao-sombra`. Classe global `.nu-sr-only` (só leitor de tela).

## 6. A capa do maximizar

O maximizar da janelinha de espiar (EspiarCapa) desenha o topo do `/asset` enquanto a página carrega com o **mesmo NuAzul** e as medidas do `TopoAzul` (o teste `abrir-ativo` confere as duas listas). Mudou o `TopoAzul`, mude a capa. A capa cobre só a coluna (a lateral fica à vista) e a página que chega por baixo não refaz as entradas (`capaDoMaximizar()`, classe `.taz--da-capa`).

## 7. Regras que continuam

- SEO: `<title>`, metas, H1, JSON-LD e links internos de cada página ficam iguais. O H1 é da página; o número do azul só é `h1` se a página assim decidir e tirar o H1 antigo.
- Hidratação: dado de sessão só no cliente, depois de montar; o perfil sai igual nos dois lados. `onMounted` antes de qualquer `await`.
- Loading é esqueleto. Hover e foco visível em tudo. Números no jeito brasileiro (`reais`, `porcento` em utils/moldura.ts). Sem travessão em texto de interface.

## 8. O que ficou de fora, e por quê

- **Linha do dia da carteira** (ZHomeLogada): não há série intradiária da carteira na API; o Início de quem assina ficou sem linha. O de visitante usa o Ibovespa minuto a minuto (`useBolsaDoDia`). As marcas "Vale / Bradesco" da linha pedem a hora de cada movimento, que a API também não dá.
- **"2 pontos de atenção"** no topo azul: o contador existe no motor de avisos (`useAvisoDaCarteira`), mas a página Início é de outra etapa; não entrou no Início mínimo.
- **Anexar arquivo** (extrato, print, PDF): o chat não recebe arquivo. O "+" abre o painel para anexar um pedaço da página.
- **Sugestões coladas ao campo no foco** (T5, estado 02): não entraram; as sugestões ficam embaixo da caixa (e, fora do Início e da Carteira, no vazio do painel).
- **Atalho de teclado para a conversa**: não havia nenhum (o ⌘K é da busca) e nenhum foi criado.
- **Barra por classe**: vem do `GET /portfolio/today`, que não precifica toda a renda fixa; ela pode faltar na barra.
- **Contas**: quando o `/portfolio/today` falha (rede, 401) o cartão diz "Conecte os seus bancos" igual a quem não tem carteira; não há como distinguir sem mais um pedido.
- **"Mercado"** não tem página própria (o `/mercado` virou a home): o item leva a `/setor` e acende no ativo, nos setores, nos proventos, no Tesouro, nos fundos e nas notícias.
- **Início completo e home do visitante inteira**: outra etapa. O `/` tem só o azul + conversa por cima da home antiga (`HomeAzul`), que sai quando a página nova chegar.
- O topo fino do celular leva a inicial para `/conta` (sem menu): o menu da pessoa (Sair) mora no Explorar.
