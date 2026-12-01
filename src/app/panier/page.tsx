import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CartView } from "@/components/cart-view";
export const metadata: Metadata = { title: "Mon panier" };
export default function CartPage() { return <div className="container-main py-10 sm:py-14"><div className="flex items-center gap-2 text-xs text-slate-500"><Link href="/" className="hover:text-blue-600">Accueil</Link><ChevronRight size={13}/><span className="font-semibold text-blue-600">Mon panier</span></div><div className="mb-8 mt-6"><p className="eyebrow">Encore un pas vers vos projets</p><h1 className="section-title mt-2">Mon panier<span className="text-blue-600">.</span></h1><p className="section-copy">Retrouvez ici les ressources que vous avez sélectionnées.</p></div><CartView/></div>; }
