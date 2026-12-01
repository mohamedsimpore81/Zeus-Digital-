import { requirePageUser } from "@/lib/auth";
import { SecurityForm } from "@/components/security-form";
export default async function SecurityPage() { await requirePageUser(); return <SecurityForm/>; }
