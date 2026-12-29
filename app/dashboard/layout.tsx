import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { adminRole } from "@/lib/admin-guard";

// Deuxième barrière après middleware.ts, qui contrôle déjà chaque page.
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const role = await adminRole();
  if (!role) redirect("/");
  return <DashboardShell owner={role === "owner"}>{children}</DashboardShell>;
}
