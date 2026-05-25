# Parte 1.A - Respostas Conceituais

## Pergunta 1 - Leitura inicial dos problemas

### 1. Performance da vitrine

- Possivel causa: a loja consulta produtos, precos e estoque diretamente no ERP a cada acesso. O ERP monolitico provavelmente nao foi desenhado para servir milhoes de leituras de vitrine em tempo real.
- Impacto: pagina lenta, abandono da jornada, queda de conversao e aumento de carga no ERP.
- Primeira investigacao/melhoria: medir tempo de resposta por endpoint, volume de chamadas e consultas lentas. Como melhoria inicial, criar cache/read model da vitrine e reduzir dependencia sincrona do ERP.

### 2. Consistencia de estoque

- Possivel causa: duas ou mais compras leem o mesmo saldo ao mesmo tempo e confirmam sem uma reserva atomica. Tambem pode haver atraso entre estoque do ERP e estoque exibido na loja.
- Impacto: venda de itens indisponiveis, cancelamentos, retrabalho no atendimento, perda de confianca e possivel prejuizo financeiro.
- Primeira investigacao/melhoria: verificar se o checkout faz reserva atomica, se existe controle de concorrencia e onde o estoque e decrementado. Melhoraria com reserva de estoque em um componente proprio, transacao/lock otimista e respostas claras quando o saldo acaba.

### 3. Resiliencia do checkout

- Possivel causa: a finalizacao depende de uma chamada sincrona lenta ao ERP para processar pedido e faturamento. Quando o ERP demora mais que o timeout da loja, a compra se perde.
- Impacto: cliente nao sabe se comprou, pedidos podem ficar inconsistentes, suporte aumenta e receita e perdida.
- Primeira investigacao/melhoria: medir timeouts e tempo medio/p95 do ERP. Separaria criacao do pedido da etapa de faturamento, usando fila/processamento assincrono e status de pedido.

## Pergunta 2 - Infraestrutura e servicos de apoio

Eu reduziria a dependencia direta do ERP nas requisicoes da loja. O ERP continuaria sendo sistema central, mas a loja teria camadas proprias para leitura, checkout e integracao.

- Cache/CDN: cachear conteudo de vitrine, imagens e respostas de leitura frequente para diminuir latencia e carga no ERP.
- Banco ou read model da loja: manter uma copia otimizada de produtos, precos e estoque disponivel para consulta rapida, atualizada por sincronizacao/eventos.
- Fila de mensagens: desacoplar checkout e faturamento. A loja registra o pedido e uma fila envia para o ERP processar sem segurar a requisicao do cliente.
- Load balancer e escalabilidade horizontal: distribuir trafego entre varias instancias da loja/API.
- Observabilidade: metricas, logs e tracing para identificar gargalos, erros e picos antes de afetarem muitos clientes.

## Pergunta 3 - SDD: Spec-Driven Development

O endpoint `POST /checkout` precisa receber:

- `productId`: identificador do produto.
- `quantity`: quantidade solicitada.
- Opcionalmente `customerId` ou dados do cliente, endereco, forma de pagamento e chave de idempotencia em uma versao mais realista.

Em sucesso, deve devolver:

- HTTP `201 Created`.
- Identificador do pedido/tentativa.
- Status da compra.
- Itens, total e estoque restante quando fizer sentido.
- Mensagem compreensivel para o usuario.

Em erro, deve devolver:

- `400` para entrada invalida.
- `404` para produto inexistente.
- `409` para estoque insuficiente.
- `503` para indisponibilidade temporaria do ERP/servico.
- Corpo com `code`, `message` e, quando util, detalhes do erro.

Definir esse contrato antes de codificar e importante porque alinha front-end, back-end e testes. Tambem reduz ambiguidade, facilita TDD e evita que cada parte do sistema trate erros de um jeito diferente.

## Pergunta 4 - TDD: Test-Driven Development

Testes que eu escreveria:

- Compra valida deve retornar `201`, gerar pedido e baixar estoque.
- Quantidade `0`, negativa ou nao numerica deve retornar `400`.
- Produto inexistente deve retornar `404`.
- Quantidade maior que o estoque deve retornar `409`.
- Indisponibilidade do servico/ERP deve retornar `503` com mensagem amigavel.
- Duas compras concorrentes nao devem vender mais que o estoque disponivel.

Escrever testes antes ajuda porque transforma o contrato esperado em exemplos executaveis. Para uma rota de checkout, isso e valioso porque os cenarios de erro sao tao importantes quanto o sucesso.

## Pergunta 5 - Uso de IA no desenvolvimento

Eu usaria IA como apoio para pensar em riscos e casos de teste, nao para aceitar uma solucao sem revisao. Exemplos de prompts:

- "Tenho um checkout com estoque em memoria. Quais cenarios de concorrencia podem causar venda acima do estoque?"
- "Sugira um contrato HTTP simples para reserva de estoque com respostas para sucesso, estoque insuficiente e produto inexistente."
- "Gere casos de teste para garantir que duas compras nao reservem mais itens do que o estoque disponivel."
- "Revise este endpoint de checkout em Node/TypeScript e aponte riscos de consistencia, validacao e idempotencia."
- "Explique alternativas simples para evitar furo de estoque em uma arquitetura com ERP legado e loja de alto trafego."
