import { FormEvent, useEffect, useMemo, useState } from "react";

type Product = {
  id: string;
  name: string;
  model: string;
  color: string;
  imageUrl: string;
  priceInCents: number;
  stock: number;
};

type ApiResponse<T> =
  | { ok: true; data: T; meta: { requestId: string; timestamp: string } }
  | {
      ok: false;
      error: {
        code: string;
        message: string;
        details?: unknown;
      };
      meta: { requestId: string; timestamp: string };
    };

type ProductsPayload = {
  products: Product[];
};

type CheckoutPayload = {
  order: {
    id: string;
    status: string;
    message: string;
  };
  item: {
    productId: string;
    name: string;
    quantity: number;
    unitPriceInCents: number;
    totalInCents: number;
  };
  inventory: {
    remainingStock: number;
  };
};

type Feedback =
  | { type: "success"; title: string; message: string; requestId?: string }
  | { type: "error"; title: string; message: string; requestId?: string }
  | null;

const moneyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

function formatMoney(valueInCents: number) {
  return moneyFormatter.format(valueInCents / 100);
}

function getStockLabel(stock: number) {
  if (stock === 0) return "Esgotado";
  if (stock <= 3) return "Ultimas unidades";
  return "Em estoque";
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState("");
  const [quantityInput, setQuantityInput] = useState("1");
  const [simulateUnavailable, setSimulateUnavailable] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    async function loadProducts() {
      try {
        setIsLoadingProducts(true);
        const response = await fetch("/api/products");
        const payload = (await response.json()) as ApiResponse<ProductsPayload>;

        if (!payload.ok) {
          throw new Error(payload.error.message);
        }

        setProducts(payload.data.products);
        setProductId(payload.data.products[0]?.id ?? "");
      } catch {
        setFeedback({
          type: "error",
          title: "Produtos indisponiveis",
          message: "Nao foi possivel carregar a vitrine. Confira se a API esta rodando."
        });
      } finally {
        setIsLoadingProducts(false);
      }
    }

    loadProducts();
  }, []);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === productId),
    [productId, products]
  );

  const quantity = Number(quantityInput);
  const hasValidQuantity = Number.isInteger(quantity) && quantity > 0;
  const hasInsufficientStock =
    Boolean(selectedProduct) && hasValidQuantity && quantity > (selectedProduct?.stock ?? 0);
  const totalInCents = selectedProduct && hasValidQuantity ? selectedProduct.priceInCents * quantity : 0;
  const canSubmit =
    Boolean(selectedProduct) &&
    hasValidQuantity &&
    !hasInsufficientStock &&
    !isCheckingOut &&
    !isLoadingProducts &&
    Boolean(selectedProduct?.stock);

  function handleQuantityChange(value: string) {
    const onlyDigits = value.replace(/\D/g, "");

    if (!onlyDigits) {
      setQuantityInput("");
      return;
    }

    setQuantityInput(String(Number(onlyDigits)));
  }

  async function refreshProducts() {
    const response = await fetch("/api/products");
    const payload = (await response.json()) as ApiResponse<ProductsPayload>;
    if (payload.ok) {
      setProducts(payload.data.products);
    }
  }

  async function handleCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!selectedProduct || !hasValidQuantity) {
      setFeedback({
        type: "error",
        title: "Quantidade invalida",
        message: "Informe uma quantidade maior que zero."
      });
      return;
    }

    if (hasInsufficientStock) {
      setFeedback({
        type: "error",
        title: "Estoque insuficiente",
        message: `Temos apenas ${selectedProduct.stock} unidade(s) disponivel(is) para esse produto.`
      });
      return;
    }

    setIsCheckingOut(true);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity, simulateUnavailable })
      });
      const payload = (await response.json()) as ApiResponse<CheckoutPayload>;

      if (!payload.ok) {
        setFeedback({
          type: "error",
          title: "Compra nao finalizada",
          message: payload.error.message,
          requestId: payload.meta.requestId
        });
        return;
      }

      setFeedback({
        type: "success",
        title: "Pedido confirmado",
        message: `${payload.data.order.id} - ${payload.data.item.name}, total ${formatMoney(
          payload.data.item.totalInCents
        )}.`,
        requestId: payload.meta.requestId
      });
      await refreshProducts();
    } catch {
      setFeedback({
        type: "error",
        title: "API indisponivel",
        message: "Nao conseguimos falar com o servidor. Tente novamente em instantes."
      });
    } finally {
      setIsCheckingOut(false);
    }
  }

  return (
    <main className="app-shell">
      <section className="storefront" aria-labelledby="checkout-title">
        <header className="store-header">
          <div>
            <p className="eyebrow">CaseCellShop</p>
            <h1 id="checkout-title">Checkout rapido</h1>
          </div>
          <span className="secure-badge">Compra segura</span>
        </header>

        <form onSubmit={handleCheckout} className="checkout-layout">
          <div className="product-list" aria-label="Produtos disponiveis">
            {isLoadingProducts &&
              Array.from({ length: 3 }).map((_, index) => (
                <div className="product-card skeleton" key={index} />
              ))}

            {products.map((product) => {
              const isSelected = product.id === productId;
              return (
                <button
                  type="button"
                  className={`product-card ${isSelected ? "selected" : ""}`}
                  key={product.id}
                  onClick={() => setProductId(product.id)}
                  disabled={isCheckingOut}
                  aria-pressed={isSelected}
                >
                  <img src={product.imageUrl} alt="" />
                  <span className={`stock-badge ${product.stock === 0 ? "empty" : ""}`}>
                    {getStockLabel(product.stock)}
                  </span>
                  <strong>{product.name}</strong>
                  <span>
                    {product.model} - {product.color}
                  </span>
                  <b>{formatMoney(product.priceInCents)}</b>
                </button>
              );
            })}
          </div>

          <aside className="summary-panel" aria-label="Resumo do pedido">
            <div>
              <p className="panel-label">Produto selecionado</p>
              <h2>{selectedProduct?.name ?? "Carregando..."}</h2>
              {selectedProduct && (
                <dl className="product-details">
                  <div>
                    <dt>Modelo</dt>
                    <dd>{selectedProduct.model}</dd>
                  </div>
                  <div>
                    <dt>Cor</dt>
                    <dd>{selectedProduct.color}</dd>
                  </div>
                  <div>
                    <dt>Estoque</dt>
                    <dd>
                      <span className={`summary-stock ${selectedProduct.stock === 0 ? "empty" : ""}`}>
                        {selectedProduct.stock} un.
                      </span>
                    </dd>
                  </div>
                </dl>
              )}
            </div>

            <label>
              Quantidade
              <input
                min="1"
                inputMode="numeric"
                type="text"
                value={quantityInput}
                onChange={(event) => handleQuantityChange(event.target.value)}
                disabled={isCheckingOut}
              />
            </label>

            {hasInsufficientStock && selectedProduct && (
              <p className="field-alert">
                Estoque insuficiente. Disponivel: {selectedProduct.stock} un.
              </p>
            )}

            <div className="total-row">
              <span>Total</span>
              <strong>{formatMoney(totalInCents)}</strong>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={simulateUnavailable}
                onChange={(event) => setSimulateUnavailable(event.target.checked)}
                disabled={isCheckingOut}
              />
              Simular ERP indisponivel
            </label>

            <button className="buy-button" type="submit" disabled={!canSubmit}>
              {isCheckingOut ? "Finalizando compra..." : "Finalizar compra"}
            </button>

            {feedback && (
              <div className={`status ${feedback.type}`} role="status">
                <strong>{feedback.title}</strong>
                <span>{feedback.message}</span>
                {feedback.requestId && <small>Solicitacao: {feedback.requestId}</small>}
              </div>
            )}
          </aside>
        </form>
      </section>
    </main>
  );
}
