"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, House, MessageCircle, Package, UsersRound } from "lucide-react";
import { useAdmin } from "@/components/admin-context";

const ITEMS = [
  { href: "/dashboard", label: "Tableau de bord", short: "Accueil", icon: House },
  { href: "/dashboard/whatsapp", label: "Commandes", short: "Commandes", icon: MessageCircle },
  { href: "/dashboard/products", label: "Produits", short: "Produits", icon: Package },
  { href: "/dashboard/clients", label: "Clients", short: "Clients", icon: UsersRound },
  ...(process.env.NEXT_PUBLIC_GALLERY_PREVIEW === "1" ? [{ href: "/dashboard/gallery", label: "Galerie du site", short: "Galerie", icon: Camera }] : []),
];

// Une seule liste : colonne à gauche sur ordinateur, barre en bas sur téléphone. Le CSS choisit.
export function Navigation() {
  const pathname = usePathname();
  const { pending } = useAdmin();
  return (
    <nav className="nav" aria-label="Navigation principale">
      {ITEMS.map(({ href, label, short, icon: Icon }) => {
        const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
        const badge = href === "/dashboard/whatsapp" ? pending : 0;
        return (
          <Link key={href} href={href} className="nav-lien" aria-current={active ? "page" : undefined}>
            <span className="nav-icone"><Icon aria-hidden="true" />{badge > 0 && <span className="nav-badge" aria-hidden="true">{badge > 99 ? "99+" : badge}</span>}</span>
            <span className="nav-long">{label}</span><span className="nav-court" aria-hidden="true">{short}</span>
            {badge > 0 && <span className="sr-only">, {badge} à confirmer</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function Brand() {
  return (
    <Link href="/dashboard" className="marque" aria-label="Yodi-K, tableau de bord">
      <Image src="/logo.png" alt="" width={72} height={72} priority />
    </Link>
  );
}
