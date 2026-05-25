# CaseCellShop

Desafio tecnico fullstack para simular um checkout de capinhas de celular.

## Stack

- Back-end: Node.js, TypeScript, Express e Zod.
- Front-end: React, TypeScript e Vite.
- Dados: produtos e estoque em memoria.
- Testes: Vitest no back-end.

## Como rodar

Instale as dependencias:

```bash
npm install
```

Rode back-end e front-end juntos:

```bash
npm run dev
```

URLs:

- Front-end: http://localhost:5173
- API: http://localhost:3333

## Scripts uteis

```bash
npm test
npm run build
npm --workspace backend run dev
npm --workspace frontend run dev
```

## Contrato principal

`POST /checkout`

Entrada:

```json
{
  "productId": "case-iphone-15",
  "quantity": 1,
  "simulateUnavailable": false
}
```

Sucesso `201`:

```json
{
  "ok": true,
  "data": {
    "order": {
      "id": "ORD-...",
      "status": "confirmed",
      "message": "Compra realizada com sucesso."
    },
    "item": {
      "productId": "case-iphone-15",
      "name": "Capinha MagSafe Transparente",
      "quantity": 1,
      "unitPriceInCents": 8990,
      "totalInCents": 8990
    },
    "inventory": {
      "remainingStock": 4
    }
  },
  "meta": {
    "requestId": "...",
    "timestamp": "2026-05-25T12:00:00.000Z"
  }
}
```

Erros tratados:

- `400 VALIDATION_ERROR`: dados invalidos.
- `404 PRODUCT_NOT_FOUND`: produto inexistente.
- `409 INSUFFICIENT_STOCK`: estoque insuficiente.
- `503 ERP_UNAVAILABLE`: indisponibilidade simulada.

Formato de erro:

```json
{
  "ok": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Estoque insuficiente para a quantidade solicitada.",
    "details": {
      "availableStock": 3
    }
  },
  "meta": {
    "requestId": "...",
    "timestamp": "2026-05-25T12:00:00.000Z"
  }
}
```

## Decisoes e trade-offs

- O estoque fica em memoria para manter o desafio simples e executavel.
- A baixa de estoque acontece antes da resposta de sucesso para evitar venda acima do saldo local.
- Em producao, a reserva deveria ser atomica no banco ou em um servico de estoque, com idempotencia por tentativa de checkout.
- A indisponibilidade do ERP foi simulada por um campo no corpo da requisicao para facilitar a avaliacao manual.
- As respostas da API usam envelope `ok/data/error/meta` para padronizar tratamento no front-end e facilitar suporte com `requestId`.

## Respostas conceituais

As respostas da Parte 1.A estao no arquivo [RESPOSTAS.md](./RESPOSTAS.md).

## Uso de IA

Os prompts relevantes estao registrados em [PROMPTS.md](./PROMPTS.md).
