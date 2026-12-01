import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AccountNav } from "@/components/account-nav";
export default async function AccountLayout({ children }: { children: React.ReactNode }) { const user = await getCurrentUser(); if (!user) redirect("/connexion?next=%2Fcompte"); return <div className="container-main py-10 sm:py-14"><p className="eyebrow">Votre espace personnel</p><h1 className="section-title mt-2">Mon compte<span className="text-blue-600">.</span></h1><p className="section-copy mb-8">Bonjour {user.name.split(" ")[0]}, heureux de vous retrouver.</p><div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr]"><AccountNav admin={user.role === "ADMIN"}/><div>{children}</div></div></div>; }
