import { requirePageAdmin } from "@/lib/auth";
import { desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { promotions } from "@/lib/schema";
import { PromotionManager } from "@/components/promotion-manager";
export default async function AdminPromotions() { await requirePageAdmin(); return <PromotionManager promotions={await db.select().from(promotions).orderBy(desc(promotions.createdAt))}/>; }
