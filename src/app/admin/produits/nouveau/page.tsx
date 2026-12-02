import { requirePageAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { ProductEditor } from "@/components/product-editor";
import { uploadLimits } from "@/lib/deployment";
export default async function NewProduct() { await requirePageAdmin(); const categories = await getCategories(true); return <ProductEditor limits={uploadLimits()} categories={categories.map(({ id, name }) => ({ id, name }))}/>; }
