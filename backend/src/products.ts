export type Product = {
  id: string;
  name: string;
  model: string;
  color: string;
  imageUrl: string;
  priceInCents: number;
  stock: number;
};

const initialProducts: Product[] = [
  {
    id: "case-iphone-15",
    name: "Capinha MagSafe Transparente",
    model: "iPhone 15",
    color: "Cristal",
    imageUrl:
      "https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&w=900&q=80",
    priceInCents: 8990,
    stock: 5
  },
  {
    id: "case-s24",
    name: "Capinha Silicone Aveludada",
    model: "Galaxy S24",
    color: "Verde oliva",
    imageUrl:
      "https://images.unsplash.com/photo-1616410011236-7a42121dd981?auto=format&fit=crop&w=900&q=80",
    priceInCents: 7490,
    stock: 3
  },
  {
    id: "case-moto-g84",
    name: "Capinha Antishock Fosca",
    model: "Moto G84",
    color: "Grafite",
    imageUrl:
      "https://images.unsplash.com/photo-1585060544812-6b45742d762f?auto=format&fit=crop&w=900&q=80",
    priceInCents: 5990,
    stock: 0
  }
];

let products: Product[] = structuredClone(initialProducts);

export function listProducts() {
  return products.map((product) => ({ ...product }));
}

export function findProduct(productId: string) {
  return products.find((product) => product.id === productId);
}

export function reserveStock(productId: string, quantity: number) {
  const product = findProduct(productId);

  if (!product) {
    return { ok: false as const, reason: "PRODUCT_NOT_FOUND" };
  }

  if (product.stock < quantity) {
    return {
      ok: false as const,
      reason: "INSUFFICIENT_STOCK",
      availableStock: product.stock
    };
  }

  product.stock -= quantity;

  return {
    ok: true as const,
    product: { ...product },
    reservedQuantity: quantity
  };
}

export function resetProductsForTests() {
  products = structuredClone(initialProducts);
}
