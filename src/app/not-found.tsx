import Link from "next/link";
import { ArrowLeft } from "lucide-react";
export default function NotFound() { return <div className="container-main py-20 text-center"><p className="font-display text-7xl font-bold tracking-tight text-blue-100 dark:text-blue-950">404</p><h1 className="mt-3 font-display text-2xl font-bold">Cette page est introuvable.</h1><p className="mt-3 text-sm text-slate-500">Elle a peut-être été déplacée ou n'existe plus.</p><Link href="/" className="btn-primary mt-6"><ArrowLeft size={16}/> Retour à l'accueil</Link></div>; }
