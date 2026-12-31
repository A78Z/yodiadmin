"use client";

import { useState } from "react";
import { KeyRound, Trash2, UserPlus } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { AddUserDialog } from "@/components/add-user-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { LoadError, Placeholders } from "@/components/notice";
import { PasswordDialog, type PasswordTarget } from "@/components/password-dialog";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { frenchDate } from "@/lib/french-date";
import { api, messageOf, notify } from "@/lib/notify";
import type { Team } from "@/lib/team";

type Member = Team["members"][number];

function PasswordButton({ name, onClick }: { name: string; onClick: () => void }) {
  return <Button variant="outline" aria-label={`Changer le mot de passe de ${name}`} onClick={onClick}><KeyRound aria-hidden="true" />Mot de passe</Button>;
}

export function UsersManager() {
  const { data: session } = useSession();
  const { data, error, loading, reload } = useApi<Team>("/api/team");
  const [adding, setAdding] = useState(false);
  const [changing, setChanging] = useState<PasswordTarget | null>(null);
  const [removed, setRemoved] = useState<Member | null>(null);

  const remove = async () => {
    try {
      await api(`/api/team/${removed!.id}`, { method: "DELETE" });
      notify.ok("Utilisateur supprimé");
      await reload();
      return true;
    } catch (error) {
      notify.error(messageOf(error));
      // Peut-être déjà supprimé depuis un autre appareil : la liste se remet à jour.
      await reload();
      return false;
    }
  };

  return (
    <>
      <div className="page-tete">
        <div><h1>Utilisateurs</h1><p>Les personnes qui peuvent ouvrir cette administration.</p></div>
        <Button size="lg" onClick={() => setAdding(true)}><UserPlus aria-hidden="true" />Ajouter un utilisateur</Button>
      </div>
      {error && <LoadError message={error} onRetry={reload} />}
      {!data && loading && <Placeholders count={2} height={110} />}
      {data && (
        <ul className="utilisateurs cascade" data-attente={loading || undefined}>
          {data.owners.map(owner => (
            <li key={owner.email} className="carte utilisateur">
              <div><h2>{owner.name || owner.email}</h2>{owner.name && <p>{owner.email}</p>}</div>
              <span className="etat" data-ton="fini">Compte principal</span>
              <PasswordButton name={owner.name || owner.email} onClick={() => setChanging({ name: owner.name || owner.email, email: owner.email, self: owner.email === session?.user.email })} />
            </li>
          ))}
          {data.members.map(member => (
            <li key={member.id} className="carte utilisateur">
              <div><h2>{member.name}</h2><p>{member.email}</p><p className="petit">Accès donné le {frenchDate(member.since)}</p></div>
              <PasswordButton name={member.name} onClick={() => setChanging({ id: member.id, name: member.name, email: member.email })} />
              <Button variant="outline" aria-label={`Supprimer ${member.name}`} onClick={() => setRemoved(member)}><Trash2 aria-hidden="true" />Supprimer</Button>
            </li>
          ))}
        </ul>
      )}
      {adding && <AddUserDialog onClose={() => setAdding(false)} onAdded={reload} />}
      {/* Son propre mot de passe : la session en cours vient d'être fermée, retour à la connexion. */}
      {changing && <PasswordDialog target={changing} onClose={changed => { setChanging(null); if (changed && changing.self) signOut({ callbackUrl: "/" }); }} />}
      {removed && (
        <ConfirmDialog open title="Supprimer cet utilisateur ?" action="Supprimer" onConfirm={remove} onClose={() => setRemoved(null)}>
          <p>{removed.name} ne pourra plus ouvrir l’administration, même si sa page est déjà ouverte. Les commandes et les produits ne changent pas.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
