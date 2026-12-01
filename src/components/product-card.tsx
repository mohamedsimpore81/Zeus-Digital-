import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog";
import { discountPercent, formatPrice } from "@/lib/utils";
import { AddToCart } from "./add-to-cart";
export function ProductCard({ product }: { product: CatalogProduct }) {
  const discount = discountPercent(product.price, product.compareAtPrice);
  return <article className="group min-w-0 overflow-hidden rounded-[14px] border border-slate-200/80 bg-white p-2.5 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lift dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700">
    <Link href={`/produit/${product.slug}`} className="relative block aspect-[1.07] overflow-hidden rounded-[9px] bg-slate-100 dark:bg-slate-800" aria-label={`Voir ${product.name}`}>
      <img src={product.image} alt={product.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.06]" loading="lazy"/>
      <span className="absolute left-3 top-3 flex gap-1.5">{discount > 0 && <span className="rounded-md bg-white px-2 py-1 text-[10px] font-bold text-blue-700 shadow-sm">−{discount}%</span>}{product.isNew && <span className="rounded-md bg-slate-950/85 px-2 py-1 text-[10px] font-bold text-white">NOUVEAU</span>}</span>
      <span className="absolute bottom-3 right-3 grid h-9 w-9 translate-y-2 place-items-center rounded-full bg-white text-slate-900 opacity-0 shadow-md transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"><ArrowUpRight size={17}/></span>
    </Link>
    <div className="px-1.5 pb-1 pt-4">
      <div className="flex items-center justify-between gap-2"><Link href={`/boutique?categorie=${product.category.slug}`} className="truncate text-[10px] font-bold uppercase tracking-[.1em] text-blue-600 hover:text-blue-700 dark:text-blue-400">{product.category.name}</Link>{product.ratingCount > 0 && <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300"><Star size={12} className="fill-amber-400 text-amber-400"/>{product.ratingAvg.toFixed(1)}</span>}</div>
      <Link href={`/produit/${product.slug}`} className="mt-2 block min-h-[40px] font-display text-[14px] font-bold leading-5 tracking-[-.025em] text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"><span className="line-clamp-2">{product.name}</span></Link>
      <p className="mt-1.5 truncate text-[12px] text-slate-500 dark:text-slate-400">{product.shortDescription}</p>
      <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800"><span className="block text-[10px] text-slate-400">Prix</span><div className="mt-0.5 flex min-h-[37px] flex-wrap items-baseline gap-x-2"><span className="whitespace-nowrap font-display text-[15px] font-bold tracking-[-.035em] text-slate-950 dark:text-white">{formatPrice(product.price)}</span>{product.compareAtPrice && product.compareAtPrice > product.price && <span className="whitespace-nowrap text-[10px] text-slate-400 line-through">{formatPrice(product.compareAtPrice)}</span>}</div><div className="mt-3 flex gap-2"><Link href={`/produit/${product.slug}`} aria-label={`Voir le produit ${product.name}`} className="flex h-9 min-w-0 flex-1 items-center justify-center rounded-lg border border-slate-200 px-2 text-[11px] font-bold text-slate-600 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"><span className="hidden xl:inline">Voir le produit</span><span className="xl:hidden">Voir</span></Link><AddToCart id={product.id} max={product.maxQuantity}/></div></div>
    </div>
  </article>;
}
