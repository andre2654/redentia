# Aportou mais veloz · implementação de 17/12/2026

O trabalho está em três branches locais. A referência visual e de SEO é o redesenho da Aportou no commit 45a05af2. Os testes foram feitos em builds locais, com APIs simuladas no navegador e PostgreSQL 16 isolado nos testes de banco.

| Repositório | Branch | Base | Implementação |
|---|---|---|---|
| Frontend | `perf/aportou-veloz-web` | `45a05af2` | Nuxt, ativos, ferramentas, jornadas privadas, chat, acessibilidade e medições |
| Backend | `perf/aportou-veloz-api` | `b0a69b1` | Laravel, sessões, autorização, agregados, cache, dados públicos, filas e WhatsApp |
| chat-service | `perf/aportou-veloz-chat` | `88db618` | Contexto, paginação do histórico e limite de tempo compartilhado |

## O resultado para quem usa

| Medida local | Base | Candidato | Como interpretar |
|---|---:|---:|---|
| Primeiro quadro com Preço Teto | 5.688 ms | 564 ms | Mediana de cinco aberturas por versão |
| LCP na mesma janela | 5.508 ms | 600 ms | Observação no Chrome até o primeiro toque |
| Soma dos deslocamentos sem interação | 0,11301 | 0 | Janela da calculadora, sem extrapolar para o CLS de campo |
| JS da home móvel | 1.367.298 B | 989.612 B | Soma dos recursos JS decodificados |
| JS do índice de calculadoras móvel | 1.995.887 B | 967.778 B | Mesma janela e dispositivo |
| JS mediano em 14 páginas móveis | 1.397.592 B | 1.035.062 B | Cerca de 26% a menos |
| CSS embutido mediano nas mesmas páginas | 246.912 | 119.813 | Caracteres, cerca de 51% a menos |
| Carteira conectada, chamadas diretas essenciais do servidor | 11 | 2 | Acesso e abertura. O índice da bolsa é uma dependência à parte |
| Carteira, respostas à abertura no navegador | 21 | 7 | Em 390 e 1.440 px com quatro instituições de exemplo |
| Carteira, acumulado depois de rolar | 31 | 8 | Inclui a abertura e a consulta de detalhes |
| Consultas para listar quatro bancos | 10 | 2 | Caso sintético em PostgreSQL |
| Linhas de preços de cripto entregues à aplicação | 20.000 | 20 | Dez moedas com mil observações cada, mesmos pares de preços |

Os **1.000×** medem a redução de linhas entregues em um caso de banco. Cada tela também gasta tempo em rede, consultas, CPU e pintura. A base móvel original do diagnóstico público foi medida em outra rede e com outra origem. A tabela usa somente a comparação local entre versões.

- [Cinco aberturas por build](preco-teto.csv) com Chrome a 390 × 844, latência emulada de 90 ms, 4 Mbps, CPU limitada em 4×, contexto novo, relógio e cotação fixos. Em cada abertura do candidato o primeiro toque focou o seletor, uma busca por ITUB devolveu ITUB4 e o catálogo foi solicitado uma única vez após o gesto.
- [HTML e navegador em 30 comparações](publico.csv) com movimento reduzido, 600 ms depois de DOMContentLoaded e fontes prontas. O volume inclui downloads antecipados. A unidade é tamanho decodificado, que difere dos bytes comprimidos na rede. A comparação de Preço Teto nesse arquivo usa a origem de homologação sem cobertura. O CSV específico acima cobre a resposta com preço.
- [Jornadas privadas com fontes parciais](privado.csv) com as mesmas respostas simuladas nos dois builds. Os totais contam respostas de API, inclusive 404. A coluna de falhas evita confundir ausência de uma fonte do simulador com latência. As janelas foram 1.950 ms na abertura e mais seis rolagens na Carteira. Também há [uma segunda passagem com os serviços auxiliares simulados](privado-fontes.csv).

## Decisões que afetam a interpretação

