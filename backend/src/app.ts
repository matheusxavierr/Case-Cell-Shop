import cors from "cors";
import express from "express";
import { z } from "zod";
import { createMeta, sendError, sendSuccess } from "./http.js";
import { listProducts, reserveStock } from "./products.js";

const checkoutSchema = z.object({
  productId: z.string().min(1, "Informe o produto."),
  quantity: z.coerce
    .number({
      invalid_type_error: "Informe uma quantidade valida."
    })
    .int("A quantidade deve ser um numero inteiro.")
    .min(1, "A quantidade minima e 1."),
  simulateUnavailable: z.boolean().optional().default(false)
});

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({ ok: true, data: { status: "ok" } });
  });

  app.get("/products", (_request, response) => {
    const meta = createMeta();
    return sendSuccess(response, 200, { products: listProducts() }, meta);
  });

  app.post("/checkout", async (request, response) => {
    const meta = createMeta();
    const parsedBody = checkoutSchema.safeParse(request.body);

    if (!parsedBody.success) {
      return sendError(
        response,
        400,
        "VALIDATION_ERROR",
        "Revise os dados da compra.",
        meta,
        parsedBody.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      );
    }

    const { productId, quantity, simulateUnavailable } = parsedBody.data;

    if (simulateUnavailable) {
      return sendError(
        response,
        503,
        "ERP_UNAVAILABLE",
        "Nao foi possivel finalizar agora. Tente novamente em instantes.",
        meta,
        { retryable: true }
      );
    }

    const reservation = reserveStock(productId, quantity);

    if (!reservation.ok && reservation.reason === "PRODUCT_NOT_FOUND") {
      return sendError(response, 404, "PRODUCT_NOT_FOUND", "Produto nao encontrado.", meta);
    }

    if (!reservation.ok && reservation.reason === "INSUFFICIENT_STOCK") {
      return sendError(
        response,
        409,
        "INSUFFICIENT_STOCK",
        "Estoque insuficiente para a quantidade solicitada.",
        meta,
        { availableStock: reservation.availableStock }
      );
    }

    if (!reservation.ok) {
      return sendError(
        response,
        500,
        "CHECKOUT_ERROR",
        "Nao foi possivel concluir a compra.",
        meta
      );
    }

    const orderId = `ORD-${Date.now().toString(36).toUpperCase()}`;

    return sendSuccess(
      response,
      201,
      {
        order: {
          id: orderId,
          status: "confirmed",
          message: "Compra realizada com sucesso."
        },
        item: {
          productId,
          name: reservation.product.name,
          quantity,
          unitPriceInCents: reservation.product.priceInCents,
          totalInCents: reservation.product.priceInCents * quantity
        },
        inventory: {
          remainingStock: reservation.product.stock
        }
      },
      meta
    );
  });

  return app;
}
