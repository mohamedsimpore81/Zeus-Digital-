import Link from "next/link";
export function Logo({ inverse = false, compact = false }: { inverse?: boolean; compact?: boolean }) {
  return <Link href="/" className="inline-flex shrink-0 items-center gap-2.5" aria-label="ZEUS DIGITAL, accueil">
    <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-blue-600 shadow-[0_5px_14px_rgba(37,99,235,.25)]"><svg viewBox="0 0 36 36" fill="none" className="h-7 w-7" aria-hidden="true"><path d="M20.8 3 8.9 19h7l-1.1 14L27 15.9h-7.1L20.8 3Z" fill="white"/><path d="M9 26.8h8.2" stroke="#9BC6FF" strokeWidth="1.6" strokeLinecap="round"/></svg></span>
    {!compact && <span className="leading-none"><span className={`block font-display text-[16px] font-extrabold tracking-[-.04em] ${inverse ? "text-white" : "text-slate-950 dark:text-white"}`}>ZEUS<span className="text-blue-600 dark:text-blue-400">.</span></span><span className={`mt-[3px] block text-[8px] font-extrabold tracking-[.28em] ${inverse ? "text-slate-400" : "text-slate-500 dark:text-slate-400"}`}>DIGITAL</span></span>}
  </Link>;
}
