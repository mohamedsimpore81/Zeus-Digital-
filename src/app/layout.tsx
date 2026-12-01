import type { Metadata, Viewport } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/store-settings";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ZEUS DIGITAL — L'innovation numérique à portée de main", template: "%s | ZEUS DIGITAL" },
  description: "Découvrez des ressources numériques pour apprendre, créer et développer vos projets. ZEUS DIGITAL, votre boutique digitale.",
  applicationName: "ZEUS DIGITAL",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#0a1427", width: "device-width", initialScale: 1 };
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [categories, user, settings] = await Promise.all([getCategories(), getCurrentUser(), getSettings()]);
  return <html lang="fr" data-scroll-behavior="smooth" suppressHydrationWarning><body><Providers>{process.env.TEMPORARY_DEMO === "true" && <div role="status" className="bg-amber-100 px-4 py-2.5 text-center text-xs font-semibold leading-relaxed text-amber-950">Aperçu temporaire : les données peuvent être effacées à tout moment. Ne saisissez aucune donnée personnelle réelle. Paiements désactivés.</div>}<Header categories={categories.map(({ id, name, slug, icon }) => ({ id, name, slug, icon }))} user={user ? { name: user.name, role: user.role } : null}/><main className="min-h-[55vh]">{children}</main><Footer settings={settings}/></Providers></body></html>;
}