**Preço Teto.** A estimativa automática adotou o mesmo contrato da página por ativo. Usa data de direito para proventos de renda, exclui devolução de capital, confere a soma com o DY e mantém a precisão no cálculo. Com a cotação fixa de R$ 38,41 do ITUB4 em 17/12, a página geral mostrava R$ 43,02. Agora as duas mostram R$ 30,57. É uma mudança de resultado com base identificada. Edição manual, exemplos e links parametrizados conservam os valores informados e ficam fora do cache compartilhado. A tela ainda pode calcular com dados parciais quando existe método válido.

**Visual.** Mantivemos a identidade e a estrutura das telas. A barra de chat sai temporariamente da frente do botão de WhatsApp ao haver sobreposição. O toque foi conferido em 390 × 844 e 393 × 852 e a barra voltou após rolar. A espera da calculadora reserva o espaço dos métodos no celular. No comparativo móvel da home, 7,49% dos pixels diferiram com essa correção. Nas demais capturas públicas comparáveis a diferença ficou em até 0,08% com tolerância de 10 por canal. A tela de erro de Notícias fica fora desse cálculo. Nas 14 capturas privadas do build 4, a maior diferença foi 1,12% no Início desktop, na animação do mar. O build seguinte repetiu os fluxos e as contagens.

**Busca orgânica.** A raiz e páginas com sessão continuam protegidas contra cache compartilhado. O teste de 14 rotas em duas larguras comparou título, descrição, canonical, robots, X-Robots-Tag, H1, JSON-LD e links em main. As 28 comparações mantiveram esses campos no HTML e no navegador, sem exceções de JS ou transbordamento horizontal. Cabeçalho, H1 e main mantiveram suas caixas arredondadas em pixels. Essa amostra não cobre a indexação de todas as URLs. A 15ª rota testou a falha das duas fontes de Notícias. O antigo 200 vazio deu lugar a 503 com no-store e Retry-After de 120 s. Fonte válida vazia continua 200. Teste independente conferiu oito notícias e ItemList, 404, 410, 301, 429 e 5xx de perfil, visita anônima e alternância de cookies.

## O que mudou em cada jornada

- **Navegação e descoberta.** Busca com texto normalizado, fichas compactas de guias e glossário e importação do corpo por slug. O manifesto evita antecipar outros artigos. No Open Finance, as sugestões de prefetch do HTML caíram de 57 para 36. A home passou de três leituras da régua para zero com menu fechado. O menu recebe as três ao abrir. Quiz, cadastro, espiar ativo e painel de chat carregam sob demanda e recuperam o foco. Figurinhas pequenas têm variantes leves e conservam a opção estática.
- **Dados públicos.** O SSR compartilha os insumos das calculadoras. O setor entrega a média resumida. Um perfil transitório deixa de virar ausência de ativo. Notícias paginam por data e identificador. O ranking entrega posição e tamanho da edição. A nota visível continua calculada sobre a mesma lista de até cem empresas. A agenda compacta preservou 571 proventos e a tese preservou 40 estudos na reserialização da amostra. O estado da agenda caiu de 151.585 para 74.560 bytes e o de Teses de 556.832 para 517.612. A remoção de escopo CSS repetido na agenda poupou cerca de 279 KB de marcação decodificada.
- **Publicação de dados.** A receita de dividendos e a elegibilidade dos sitemaps usam leituras em lote com data de São Paulo e precisão por grupo de pagamento. Leituras antigas ou ambíguas recorrem ao histórico individual. A poda editorial continua vigente. Séries de juros mantêm a fonte alternativa. A API prepara rankings e dividendos a cada dez minutos e tenta atualizar as séries de taxas a cada hora. Um teste cobre a expiração às 00h00, inclusive durante a revalidação.
- **Carteira e conta.** A abertura privada reúne a primeira leitura após autorizar o acesso. Os detalhes chegam em lotes. Um 503 do lote não provoca uma sequência de pedidos individuais. As análises de P/L, cadeia de fornecedores e exposição usam escopo por usuário. As projeções comparam versões antes de entregar os caminhos. A simulação mantém semente e resolução. Perfil, preferências, PIN, consentimento de WhatsApp e estado da conexão evitam leituras redundantes. A conta passou de três leituras bem-sucedidas de preferências para uma, e Avisos de duas para uma.
- **Banco e filas.** Busca dos últimos dois preços, títulos públicos em lote, fotografia reaproveitada, correlação por somas diárias, visão versionada e recálculo protegido por bloqueio. Após sincronização ou mudança de fotografia, a fila pode preparar a visão. O primeiro acesso sem cache ainda depende desse cálculo. Os históricos independentes usam concorrência limitada, com negociações antes das posições.
- **Conversa.** O serviço lê o contexto em blocos preservando turnos e ferramentas. O painel pagina com âncora, compartilha a primeira listagem e agrupa texto e rolagem por quadro. O WhatsApp propaga o prazo restante e mede reação, conclusão, aceite e entrega separadamente. O diagnóstico agregado é `php artisan whatsapp:tempos --horas=24`.
- **Observação.** Server-Timing registra a resposta Nuxt e as duas leituras do Benchmark IA. Marcas locais cobrem navegação, pesquisa, saldo, simulação, conexão e conversa. Web Vitals carrega após consentimento. O evento usa família de rota, métrica e valor arredondado, com CLS em milésimos. A instrumentação evita conteúdo da consulta, valores da carteira e URLs privadas.

