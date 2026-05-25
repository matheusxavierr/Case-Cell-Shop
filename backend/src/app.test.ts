import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { resetProductsForTests } from "./products.js";

let server: ReturnType<ReturnType<typeof createApp>["listen"]>;
let baseUrl: string;

beforeEach(async () => {
  resetProductsForTests();
  const app = createApp();
  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Could not start test server.");
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterEach(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

describe("POST /checkout", () => {
  it("cria uma compra valida e baixa o estoque", async () => {
    const response = await fetch(`${baseUrl}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: "case-iphone-15", quantity: 2 })
    });

    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.ok).toBe(true);
    expect(body.data.order.status).toBe("confirmed");
    expect(body.data.inventory.remainingStock).toBe(3);
    expect(body.data.item.totalInCents).toBe(17980);
    expect(body.meta.requestId).toBeTypeOf("string");
  });

  it("recusa quantidade invalida", async () => {
    const response = await fetch(`${baseUrl}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: "case-iphone-15", quantity: 0 })
    });

    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("recusa compra maior que o estoque disponivel", async () => {
    const response = await fetch(`${baseUrl}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: "case-s24", quantity: 4 })
    });

    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("INSUFFICIENT_STOCK");
    expect(body.error.details.availableStock).toBe(3);
  });

  it("retorna indisponibilidade quando o ERP simulado falha", async () => {
    const response = await fetch(`${baseUrl}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: "case-iphone-15",
        quantity: 1,
        simulateUnavailable: true
      })
    });

    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("ERP_UNAVAILABLE");
    expect(body.error.details.retryable).toBe(true);
  });
});
