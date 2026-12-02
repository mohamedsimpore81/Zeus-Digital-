import { requirePageAdmin } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { products } from "@/lib/schema";
import { getCategories } from "@/lib/catalog";
import { ProductEditor } from "@/components/product-editor";
import { uploadLimits } from "@/lib/deployment";
export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) { await requirePageAdmin(); const { id } = await params; const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1); if (!product) notFound(); const categories = await getCategories(true); return <ProductEditor product={product} limits={uploadLimits()} categories={categories.map(({ id, name }) => ({ id, name }))}/>; }
