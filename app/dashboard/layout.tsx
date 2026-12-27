import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { isAdmin } from "@/lib/admin-guard";

// Deuxième barrière après middleware.ts, qui contrôle déjà chaque page.
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAdmin())) redirect("/");
  return <DashboardShell>{children}</DashboardShell>;
}
