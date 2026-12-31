"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { ArrowUpRight, Coins, LogOut, UserCog } from "lucide-react";
import { useAdmin } from "@/components/admin-context";
import { CurrencyEditDialog } from "@/components/currency-edit-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const CURRENCIES = [["XOF", "FCFA"], ["USD", "USD"]] as const;

export function CurrencySwitch() {
  const { currency, setCurrency, rate } = useAdmin();
  return (
    <div className="segment" role="group" aria-label="Devise d’affichage">
      {CURRENCIES.map(([code, label]) => (
        <button key={code} type="button" aria-pressed={currency === code} disabled={code === "USD" && !rate} onClick={() => setCurrency(code)}>{label}</button>
      ))}
    </div>
  );
}

// Devise et compte : en haut sur téléphone, en bas de la colonne sur ordinateur.
export function Tools({ owner }: { owner: boolean }) {
  const { data: session } = useSession();
  const { rate } = useAdmin();
  const [editing, setEditing] = useState(false);
  const user = session?.user;
  const initials = `${user?.firstname?.[0] ?? ""}${user?.lastname?.[0] ?? ""}`.toUpperCase() || "Y";
  return (
    <div className="outils">
      <CurrencySwitch />
      <DropdownMenu>
        <DropdownMenuTrigger className="compte" aria-label="Mon compte">
          <span className="compte-rond" aria-hidden="true">{initials}</span>
          <span className="compte-nom">{user?.firstname} {user?.lastname}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="menu">
          <DropdownMenuLabel><strong>{user?.firstname} {user?.lastname}</strong><span className="petit">{user?.email}</span></DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setEditing(true)}><Coins aria-hidden="true" /><span>Taux du dollar{rate && <span className="petit">1 USD = {new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(rate.rate)} FCFA</span>}</span></DropdownMenuItem>
          {owner && <DropdownMenuItem asChild><Link href="/dashboard/users"><UserCog aria-hidden="true" />Utilisateurs</Link></DropdownMenuItem>}
          <DropdownMenuItem asChild><a href={process.env.NEXT_PUBLIC_STOREFRONT_URL || "https://yodikstore.com"} target="_blank" rel="noopener noreferrer"><ArrowUpRight aria-hidden="true" />Voir la boutique</a></DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => signOut()}><LogOut aria-hidden="true" />Se déconnecter</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <CurrencyEditDialog open={editing} onOpenChange={setEditing} />
    </div>
  );
}

