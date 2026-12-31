// types/next-auth.d.ts

import "next-auth";

declare module "next-auth" {
  interface User {
    id?: string;
    email?: string;
    phone?: string;
    firstname?: string;
    lastname?: string;
    address?: string;
    city?: string;
    zip?: string;
    country?: string;
    // Personne ajoutée depuis la page Utilisateurs (et non un compte de ADMIN_EMAILS).
    member?: boolean;
    // Date du dernier changement de mot de passe (0 = jamais changé) : voir lib/admin-guard.ts.
    passwordVersion?: number;
  }
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      firstname: string;
      lastname: string;
      address: string;
      city: string;
      zip: string;
      country: string;
      phone: string;
      member: boolean;
      passwordVersion: number;
    };
  }
}

interface JWT {
  id?: string;
  email?: string;
  phone?: string;
  firstname?: string;
  lastname?: string;
  address?: string;
  city?: string;
  zip?: string;
  country?: string;
  member?: boolean;
  passwordVersion?: number;
}
