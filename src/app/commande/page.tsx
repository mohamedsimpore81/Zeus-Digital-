import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { CheckoutForm } from "@/components/checkout-form";
export const metadata: Metadata = { title: "Finaliser ma commande" };
export default async function CheckoutPage() { const user = await getCurrentUser(); if (!user) redirect("/connexion?next=%2Fcommande"); return <div className="container-main py-10 sm:py-14"><p className="eyebrow">Dernière étape</p><h1 className="section-title mt-2">Finaliser ma commande<span className="text-blue-600">.</span></h1><p className="section-copy mb-8">Vérifiez vos informations et le récapitulatif de votre commande.</p><CheckoutForm user={{ name: user.name, email: user.email, phone: user.phone, country: user.country }}/></div>; }
