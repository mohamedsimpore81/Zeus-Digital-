import { requirePageAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { CategoryManager } from "@/components/category-manager";
export default async function AdminCategories() { await requirePageAdmin(); return <CategoryManager categories={await getCategories(true)}/>; }
