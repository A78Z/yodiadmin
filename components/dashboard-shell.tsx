"use client";

import { AdminProvider } from "@/components/admin-context";
import { Brand, Navigation } from "@/components/app-sidebar";
import { Tools } from "@/components/site-header";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <div className="coque">
        <a href="#contenu" className="saut">Aller au contenu</a>
        <header className="rail"><Brand /><Navigation /><Tools /></header>
        <main id="contenu" className="contenu" tabIndex={-1}>{children}</main>
      </div>
    </AdminProvider>
  );
}
