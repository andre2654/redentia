# A moldura nova do site (07/12/2026)

O dono aprovou o redesenho do site inteiro no canvas `site-inteiro` e mandou levar a tudo. Este arquivo é o contrato para quem refaz uma página dentro da moldura. Os esboços ficam em `_design-aportou/site-inteiro/` (um `*.dc.html` e uma foto em `png/` por tela).

## 1. O que a moldura já faz (não refaça na página)

`app/layouts/default.vue` monta, para toda página:

| Peça | Onde | O que é |
|---|---|---|
| `MolduraLateral` | computador (≥ 1024px) | creme, 264px, presa à tela: marca, "Buscar ⌘K" (⌘K/Ctrl+K leva à `/busca`), menu curto e o bloco de quem vê |
| `MolduraTopoCel` | celular (< 1024px) | 56px, rola com a página: marca, lupa, inicial (com sessão) ou "Criar conta" |
| `MolduraBarraCel` | celular | presa no pé, 64px + área segura: Início, Carteira (sem sessão: Calculadoras), Explorar, WhatsApp |
| `MolduraExplorar` | celular | folha do Explorar: menu curto que não está na barra + os grupos Ferramentas e Informações do header antigo |
| `NuConversa` de reserva | fim do conteúdo, antes do rodapé | só se a página não declarar `conversaPropria` (ver 4) |
| `NuFooter` | dentro da coluna de conteúdo | o rodapé de sempre (os links que o Google segue) |

Continuam montados: `ConsentBanner` (no alto da coluna), `NuSectionRail` (quem usa `useSectionRail`), `NuRecadoFaixa`, `CadastroFolha`, `NuRecado`, `NuConverse`, `ChatPainel`, `ChatSeletor`, `EspiarAtivo`, `AssinaturaQuiz`.

Saíram do layout: `NuHeader`, `NuMarketTicker` e `ChatBarra`. Os arquivos ficaram no repositório (testes antigos ainda os leem); podem sair numa limpeza.

O bloco de quem vê, na lateral:

- **quem assina**: cartão do Patrimônio (valor, barra por classe, variação do dia, olho, QR + "WhatsApp · Abrir aqui"), Conversas (as 3 mais recentes do `GET /sessions` do chat), Contas (bolinhas do `GET /pluggy/connections`) e o menu da pessoa (Minha carteira, Configurações, Sair);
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
- `ChatPainel` continua encolhendo `.nu-shell` em telas ≥ 1180px.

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
  <div style="padding: 0 var(--nu-coluna)"><NuConversa encaixada /></div>
</template>
```

`NuAzul` (`components/nu/NuAzul.vue`)

| Prop | Padrão | |
|---|---|---|
| `rotulo` | obrigatório | aria-label da seção |
| `linha` | linha do pregão | texto da linha de cima ("Sexta, 4 de dezembro. Pregão fechado."); `false` tira |
| `encaixe` | `true` | reserva 64px no pé (44 no celular) para a `NuConversa encaixada` subir |
| `compacto` | `false` | pé um pouco maior, para telas sem a linha do dia |
| `topoNoCelular` | `false` | no celular a linha de cima some (os botões dela moram no topo fino); `true` mantém o texto |

Slots: `linha-topo`, `acoes`, `chamada`, `numero`, `lado`, default (abaixo do número, dentro da coluna) e `linha` (de borda a borda). Botões no `#acoes`: classes `.naz-botao` (fantasma) e `.naz-botao--branco`. A margem interna é `--naz-g` (48px no computador, 20 no celular). O azul vai de borda a borda da coluna: **não ponha o NuAzul dentro de um contêiner com padding**.

`NuAzulNumero`: `valor` (já formatado: "437,17", "−0,24%"), `moeda`, `sinal` (`+`/`−`), `seta` (`▲`/`▼`), `sufixo`, `tom` (`alta`/`queda`/`neutro`), `tag` (`h1`/`p`/`span`, padrão `p`; **a página decide quem é o H1**), `rotulo`. Tamanho `clamp(72px, 10.8vw, 156px)`.

