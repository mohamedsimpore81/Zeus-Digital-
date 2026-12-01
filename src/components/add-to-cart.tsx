"use client";
import { ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCart } from "./providers";
import { cn } from "@/lib/utils";
export function AddToCart({ id, max = 1, variant = "card", buyNow = false }: { id: string; max?: number; variant?: "card" | "full" | "outline"; buyNow?: boolean }) {
  const { add, items, notify, ready } = useCart(); const router = useRouter(); const inCart = ready && items.some((item) => item.id === id);
  function handle() { add(id, max); if (buyNow) router.push("/commande"); else notify(inCart && max === 1 ? "Ce produit est déjà dans votre panier." : "Produit ajouté à votre panier."); }
  if (variant === "card") return <button type="button" aria-label={inCart ? "Déjà dans le panier" : "Ajouter au panier"} title={inCart ? "Déjà dans le panier" : "Ajouter au panier"} onClick={handle} className={cn("flex h-9 min-w-0 flex-[1.15] items-center justify-center gap-1.5 rounded-lg border px-2 text-[11px] font-bold transition", inCart ? "border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950" : "border-blue-600 bg-blue-600 text-white hover:border-blue-700 hover:bg-blue-700")}>
    {inCart ? "Ajouté" : "Ajouter"}</button>;
  return <button type="button" onClick={handle} className={cn("w-full", variant === "outline" ? "btn-outline" : "btn-primary")}><ShoppingBag size={17}/>{buyNow ? "Acheter maintenant" : inCart ? "Déjà dans le panier" : "Ajouter au panier"}</button>;
}
