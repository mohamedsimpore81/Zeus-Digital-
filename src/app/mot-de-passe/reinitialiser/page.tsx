import { AuthShell } from "@/components/auth-shell";
import { PasswordResetForm } from "@/components/password-reset-form";
export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) { const { token } = await searchParams; return <AuthShell title="Nouveau mot de passe" subtitle="Choisissez un mot de passe solide pour protéger votre compte.">{token ? <PasswordResetForm token={token}/> : <p className="mt-6 text-sm text-red-600">Lien de réinitialisation invalide. Demandez un nouveau lien.</p>}</AuthShell>; }
