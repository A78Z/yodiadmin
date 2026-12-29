import { UsersManager } from "@/components/users-manager";
import { adminRole } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  if ((await adminRole()) !== "owner") return <div className="page-tete"><h1>Utilisateurs</h1><p>Seul le compte principal peut gérer les utilisateurs.</p></div>;
  return <UsersManager />;
}
