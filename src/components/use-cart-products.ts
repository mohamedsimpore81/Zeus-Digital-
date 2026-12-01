"use client";
import { useEffect, useState } from "react";
import { useCart } from "./providers";
export type CartProduct = { id: string; name: string; slug: string; image: string; price: number; compareAtPrice: number | null; maxQuantity: number; category: string };
export function useCartProducts() {
  const { items, ready } = useCart(); const [products, setProducts] = useState<CartProduct[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const ids = items.map((item) => item.id).join(",");
  useEffect(() => { if (!ready) return; let cancelled = false; if (!ids) { setProducts([]); setLoading(false); return; } setLoading(true); setError(""); fetch(`/api/cart?ids=${encodeURIComponent(ids)}`, { cache: "no-store" }).then(async (r) => { if (!r.ok) throw new Error("Impossible de charger votre panier."); return r.json(); }).then((data) => { if (!cancelled) setProducts(data.products); }).catch((e) => { if (!cancelled) setError(e.message); }).finally(() => { if (!cancelled) setLoading(false); }); return () => { cancelled = true; }; }, [ids, ready]);
  return { products, loading: !ready || loading, error, missing: items.filter((item) => !products.some((p) => p.id === item.id)) };
}
