"use client";
import { ThemeProvider } from "next-themes";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";

type CartItem = { id: string; quantity: number };
type CartContextValue = { items: CartItem[]; ready: boolean; count: number; add: (id: string, max?: number) => void; remove: (id: string) => void; setQuantity: (id: string, quantity: number, max: number) => void; clear: () => void; notify: (message: string) => void };
const CartContext = createContext<CartContextValue | null>(null);
const KEY = "zeus-digital-cart-v1";
export function Providers({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    try { const raw = JSON.parse(localStorage.getItem(KEY) || "[]"); if (Array.isArray(raw)) setItems(raw.filter((x) => x && typeof x.id === "string" && /^[a-f0-9-]{36}$/.test(x.id) && Number.isInteger(x.quantity) && x.quantity > 0 && x.quantity <= 10).slice(0, 50)); } catch { /* panier vide si données corrompues */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(items)); }, [items, ready]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(""), 3200); return () => clearTimeout(timer); }, [notice]);
  const notify = useCallback((message: string) => setNotice(message), []);
  const add = useCallback((id: string, max = 1) => { setItems((prev) => { const existing = prev.find((x) => x.id === id); return existing ? prev.map((x) => x.id === id ? { ...x, quantity: Math.min(max, x.quantity + 1) } : x) : [...prev, { id, quantity: 1 }]; }); }, []);
  const remove = useCallback((id: string) => setItems((prev) => prev.filter((x) => x.id !== id)), []);
  const setQuantity = useCallback((id: string, quantity: number, max: number) => setItems((prev) => prev.map((x) => x.id === id ? { ...x, quantity: Math.max(1, Math.min(max, quantity || 1)) } : x)), []);
  const clear = useCallback(() => setItems([]), []);
  return <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange><CartContext.Provider value={{ items, ready, count: items.reduce((n, x) => n + x.quantity, 0), add, remove, setQuantity, clear, notify }}>{children}{notice && <div role="status" className="fixed bottom-5 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-2xl"><CheckCircle2 size={18} className="text-blue-400"/>{notice}<button className="ml-auto rounded p-1 text-slate-400 hover:text-white" onClick={() => setNotice("")} aria-label="Fermer"><X size={17}/></button></div>}</CartContext.Provider></ThemeProvider>;
}
export function useCart() { const context = useContext(CartContext); if (!context) throw new Error("CartProvider manquant"); return context; }
