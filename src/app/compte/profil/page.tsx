import { requirePageUser } from "@/lib/auth";
import { ProfileForm } from "@/components/profile-form";
export default async function ProfilePage() { const user = await requirePageUser(); return <ProfileForm user={user}/>; }
