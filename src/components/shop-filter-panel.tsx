"use client";
import { useId, useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

/** Sur mobile les filtres sont repliés pour laisser rapidement place aux produits. */
export function ShopFilterPanel({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <div className="surface overflow-hidden">
    <div className="hidden items-center gap-2 p-5 text-sm font-bold text-slate-900 lg:flex dark:text-white"><SlidersHorizontal size={17}/> Filtres</div>
    <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between p-5 text-left text-sm font-bold text-slate-900 lg:hidden dark:text-white"><span className="flex items-center gap-2"><SlidersHorizontal size={17}/> Filtres</span><ChevronDown size={16} className={cn("transition", open && "rotate-180")}/></button>
    <div id={id} className={cn(open ? "block" : "hidden", "lg:block")}>{children}</div>
  </div>;
}