## Verificação e limites

A segunda rodada privada completou 12 combinações de tela e largura em cada build, sem respostas HTTP de erro. As reduções permaneceram iguais. O simulador representa dados disponíveis ou ausência válida de cobertura, sem usar credenciais, bancos ou pagamentos reais.

| Componente | Validação | Resultado |
|---|---|---|
| Web | Build Nuxt otimizado e scripts de verificação | Build concluído, contrato SSR, gestos e comparador aprovados. Nove fluxos privados passaram |
| Web | Seis arquivos selecionados de SEO, cálculos e assinatura | 72 de 72 |
| Web | Todos os testes da aplicação | 1.271 aprovados, zero falhas, zero ignorados. O primeiro candidato tinha 31 falhas em 1.262 testes |
| Web | vue-tsc sobre o app | Zero erros no app e no projeto completo. O primeiro candidato tinha 210 erros no app |
| API | Suíte ampla em PHP 8.3 e PostgreSQL 16 | 2.277 casos, quatro ignorados, 112.631 asserções, zero falhas. Rodagem anterior aos últimos ajustes de mercado |
| API | Repetição final dos 23 arquivos de testes alterados | 224 aprovados, 2.834 asserções. Inclui expiração do cache, escopo bancário e consentimento |
| Chat | Bun e verificação de tipos | 1.777 testes aprovados e tipos válidos |

### Revisão do front após as otimizações

Comparação entre `ab6da7b0` e `d9706a2c`. Os testes passaram a verificar componentes, textos e links do redesenho. Os nove casos adicionais incluem renderização Vue, saldo oculto, consulta por B3SA3 e prazo da meta de dividendos ao salvar. A folha de cadastro recebe o prazo em anos e meses do gráfico. As fórmulas, os estilos e os metadados das páginas foram preservados.

O comando `npm run typecheck` verifica a aplicação, o Nitro, o código compartilhado e a configuração de build. O projeto mantém o modo estrito. 181 dos 210 diagnósticos iniciais envolviam imports relativos com extensão TypeScript, usados também nos testes executados pelo Node. Os demais envolviam declarações do Node, contratos de dados e casos de ausência. O Nuxt ainda exibe avisos de nomes duplicados nos imports automáticos que já constavam no build anterior.

A [conferência de 25 endereços em duas larguras](revisao-front.csv) usou os dois builds locais com os mesmos dados de exemplo. Mantiveram-se status, título, descrição, H1, canonical, robots, X-Robots-Tag, JSON-LD e links de main, antes e depois da hidratação. Em Notícias no desktop, uma primeira captura divergiu 44 px durante a carga da régua. As duas repetições após estabilizar a rede coincidiram. Os nove fluxos privados passaram novamente. Nas 12 navegações privadas medidas, as contagens de chamadas foram idênticas e as 14 capturas diferiram em até 0,011% dos pixels com tolerância de 10 por canal.

O build de laboratório executou Nuxt diretamente para isolar a rede. A rotina editorial que atualiza os sitemaps com dados reais e o ambiente da CDN ficaram fora do ensaio.

### Repetir em ambiente local

