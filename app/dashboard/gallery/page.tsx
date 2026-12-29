import { notFound } from "next/navigation";
import { canManageGallery } from "@/lib/gallery/access";
import { isGalleryPreview } from "@/lib/gallery/policy";
import GalleryManager from "./gallery-manager";
export const dynamic = "force-dynamic";
export default async function GalleryPage() {
  if (!isGalleryPreview(process.env)) notFound();
  if (!await canManageGallery()) return <div className="page-tete"><h1>Galerie du site</h1><p>Connectez-vous avec un compte autorisé à publier dans la galerie Preview. Si votre compte n’est pas encore autorisé, son adresse doit être ajoutée au réglage serveur GALLERY_ADMIN_EMAILS de cette Preview.</p></div>;
  return <GalleryManager />;
}
