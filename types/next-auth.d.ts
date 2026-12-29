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
}