Usar Node com suporte a TypeScript nativo, dependências do lockfile e um Chrome acessível por `CHROME`. Os scripts de navegador usam `playwright-core` local, que pode estar em `NODE_PATH`. O servidor de homologação precisa das portas 3696 a 3698 livres. As variáveis abaixo mantêm os serviços no loopback. Executar na raiz do Frontend.

```sh
export NUXT_TELEMETRY_DISABLED=1
export NUXT_BACKEND_URL=http://127.0.0.1:3698/api
export NUXT_BACKEND_DIRECT_BASE="$NUXT_BACKEND_URL"
export NUXT_CHAT_SERVICE_URL=http://127.0.0.1:3698/api/chat
export NITRO_HOST=127.0.0.1 NITRO_PORT=39146 PORTA_NUXT=39146
npm ci
npm run typecheck
npm test
node_modules/.bin/nuxt build
node scripts/desempenho/contrato-ssr.mjs
node scripts/desempenho/preco-teto-mobile.cjs
node --test tests/{preco-teto-indexavel,seo-sitemap,acoes-dividendos,proventos-links,sem-dado-inventado-em-producao,assinatura}.test.ts
```

Em dois terminais com as mesmas variáveis, manter `DEMO_FONTES=1 node scripts/homologacao-visual/servidor.mjs` e `node .output/server/index.mjs` em execução. Rodar os comandos a seguir. Para repetir com fontes ausentes, retirar DEMO_FONTES ao iniciar o simulador. A última linha pressupõe um segundo build da base na porta 39142 apontado para a mesma origem simulada.

```sh
node scripts/homologacao-visual/testar-carteira.cjs
node scripts/homologacao-visual/testar-carteira.cjs --medir
node scripts/desempenho/gestos.cjs 39146
node scripts/desempenho/comparar.cjs 39142 39146
```

Os testes da API devem usar banco descartável. No Backend, rodar `vendor/bin/phpunit --do-not-cache-result`. No chat-service, rodar a suíte com Bun. As contagens acima não somam subconjuntos já incluídos nas suítes maiores.

### Sequência de validação antes de publicar

1. Em prévia, validar API e serviço de chat com os clientes antigos e novos. Conferir o agendador Laravel, fila assíncrona, cache compartilhado com bloqueios, fuso de São Paulo e limites dos provedores. Testar o ciclo completo com 0, 1 e 4 bancos e diferentes tamanhos de carteira. As variáveis `PLUGGY_HISTORICOS_EM_PARALELO` e `MALVO_HISTORICOS_EM_PARALELO` admitem 1 para voltar ao processamento em série.
2. Validar o front por família. Repetir em prévia os testes sem sessão, conta A, conta B, logout, conta expirada, primeira conexão e consentimento. Conferir também teclado, acesso sem JavaScript, edição manual, ativo renomeado, fundos, proventos a confirmar e falha das fontes. Nenhum HTML com dados pessoais pode entrar no cache público.
3. Comparar o índice e seus sitemaps após um ciclo real de atualização. Verificar elegibilidade, data, status, redirecionamento, canonical e HTML de SOND5, CEEB5, VVCO11, DAI e XLM. A contagem de URLs sozinha não comprova paridade. Conferir 404, 410, 429 e 503 na borda e rejeitar respostas transitórias guardadas como conteúdo válido.
4. Se houver autorização de publicação, disponibilizar primeiro os contratos compatíveis da API e do chat, depois o front em etapas. Reverter primeiro o consumidor afetado se houver divergência financeira, exposição entre sessões, alteração de indexabilidade ou aumento de erros. Manter a API compatível durante o retorno. Suspender o aquecimento se ele sobrecarregar a origem.
5. Separar acerto e falta de cache. Medir p75 de LCP, INP e CLS por família e dispositivo e p95 de primeiro saldo útil, primeira resposta do chat e confirmação de entrega. Validar os orçamentos de JS comprimido em rede, custo de cache frio e filas com tráfego representativo. Acompanhar duas semanas comparáveis no Search Console, separando a calculadora geral, métodos e tickers. A posição no Google e os tempos de campo permanecem sem medição nesta entrega.

Nenhum merge, push, deploy, publicação de sitemap ou alteração em produção fez parte da execução.
