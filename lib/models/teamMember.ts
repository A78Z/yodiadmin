import { model, models, Schema } from "mongoose";

// Personnes ajoutées depuis la page Utilisateurs. À part des comptes clients (`users`) :
// un compte de la boutique ne peut donc jamais ouvrir l'admin.
export interface ITeamMember {
  firstname: string;
  lastname: string;
  email: string;
  password: string;
  passwordChangedAt?: Date;
  createdAt: Date;
}

const teamMemberSchema = new Schema<ITeamMember>(
  {
    firstname: { type: String, required: true },
    lastname: { type: String, default: "" },
    // Toujours en minuscules : voir normalizeEmail (lib/team.ts).
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    passwordChangedAt: { type: Date },
  },
  { timestamps: true, collection: "admin_members" }
);

const TeamMemberModel = models.admin_member || model<ITeamMember>("admin_member", teamMemberSchema);
export default TeamMemberModel;
