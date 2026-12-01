import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/utils";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
export const metadata: Metadata = { title: "Connexion" };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) { const { next } = await searchParams; if (await getCurrentUser()) redirect(safeNext(next)); return <AuthShell title="Heureux de vous retrouver" subtitle="Connectez-vous pour accéder à votre espace et suivre vos commandes."><AuthForm mode="login" next={next}/></AuthShell>; }
