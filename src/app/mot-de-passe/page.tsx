import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { PasswordResetForm } from "@/components/password-reset-form";
export const metadata: Metadata = { title: "Mot de passe oublié" };
export default function Forgot() { return <AuthShell title="Mot de passe oublié ?" subtitle="Indiquez votre adresse email pour recevoir les instructions de réinitialisation."><PasswordResetForm/></AuthShell>; }