`NuAzulLinha`: `serie: {t, v}[]`, `referencia` (a tracejada), `marcas: {t, rotulo, valor?, dir?, ticker?, logo?, lado?}[]` (etiqueta branca com a logo do ativo, presa ao ponto mais perto de `t`), `inicio`, `fim` (legendas do pé), `rotulo` (o resumo para leitor de tela), `progresso` (fração da largura; .96 = dia inteiro), `aoVivo` (ponto que pulsa), `carregando` (esqueleto). Altura `--nal-h`: 137px no computador, 96 no celular. `linhaDoIbov(bolsa.intradia)` (utils/moldura.ts) já converte o pregão minuto a minuto da `useBolsaDoDia()`.

Animações: as dos quadros, em `base.css`, como classes globais com o mesmo tempo e curva: `.nu-t4-in`, `.nu-t4-num`, `.nu-t4-draw`, `.nu-t4-fade`, `.nu-t4-pop`, `.nu-t4-pulse`, `.nu-t4-glow`, `.nu-cv-spin`, `.nu-cv-caret`, `.nu-cv-swap`, `.nu-cv-send`. O atraso vem de quem usa (`style="animation-delay: .45s"`). Todas param com `prefers-reduced-motion`. Tudo sai no HTML do servidor: nada de `v-revelar` nem IntersectionObserver dentro do azul.

## 4. A caixa de conversa

A barra flutuante saiu. A conversa mora **dentro** da página, onde a página põe:

- tela com azul: logo depois do `NuAzul`, `<NuConversa encaixada />` (caixa de duas linhas, 820px no máximo, centrada, subindo 56px sobre o azul; 36px no celular);
- telas sem azul (R1Rankings, D1Dividendos): `<NuConversa variante="linha" :contexto="…" :exemplos="…" />`, uma linha de 56px na largura da coluna, depois da tabela principal, com uma sugestão ao lado;
- A1Ativo e ZPrecoTeto: a caixa (`variante="caixa"`) logo abaixo do bloco de cima, com `:largura="768"` ou menos (o T5 pede de 616 a 768 nas telas sem azul).

Quem põe a própria caixa declara `definePageMeta({ conversaPropria: true })`. Sem isso a moldura põe uma de reserva (`variante="linha"`, sugestões da rota) entre o conteúdo e o rodapé; ela some no login, no `/assinar` e na `/busca`.

`NuConversa` (`components/nu/NuConversa.vue`)

| Prop | Padrão | |
|---|---|---|
| `variante` | `caixa` | `caixa` (duas linhas) ou `linha` (uma linha) |
| `encaixada` | `false` | sobe sobre o pé do NuAzul |
| `largura` | `820` | largura máxima da caixa (px) |
| `contexto` | da rota | `{ rotulo, icone?, ticker?, chat? }`: o chip do seletor. `chat` (um `ContextoDoChat`) vai junto da pergunta enquanto ele estiver escolhido. Sem prop: o ticker da rota, senão "Mercado" |
| `placeholder` | "Pergunte sobre o seu dinheiro" (assina) / "Pergunte à Aportou" | |
| `exemplos` | `[]` | frases que trocam no campo vazio (até 3) |
| `sugestoes` | da rota | `{ texto, ticker?, icone? }[]`; `false` tira. 3 na caixa, 1 na linha |
| `whatsapp` | `true` | "Continuar no WhatsApp" leva o que foi digitado (`linkDoWhatsapp`) |

Comportamento: enviar chama `useChatPainel().perguntar()` com os portões de sempre (sem conta → folha de conta com a pergunta guardada; conta sem assinatura → quiz, no ChatPainel; quem assina → o painel abre e manda). O botão fica apagado sem texto, aceso com texto e vira **parar** (`useNuChat().stop()`) enquanto a resposta chega. "Minha carteira" só aparece no seletor para quem assina, e é o padrão no Início e na `/carteira`. O "+" abre o painel para anexar um pedaço da página (o cursor mágico do `ChatSeletor`).

