import { requirePageAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { ProductEditor } from "@/components/product-editor";
export default async function NewProduct() { await requirePageAdmin(); const categories = await getCategories(true); return <ProductEditor categories={categories.map(({ id, name }) => ({ id, name }))}/>; }
