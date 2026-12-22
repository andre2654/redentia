# SEO do redesign B2C

## Ponto de partida em 17 de dezembro de 2026

Search Console, pesquisa Web de 9 a 15 de dezembro contra 2 a 8 de dezembro. Soma das linhas de páginas exportadas da Aportou e das famílias B2C antigas da Redentia. Uma mesma busca pode gerar impressões em várias páginas. Os totais podem diferir da visão agregada por propriedade.

| Grupo | Cliques anteriores → atuais | Impressões anteriores → atuais | CTR anterior → atual |
| --- | ---: | ---: | ---: |
| B2C | 117 → 87 | 19.244 → 19.026 | 0,61% → 0,46% |
| Preço Teto | 64 → 36 | 1.247 → 1.003 | 5,13% → 3,59% |
| Principal | 23 → 18 | 225 → 248 | 10,22% → 7,26% |
| Páginas por ativo | 31 → 15 | 978 → 716 | 3,17% → 2,09% |
| B2C sem Preço Teto | 53 → 51 | 17.997 → 18.023 | 0,29% → 0,28% |

A posição média da principal melhorou de 8,1 para 5,4 enquanto o CTR caiu. A intenção era manter o título e o H1 durante a janela de observação, mas a versão que subiu em 17/12 encurtou o H1 da principal e o das páginas por ativo. Os textos de antes voltaram em 22/12. Em 13/12, 324 endereços de Preço Teto constavam nas listas de exclusão. Desses, 215 estavam descobertos e 96 apareciam com noindex histórico. O relatório do Google pode refletir respostas antigas. Antes de alterar robots, comparar o HTML de hoje e a data do último rastreio.

## O que acompanhar

- Em Preço Teto, acompanhar a principal, os métodos e os ativos separadamente. Conferir as páginas descobertas, a canonical escolhida pelo Google e a data do rastreio nos casos de noindex. Manter os cinco lotes abertos e os critérios de cobertura. Atualizar as exceções em `app/content/seo/preco-teto-indexaveis.ts` quando a página voltar a ter dados suficientes e responder 200 de forma estável. Erro transitório de serviço não justifica excluir uma página.
- CDI, Selic, Juros Compostos e Quanto Investir somaram 3.511 impressões e zero cliques no último período. Comparar cliques, CTR e posição por página e por dispositivo depois do novo rastreio. Separar as buscas por valor, por taxa e por prazo antes de atribuir variações a títulos ou descrições.
- Acompanhar também o uso da calculadora e o início de cadastro por página de entrada. A simulação local usa dados de demonstração e bloqueia gravações. Não mede conversão.
- Registrar o dia em que a versão entrar no ar. Usar duas semanas completas anteriores e posteriores, com os mesmos dias da semana. Conferir se houve mudança de demanda ou de posição média antes de interpretar o CTR.

## Reproduzir a leitura

Exporte os ZIPs da aba Páginas em português, com comparação de datas ativa e filtros iguais nas duas propriedades. Use a mesma data de extração para recortes relativos. O comando lê os dois arquivos localmente, sem credenciais. A ordem importa.

```sh
python3 scripts/gsc-b2c.py aportou.zip redentia.zip
```

A coluna de posição é ponderada pelas impressões. O traço indica ausência de impressões nas linhas disponíveis. A raiz da Redentia, os subdomínios de terceiros e as páginas B2B ficam de fora. Os arquivos exportados e as credenciais ficam fora do repositório.

Para acompanhar as consultas de Preço Teto por semanas fechadas, com acesso de leitura às duas propriedades, use `node scripts/gsc-preco-teto.mjs --sem-cadastros`. Essa janela de segunda a domingo difere da comparação móvel acima.

## Limites da integração

A comparação da branch com `origin/redentia-v2` cobre o conteúdo público de busca, inclusive a agenda de dividendos com pagamentos a confirmar. O acesso e o checkout do WhatsApp foram integrados no redesign local. As rotas privadas `/verificar-whatsapp` e `/checkout-whatsapp` ficam fora da indexação e do cache. A confirmação do número e a abertura do pagamento exigem ações separadas. A validação com serviços reais ainda depende de homologação. A integração com a versão de produção preserva o acesso à primeira leitura do WhatsApp no Início e a ressalva sobre proventos previstos na Carteira. Este trabalho não envia URLs aos buscadores, não altera o backend e não publica o site.

## Conferência local de 17/12

O índice de produção consultado tinha 11 mapas com 2.980 endereços. Na cópia de reserva do redesign, dez mapas coincidiram integralmente com as listas publicadas. O de Preço Teto preservou 523 das 524 URLs. Saiu SCAR3, que retornava 404, e entrou BGIP3, com resposta 200 e canonical própria. O total depende da elegibilidade verificada no próximo build. Os dados públicos de hoje podem mudar.

| Família | URLs no preview |
| --- | ---: |
| Páginas | 44 |
| Calculadoras e cenários | 35 |
| Rankings | 27 |
| Setores | 12 |
| Teses | 10 |
| Tesouro | 60 |
| Dividendos | 1.052 |
| Imposto de Renda | 262 |
| Quanto rende | 73 |
| Preço Teto por ativo | 524 |
| Ativos | 881 |

A comparação dos mapas verifica os endereços. A inspeção individual do HTML inicial cobriu as 35 páginas do mapa de calculadoras, incluindo cenários, métodos e planilha. Todas responderam 200, com um H1, descrição, canonical própria e JSON-LD legível. A validação sintática do JSON não comprova a elegibilidade para resultados avançados no Google.

A cópia de reserva foi atualizada a partir dos mapas públicos, dos registros locais de calculadoras e de Preço Teto e do inventário anterior das famílias mantidas apenas para o catálogo. Ao renovar, uma seção ausente ou uma fonte essencial sem dados pode impedir que o grupo substitua a última cópia completa. Nesse caso, verificar a disponibilidade de agenda, criptoativos, históricos e Tesouro antes de concluir que a cobertura mudou. Conferir o índice servido de novo após a renovação e repetir a comparação com os dados do ambiente de publicação.

Em uma geração isolada sem acesso ao backend, o processo preservou as cópias de teses, Tesouro, dividendos, quanto rende e ativos. Em particular, rejeitou os resultados parciais de 62 URLs de dividendos e 12 de quanto rende. O índice terminou com os 11 mapas. A verificação usou arquivos temporários e não enviou dados aos buscadores.
