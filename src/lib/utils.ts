import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
export function formatPrice(value: number) { return `${new Intl.NumberFormat("fr-FR").format(value)} FCFA`; }
export function formatDate(value: Date | number | string) { return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(value)); }
export function slugify(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
export function parseStringArray(value: string | null | undefined): string[] { try { const v = JSON.parse(value || "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; } }
export function discountPercent(price: number, compareAt: number | null) { return compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0; }
export function safeNext(value: string | null | undefined) { return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/compte"; }
export const orderLabels: Record<string, string> = { PENDING_PAYMENT: "En attente de paiement", PAID: "Payée", FAILED: "Échec du paiement", CANCELLED: "Annulée", REFUNDED: "Remboursée" };
export const countries = ["Burkina Faso", "Côte d’Ivoire", "Mali", "Sénégal", "Bénin", "Togo", "Niger", "Cameroun", "Guinée", "France", "Belgique", "Canada", "Autre"];
