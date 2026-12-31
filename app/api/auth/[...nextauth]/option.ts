import UserModel from "@/lib/models/user";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { connectDB } from "@/lib/db/dbase";
import { isAdminEmail, ownerEmails } from "@/lib/admin-access";
import TeamMember from "@/lib/models/teamMember";
import { normalizeEmail } from "@/lib/team";

export const options: NextAuthOptions = {
  pages: {
    signIn: "/",
    signOut: "/",
  },
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 30,
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(
        credentials: Record<"email" | "password", string> | undefined
      ) {
        // Uniquement du texte : un objet comme {"$ne": ""} deviendrait une requête MongoDB.
        if (credentials && typeof credentials.email === "string" && typeof credentials.password === "string") {
          await connectDB();
          // Personne ajoutée depuis la page Utilisateurs. Un compte principal garde toujours son propre mot de passe.
          const member = isAdminEmail(credentials.email) ? null : await TeamMember.findOne({ email: normalizeEmail(credentials.email) });
          if (member) {
            if (!(await bcrypt.compare(credentials.password, member.password))) {
              throw new Error("Mot de passe incorrect");
            }
            // Sans ADMIN_EMAILS, tout est fermé.
            if (ownerEmails().length === 0) {
              throw new Error("Vous n'êtes pas autorisé à accéder à cette application");
            }
            return { id: member._id.toString(), email: member.email, firstname: member.firstname, lastname: member.lastname, member: true, passwordVersion: member.passwordChangedAt?.getTime() ?? 0 };
          }

          const isUserExist = await UserModel.findOne({
            email: credentials.email,
          });
          if (!isUserExist) {
            throw new Error("Adresse E-mail incorrect");
          }

          const isPasswordCorrect = await bcrypt.compare(
            credentials.password,
            isUserExist.password
          );
          if (!isPasswordCorrect) {
            throw new Error("Mot de passe incorrect");
          }
          // Après le mot de passe, pour ne pas révéler quelles adresses sont administrateurs.
          if (!isAdminEmail(isUserExist.email)) {
            throw new Error(
              "Vous n'êtes pas autorisé à accéder à cette application"
            );
          }

          return {
            id: isUserExist._id.toString(),
            email: isUserExist.email,
            phone: isUserExist.phone,
            firstname: isUserExist.firstname,
            lastname: isUserExist.lastname,
            address: isUserExist.address,
            city: isUserExist.city,
            zip: isUserExist.zip,
            country: isUserExist.country,
            passwordVersion: isUserExist.passwordChangedAt?.getTime() ?? 0,
          };
        }

        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.phone = user.phone;
        token.firstname = user.firstname;
        token.lastname = user.lastname;
        token.address = user.address;
        token.city = user.city;
        token.zip = user.zip;
        token.country = user.country;
        token.member = user.member === true;
        token.passwordVersion = user.passwordVersion ?? 0;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.phone = token.phone as string;
        session.user.firstname = token.firstname as string;
        session.user.lastname = token.lastname as string;
        session.user.address = token.address as string;
        session.user.city = token.city as string;
        session.user.zip = token.zip as string;
        session.user.country = token.country as string;
        session.user.member = token.member === true;
        session.user.passwordVersion = typeof token.passwordVersion === "number" ? token.passwordVersion : 0;
      }
      return session;
    },
  },
};
