# Origem dos dados na Carteira e na Simulação

## Carteira

O horário de `GET /portfolio/today` em `as_of` indica quando o resumo foi calculado. A variação usa o pregão de `price_dates.today`. A sincronização de cada instituição usa a data da própria conexão. Essas datas podem ser diferentes.

Na primeira conexão, `UPDATED` pode chegar antes de as posições serem importadas. A interface aguarda `last_synced_at` e distingue uma contagem ausente de `positions_count: 0`. Uma falha ao buscar a carteira oferece nova consulta. A pessoa não precisa autorizar a instituição de novo por causa de uma falha de leitura.

## Dependência do motor de simulações

O editor consulta `GET /macro/snapshot` e envia os alvos e os meses para `POST /simulations/run`. O motor consulta as referências separadamente. Uma oscilação entre as duas chamadas ou uma falha que atinja só uma delas pode gerar diferenças entre a base mostrada no editor e a usada no cálculo.

Quando o dado falta, o editor identifica a base ilustrativa. As referências de edição seguem os valores de contingência de `ScenarioEngineService::run` no código local, R$ 5,15 para o dólar e 14% para a Selic. Elas servem para ajustar o cenário. Só uma resposta válida do motor produz uma projeção.

Para fechar essa dependência, o motor precisa informar, por indicador, o valor de referência usado, a data de origem e se recorreu à contingência. Com isso, o resultado e o PDF poderão sinalizar diferenças em relação ao que aparecia durante a edição. Até lá, o aviso de base ilustrativa descreve a edição.

## Conferência em ambiente de homologação

O preview local de leitura permite conferir o comportamento da interface na indisponibilidade do motor. A confirmação de uma autorização bancária, a resposta do chat e o cálculo bem-sucedido dependem de um ambiente integrado. Na simulação, conferir a carteira original e a realocação, as datas por indicador, os avisos do motor e a correspondência dos números no PDF.

## Cotações na Busca

A Busca lê a data de cada cotação em `GET /tickers-full` pelo campo `price_date`. A data só vale para a lista inteira quando todas as cotações do grupo têm a mesma referência. A hora em que o navegador recebeu os dados não indica a data do pregão.

Há uma ambiguidade no contrato. Em `TickerResource::toArray`, o backend converte `change_percent` ausente em zero. A interface omite uma variação ausente e mostra zero em cor neutra, mas não consegue distinguir esse preenchimento de uma estabilidade real. Para eliminar a ambiguidade, a API precisa preservar `null` ou indicar explicitamente a disponibilidade da variação. Conferir um ativo sem pregão anterior e outro sem mudança de preço.
