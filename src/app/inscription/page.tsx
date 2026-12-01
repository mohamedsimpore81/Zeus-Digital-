import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/utils";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
export const metadata: Metadata = { title: "Créer un compte" };
export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) { const { next } = await searchParams; if (await getCurrentUser()) redirect(safeNext(next)); return <AuthShell title="Créez votre compte" subtitle="Rejoignez ZEUS DIGITAL et retrouvez toutes vos ressources au même endroit."><AuthForm mode="register" next={next}/></AuthShell>; }