## 5. Tokens novos (tokens.css, bloco "A moldura nova")

Lateral: `--nu-lateral`, `--nu-lateral-w`, `--nu-lateral-fio`, `--nu-lateral-texto`, `--nu-lateral-kbd`. Cartões: `--nu-cartao-anel`, `--nu-cartao-sombra`, `--nu-r-cartao-m` (24), `--nu-r-lateral` (16). Azul: `--nu-azul-fundo`, `--nu-azul-brilho`, `--nu-azul-apoio`, `--nu-azul-alta`, `--nu-azul-queda`, `--nu-azul-botao`, `--nu-azul-botao-hover`, `--nu-azul-botao-fio`, `--nu-azul-tracejada`, `--nu-azul-sombra-numero`, `--nu-azul-sombra-etiqueta`, `--nu-azul-sombra-chamada`, `--nu-azul-ponto-brilho`, `--nu-azul-aviso`. Conversa: `--nu-conversa-fundo`, `--nu-conversa-contorno`, `--nu-conversa-anel`, `--nu-conversa-brilho`, `--nu-conversa-sombra`, `--nu-conversa-sombra-linha`, `--nu-conversa-foco`, `--nu-conversa-fio`, `--nu-conversa-chip`, `--nu-r-conversa`, `--nu-enviar-apagado`, `--nu-enviar-apagado-tinta`, `--nu-enviar-aceso`, `--nu-enviar-sombra`, `--nu-parar-sombra`, `--nu-whatsapp-fundo`, `--nu-whatsapp-tinta`. Os cartões de conteúdo dos quadros (Pede a sua atenção, Proventos) são brancos, raio `--nu-r-cartao-m`, sombra `--nu-cartao-sombra`. Classe global `.nu-sr-only` (só leitor de tela).

## 6. Regras que continuam

- SEO: `<title>`, metas, H1, JSON-LD e links internos de cada página ficam iguais. O H1 é da página; o número do azul só é `h1` se a página assim decidir e tirar o H1 antigo.
- Hidratação: dado de sessão só no cliente, depois de montar; o perfil sai igual nos dois lados. `onMounted` antes de qualquer `await`.
- Loading é esqueleto. Hover e foco visível em tudo. Números no jeito brasileiro (`reais`, `porcento` em utils/moldura.ts). Sem travessão em texto de interface.

## 7. O que ficou de fora, e por quê

- **Linha do dia da carteira** (ZHomeLogada): não há série intradiária da carteira na API; o Início de quem assina ficou sem linha. O de visitante usa o Ibovespa minuto a minuto (`useBolsaDoDia`). As marcas "Vale / Bradesco" da linha pedem a hora de cada movimento, que a API também não dá.
- **"2 pontos de atenção"** no topo azul: o contador existe no motor de avisos (`useAvisoDaCarteira`), mas a página Início é de outra etapa; não entrou no Início mínimo.
- **Anexar arquivo** (extrato, print, PDF): o chat não recebe arquivo. O "+" abre o painel para anexar um pedaço da página.
- **Sugestões coladas ao campo no foco** (T5, estado 02): não entraram; as sugestões ficam embaixo (caixa) ou ao lado (linha).
- **Barra por classe**: vem do `GET /portfolio/today`, que não precifica toda a renda fixa; ela pode faltar na barra.
- **Contas**: quando o `/portfolio/today` falha (rede, 401) o cartão diz "Conecte os seus bancos" igual a quem não tem carteira; não há como distinguir sem mais um pedido.
- **"Mercado"** não tem página própria (o `/mercado` virou a home): o item leva a `/setor` e acende no ativo, nos setores, nos proventos, no Tesouro, nos fundos e nas notícias.
- **Início completo e home do visitante inteira**: outra etapa. O `/` tem só o azul + conversa por cima da home antiga (`HomeAzul`), que sai quando a página nova chegar.
- O topo fino do celular leva a inicial para `/conta` (sem menu): o menu da pessoa (Sair) mora no Explorar.
